import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import logoDark from '@/assets/logo-klia-dark.svg';
import logoWhite from '@/assets/logo-klia-white.svg';
import { useTheme } from 'next-themes';
import { ArrowRight, RefreshCw, Building2, CheckCircle2, Eye, EyeOff, HardHat, Mail, Send } from 'lucide-react';
import { useGsapContext } from '@/hooks/useGsap';
import { gsap } from '@/lib/gsapSetup';
import { motion, AnimatePresence } from 'framer-motion';
import { LgpdConsentBanner } from '@/components/LgpdConsentBanner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { logAuth } from '@/lib/authDiagnostics';
import { recordFailure, clearFailures, emailHash, getWindowMs, ALERT_THRESHOLD } from '@/lib/loginAttempts';

// Fundo 3D do painel de marca: `three` (132 kB gzip) desce depois do formulário pintar.
const PixelBlast = lazy(() => import('@/components/visuals/PixelBlast'));

type PortalTab = 'client' | 'internal';
type LoginState = 'idle' | 'loading' | 'success';
type ErrorType = 'credentials' | 'not_found' | 'not_confirmed' | 'suspended' | 'transient' | 'generic' | null;

/**
 * Ordered rules — first match wins. Uses lowercase substring match so we
 * catch variants like "Invalid login credentials.", "invalid_credentials",
 * "AuthApiError: Invalid login credentials", etc.
 */
const ERROR_RULES: Array<{ match: (msg: string, code: string, status: number) => boolean; value: { title: string; sub: string; type: ErrorType } }> = [
  {
    match: (m, c) => c === 'email_not_confirmed' || m.includes('email not confirmed') || m.includes('not confirmed'),
    value: {
      title: 'Seu acesso ainda não foi ativado',
      sub: 'Enviamos um convite por e-mail. Verifique sua caixa de entrada e o spam, ou reenvie o convite abaixo.',
      type: 'not_confirmed',
    },
  },
  {
    match: (m, c) => c === 'user_banned' || m.includes('user banned') || m.includes('banned'),
    value: {
      title: 'Seu acesso está temporariamente suspenso',
      sub: 'Sua conta foi bloqueada por um administrador. Entre em contato com a equipe da KL Engenharia informando seu e-mail cadastrado para verificar o motivo e solicitar a reativação.',
      type: 'suspended',
    },
  },
  {
    match: (m, c) => c === 'user_not_found' || m.includes('user not found') || m.includes('no user found'),
    value: {
      title: 'Conta não encontrada',
      sub: 'Não existe cadastro com este e-mail neste ambiente. Confirme se digitou o e-mail correto ou peça a um administrador para criar seu acesso.',
      type: 'not_found',
    },
  },
  {
    match: (m, c, s) => c === 'over_request_rate_limit' || c === 'over_email_send_rate_limit' || s === 429 || m.includes('rate limit') || m.includes('too many'),
    value: {
      title: 'Muitas tentativas em pouco tempo',
      sub: 'Aguarde alguns minutos antes de tentar novamente para proteger sua conta.',
      type: 'transient',
    },
  },
  {
    match: (m, c) => c === 'invalid_credentials' || m.includes('invalid login credentials') || m.includes('invalid credentials'),
    value: {
      title: 'E-mail ou senha incorretos',
      sub: 'Confirme se digitou o e-mail cadastrado (não um alternativo) e se está no ambiente correto. Se esqueceu a senha, use Recuperar acesso abaixo.',
      type: 'credentials',
    },
  },
];

function isTransientError(err: any): boolean {
  const msg = String(err?.message || err?.error_description || '').toLowerCase();
  const status = err?.status ?? err?.statusCode ?? 0;
  if ([500, 502, 503, 504, 522, 524].includes(status)) return true;
  if (msg.includes('fetch') || msg.includes('network') || msg.includes('timeout') ||
      msg.includes('failed to fetch') || msg.includes('load failed') ||
      msg.includes('database error') || msg.includes('context deadline')) return true;
  return false;
}

function matchError(err: any): { title: string; sub: string; type: ErrorType } {
  const rawMsg = String(err?.message || err?.error_description || '');
  const msg = rawMsg.toLowerCase();
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  const status = Number(err?.status ?? err?.statusCode ?? 0);

  for (const rule of ERROR_RULES) {
    if (rule.match(msg, code, status)) return rule.value;
  }

  if (isTransientError(err)) {
    return {
      title: 'Serviço temporariamente indisponível',
      sub: 'Tente novamente em instantes. Se o problema persistir, recarregue a página.',
      type: 'transient',
    };
  }

  // Empty or unreadable error object
  if (!rawMsg || rawMsg === '{}' || rawMsg === 'undefined') {
    return {
      title: 'Não foi possível validar seu acesso',
      sub: 'Tente novamente. Se o problema continuar, recarregue a página.',
      type: 'transient',
    };
  }

  return { title: rawMsg, sub: 'Tente novamente ou entre em contato com a equipe.', type: 'generic' };
}

/** signIn with a 12s timeout and 1 automatic retry on transient failures */
async function resilientSignIn(email: string, password: string): Promise<{ error: any | null }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await Promise.race([
        supabase.auth.signInWithPassword({ email, password }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Tempo de conexão esgotado. Tente novamente.')), 12_000),
        ),
      ]);
      if (result.error) {
        if (attempt === 0 && isTransientError(result.error)) {
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
        return { error: result.error };
      }
      return { error: null };
    } catch (err: any) {
      if (attempt === 0 && isTransientError(err)) {
        await new Promise(r => setTimeout(r, 1000));
        continue;
      }
      return { error: err };
    }
  }
  return { error: new Error('Serviço temporariamente indisponível') };
}

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { user, portalRoles, loading } = useAuth();
  const previousTheme = useRef(theme);
  const formScopeRef = useRef<HTMLDivElement>(null);
  const rootScopeRef = useRef<HTMLDivElement>(null);

  const [selectedPortal, setSelectedPortal] = useState<PortalTab>('client');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginState, setLoginState] = useState<LoginState>('idle');
  const [errorInfo, setErrorInfo] = useState<{ title: string; sub: string; type: ErrorType } | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [portalMismatch, setPortalMismatch] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [failureCount, setFailureCount] = useState(0);
  // Temporary lock (rate-limit backoff). Timestamp in ms — 0 means unlocked.
  const [lockUntil, setLockUntil] = useState<number>(0);
  const [now, setNow] = useState<number>(Date.now());
  const RATE_LIMIT_LOCK_MS = 60_000; // 60s default backoff
  const FAILURE_LOCK_MS = 2 * 60_000; // 2min cooldown after ALERT_THRESHOLD failures

  // Recovery dialog (internal portal only)
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState<'choose' | 'alt-email'>('choose');
  const [recoveryRegisteredEmail, setRecoveryRegisteredEmail] = useState('');
  const [recoveryAltEmail, setRecoveryAltEmail] = useState('');
  const [recoverySending, setRecoverySending] = useState(false);
  const [recoveryDone, setRecoveryDone] = useState(false);

  const locked = lockUntil > now;
  const lockSecondsLeft = locked ? Math.ceil((lockUntil - now) / 1000) : 0;
  const busy = loginState !== 'idle' || locked;

  // Tick every second while locked so the countdown updates.
  useEffect(() => {
    if (!locked) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [locked]);

  // Screen-reader focus target for the error banner so assistive tech
  // announces the message the moment it appears.
  const errorBannerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errorInfo && errorBannerRef.current) {
      errorBannerRef.current.focus();
    }
  }, [errorInfo]);

  // Entry sequence: splash → brand → heading → subheading → portal switch → hint → fields (stagger) → CTA → footer.
  // Subtle, polished (not performative). Reduced-motion handled inside useGsapContext.
  useGsapContext(() => {
    const ease = 'power2.out';
    const step = 0.08; // 80ms stagger between successive elements
    const tl = gsap.timeline({ defaults: { ease, duration: 0.4, opacity: 0, y: 8 } });
    tl.from('[data-gsap="login-splash"]', { duration: 0.5 }, 0)
      .from('[data-gsap="login-brand"]', {}, 0)
      .from('[data-gsap="login-heading"]', {}, step * 1)
      .from('[data-gsap="login-subheading"]', {}, step * 2)
      .from('[data-gsap="login-portal"]', {}, step * 3)
      .from('[data-gsap="login-hint"]', { duration: 0.35 }, step * 4)
      .from('[data-gsap="login-field"]', { stagger: step }, step * 5)
      .from('[data-gsap="login-cta"]', { duration: 0.45 }, step * 7)
      .from('[data-gsap="login-footer"]', {}, step * 8);
  }, rootScopeRef, []);

  // Redirect when auth context provides user + roles
  useEffect(() => {
    if (loading || !user) return;

    if (portalRoles.length === 0) {
      setErrorInfo({ title: 'Acesso negado', sub: 'Você não possui acesso a nenhum portal no momento.', type: 'generic' });
      setLoginState('idle');
      return;
    }

    if (!portalRoles.includes(selectedPortal)) {
      setPortalMismatch(true);
      setLoginState('idle');
      return;
    }

    setPortalMismatch(false);
    setLoginState('success');
    sessionStorage.setItem('active-portal', selectedPortal);
    const rawNext = searchParams.get('next');
    // Only accept same-origin relative paths to prevent open-redirect abuse.
    const nextIsSafe = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//');
    const defaultTarget = selectedPortal === 'internal' ? '/internal/dashboard' : '/client/dashboard';
    const target = nextIsSafe ? rawNext! : defaultTarget;
    navigate(target, { replace: true });
  }, [user, portalRoles, loading, selectedPortal, navigate]);

  // Force light theme
  useEffect(() => {
    previousTheme.current = theme;
    if (theme !== 'light') setTheme('light');
    return () => {
      if (previousTheme.current && previousTheme.current !== 'light') {
        setTheme(previousTheme.current);
      }
    };
  }, []);

  // Clear errors on input change
  useEffect(() => {
    setErrorInfo(null);
    setPortalMismatch(false);
    setEmailError(null);
    setPasswordError(null);
  }, [email, password, selectedPortal]);

  const validateEmail = (value: string): string | null => {
    if (!value.trim()) return 'E-mail é obrigatório';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) return 'Formato de e-mail inválido';
    return null;
  };

  const validatePassword = (value: string): string | null => {
    if (!value) return 'Senha é obrigatória';
    if (value.length < 8) return 'Mínimo de 8 caracteres';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);

    setEmailError(emailErr);
    setPasswordError(passwordErr);

    if (emailErr || passwordErr) {
      return;
    }

    setLoginState('loading');
    setErrorInfo(null);

    logAuth('signin_attempt', { email: email.trim(), portal: selectedPortal });
    const { error } = await resilientSignIn(email.trim(), password);
    if (error) {
      logAuth('signin_error', { email: email.trim(), error, portal: selectedPortal });
      const count = await recordFailure(email);
      setFailureCount(count);
      if (count >= ALERT_THRESHOLD) {
        logAuth('signin_error', { email: email.trim(), portal: selectedPortal, extra: { repeated: count } });
        // Send aggregated audit record to the backend (hash only, no PII).
        // Fire-and-forget — failure to report must never block the UI.
        try {
          const hash = await emailHash(email);
          const windowStart = new Date(Date.now() - getWindowMs()).toISOString();
          supabase.functions.invoke('log-login-failure', {
            body: { emailHash: hash, failureCount: count, windowStart },
          }).catch(() => { /* ignore */ });
        } catch { /* ignore */ }
      }
      const info = matchError(error);
      setErrorInfo(info);
      // Rate-limit backoff: lock the form for RATE_LIMIT_LOCK_MS to reduce hammering.
      if (info.type === 'transient' && /muitas tentativas/i.test(info.title)) {
        const until = Date.now() + RATE_LIMIT_LOCK_MS;
        setLockUntil(until);
        setNow(Date.now());
      } else if (count >= ALERT_THRESHOLD) {
        // Client-side cooldown after N consecutive failures for the same email.
        const until = Date.now() + FAILURE_LOCK_MS;
        setLockUntil(until);
        setNow(Date.now());
      }
      setLoginState('idle');
    } else {
      await clearFailures(email);
      setFailureCount(0);
      setLockUntil(0);
      logAuth('signin_success', { email: email.trim(), portal: selectedPortal });
    }
    // On success, navigation is handled by the useEffect above
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setResending(true);
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    setResending(false);
    if (error) {
      toast({ title: 'Erro ao reenviar', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'E-mail reenviado', description: `Verifique ${email} para ativar seu acesso.` });
    }
  };

  const handleForgotPassword = async () => {
    if (selectedPortal === 'internal') {
      // Internal portal: open recovery dialog with two options
      setRecoveryRegisteredEmail(email.trim());
      setRecoveryAltEmail('');
      setRecoveryMode('choose');
      setRecoveryDone(false);
      setShowRecoveryDialog(true);
      return;
    }
    // Client portal: keep original behavior
    if (!email.trim()) {
      toast({ title: 'Informe seu e-mail', description: 'Digite seu e-mail antes de recuperar o acesso.', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Link enviado', description: `Verifique o e-mail ${email}.` });
    }
  };

  /** Option A: send reset link to registered email */
  const handleRecoveryOptionA = async () => {
    const target = recoveryRegisteredEmail.trim();
    if (!target) {
      toast({ title: 'Informe seu e-mail', description: 'Digite o e-mail cadastrado.', variant: 'destructive' });
      return;
    }
    setRecoverySending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setRecoverySending(false);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      setRecoveryDone(true);
    }
  };

  /** Option B: send reset link to alternative email */
  const handleRecoveryOptionB = async () => {
    const regEmail = recoveryRegisteredEmail.trim();
    const altEmail = recoveryAltEmail.trim();
    if (!regEmail || !altEmail) {
      toast({ title: 'Preencha os dois e-mails', variant: 'destructive' });
      return;
    }
    setRecoverySending(true);
    try {
      const res = await supabase.functions.invoke('password-reset-alternative', {
        body: { registeredEmail: regEmail, alternativeEmail: altEmail },
      });
      setRecoverySending(false);
      if (res.error) {
        const msg = res.error?.message ?? 'Erro ao enviar. Tente novamente.';
        // Expose the "emails must be different" error directly
        if (msg.includes('diferentes')) {
          toast({ title: 'E-mails iguais', description: 'O e-mail alternativo deve ser diferente do cadastrado.', variant: 'destructive' });
        } else {
          toast({ title: 'Erro', description: msg, variant: 'destructive' });
        }
      } else {
        setRecoveryDone(true);
      }
    } catch {
      setRecoverySending(false);
      toast({ title: 'Erro de conexão', description: 'Tente novamente.', variant: 'destructive' });
    }
  };

  const portalHint = selectedPortal === 'client' ? 'Acompanhe sua obra em tempo real' : 'Acesso administrativo';

  const buttonContent = () => {
    if (locked) {
      return (
        <>
          <RefreshCw className="h-4 w-4" />
          Aguarde {lockSecondsLeft}s
        </>
      );
    }
    if (loginState === 'success') {
      return (
        <>
          <CheckCircle2 className="h-4 w-4" />
          Acessando…
        </>
      );
    }
    if (loginState === 'loading') {
      return (
        <>
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          Acessando…
        </>
      );
    }
    return (
      <>
        {selectedPortal === 'client' ? 'Entrar na minha obra' : 'Acessar painel'}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </>
    );
  };

  return (
    <div ref={rootScopeRef} className="min-h-screen bg-background flex">
      <LgpdConsentBanner />

      {/* Recovery Dialog — internal portal only */}
      <Dialog open={showRecoveryDialog} onOpenChange={(open) => { setShowRecoveryDialog(open); if (!open) setRecoveryMode('choose'); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-semibold">Recuperar acesso</DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Escolha como deseja receber o link para criar uma nova senha.
            </DialogDescription>
          </DialogHeader>

          {recoveryDone ? (
            <div className="py-6 text-center space-y-3">
              <div className="mx-auto w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <p className="text-[14px] font-medium text-foreground">Link enviado!</p>
              <p className="text-[13px] text-muted-foreground">
                {recoveryMode === 'alt-email'
                  ? `Verifique a caixa de entrada de ${recoveryAltEmail}. Seu login continua sendo feito com ${recoveryRegisteredEmail}.`
                  : `Verifique a caixa de entrada de ${recoveryRegisteredEmail}.`
                }
              </p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowRecoveryDialog(false)}>Fechar</Button>
            </div>
          ) : recoveryMode === 'choose' ? (
            <div className="space-y-3 pt-2">
              {/* Option A */}
              <button
                onClick={() => { setRecoveryMode('choose'); handleRecoveryOptionA(); }}
                disabled={recoverySending}
                className="w-full text-left flex items-start gap-3 rounded-[8px] border border-border p-4 hover:bg-accent/50 transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary outline-none"
              >
                <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">Enviar para meu e-mail cadastrado</p>
                  <p className="text-[12px] text-muted-foreground mt-0.5">
                    {recoveryRegisteredEmail || 'Você receberá o link na sua caixa de entrada habitual.'}
                  </p>
                </div>
                {recoverySending && <RefreshCw className="ml-auto h-4 w-4 animate-spin text-muted-foreground shrink-0" />}
              </button>

              {/* Option B */}
              <button
                onClick={() => setRecoveryMode('alt-email')}
                disabled={recoverySending}
                className="w-full text-left flex items-start gap-3 rounded-[8px] border border-border p-4 hover:bg-accent/50 transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary outline-none"
              >
                <div className="mt-0.5 w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <Send className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">Receber em outro e-mail</p>
                  <p className="text-[12px] text-muted-foreground mt-0.5">Perdeu acesso à caixa de entrada? Envie o link para um e-mail alternativo.</p>
                </div>
              </button>

              <p className="text-[11px] text-muted-foreground/60 text-center pt-1">
                O seu login continuará sendo feito com o e-mail cadastrado.
              </p>
            </div>
          ) : (
            /* Alt email form */
            <div className="space-y-4 pt-2">
              <button
                onClick={() => setRecoveryMode('choose')}
                className="text-[12px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                ← Voltar
              </button>
              <div className="space-y-1.5">
                <Label htmlFor="recovery-registered" className="text-xs font-medium">Seu e-mail de login cadastrado</Label>
                <Input
                  id="recovery-registered"
                  type="email"
                  placeholder="e-mail com o qual você faz login"
                  value={recoveryRegisteredEmail}
                  onChange={(e) => setRecoveryRegisteredEmail(e.target.value)}
                  disabled={recoverySending}
                  className="h-10 text-[14px]"
                />
                <p className="text-[11px] text-muted-foreground">Este é o e-mail com o qual você faz login normalmente.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="recovery-alt" className="text-xs font-medium">E-mail alternativo para receber o link</Label>
                <Input
                  id="recovery-alt"
                  type="email"
                  placeholder="outro-email@exemplo.com"
                  value={recoveryAltEmail}
                  onChange={(e) => setRecoveryAltEmail(e.target.value)}
                  disabled={recoverySending}
                  className="h-10 text-[14px]"
                />
                <p className="text-[11px] text-muted-foreground">O link de redefinição será enviado aqui. Seu login não será alterado.</p>
              </div>
              <Button
                onClick={handleRecoveryOptionB}
                disabled={recoverySending || !recoveryRegisteredEmail.trim() || !recoveryAltEmail.trim()}
                className="w-full h-10 gap-2"
              >
                {recoverySending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {recoverySending ? 'Enviando…' : 'Enviar link de recuperação'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Left: branding (desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#020202] items-center justify-center p-16 relative overflow-hidden">
        <div
          className="absolute inset-0 z-base pointer-events-none"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 38% 45% at 50% 50%, transparent 0%, transparent 55%, #000 95%)',
            maskImage:
              'radial-gradient(ellipse 38% 45% at 50% 50%, transparent 0%, transparent 55%, #000 95%)',
          }}
        >
          <Suspense fallback={null}>
            <PixelBlast
              variant="square"
              pixelSize={2}
              color="#e8472a"
              patternScale={2}
              patternDensity={0.65}
              pixelSizeJitter={0}
              enableRipples
              rippleSpeed={0.4}
              rippleThickness={0.12}
              rippleIntensityScale={1.5}
              liquid={false}
              speed={0.5}
              edgeFade={0.25}
              transparent
            />
          </Suspense>
        </div>
        <div data-gsap="login-splash" className="max-w-md relative z-base">
          <div className="flex items-center gap-3 mb-8">
            <img src={logoWhite} alt="KLIA Hub" className="h-9" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight mb-4">
            Centro de controle da sua obra.
          </h1>
          <p className="text-white/60 leading-relaxed">
            Acompanhe cada etapa do seu projeto. Acesse documentos, prazos e atualizações em um só lugar.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 md:py-10 bg-card relative min-h-dvh">
        <div ref={formScopeRef} className="w-full max-w-[400px]">
          <div data-gsap="login-brand" className="lg:hidden mb-6">
            <div className="flex items-center gap-2.5 py-0 pb-[50px]">
              <img src={logoDark} alt="KL Engenharia" className="h-10 sm:h-8 dark:hidden" />
              <img src={logoWhite} alt="KL Engenharia" className="h-10 sm:h-8 hidden dark:block" />
              <span className="text-border text-sm">|</span>
              <span className="text-xs font-medium text-muted-foreground tracking-wide">Hub da Obra</span>
            </div>
          </div>

          <div data-gsap="login-heading" className="mb-4 lg:mb-6">
            <h2 className="font-display text-[20px] lg:text-[22px] font-semibold text-foreground tracking-tight">
              Acessar sua obra
            </h2>
            <p data-gsap="login-subheading" className="text-[13px] text-muted-foreground mt-1 pb-[20px]">
              Entre para acompanhar seu projeto
            </p>
          </div>

          <div data-gsap="login-portal" className="mb-5 lg:mb-7">
            <div className="relative flex rounded-[6px] bg-[hsl(210_14%_90%)]/85 border border-[hsl(214_11%_82%)]/75 p-1 gap-0.5">
              <div
                className="absolute top-1 bottom-1 w-[calc(50%-3px)] rounded-[10px] bg-primary shadow-lg shadow-primary/20 transition-all duration-300 ease-out"
                style={{ left: selectedPortal === 'client' ? '4px' : 'calc(50% + 0px)' }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelectedPortal('client')}
                className={`flex-1 flex items-center justify-center gap-2 rounded-[10px] py-2.5 sm:py-3 text-[13px] font-semibold transition-colors duration-300 relative z-base min-h-[44px] ${
                  selectedPortal === 'client'
                    ? 'text-primary-foreground'
                    : 'text-foreground hover:text-foreground'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Cliente
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelectedPortal('internal')}
                className={`flex-1 flex items-center justify-center gap-2 rounded-[10px] py-2.5 sm:py-3 text-[13px] font-semibold transition-colors duration-300 relative z-base min-h-[44px] ${
                  selectedPortal === 'internal'
                    ? 'text-primary-foreground'
                    : 'text-foreground hover:text-foreground'
                }`}
              >
                <HardHat className="h-3.5 w-3.5" />
                Equipe
              </button>
            </div>
            <p data-gsap="login-hint" className="text-[11px] text-muted-foreground/80 mt-1.5 transition-all duration-300">{portalHint}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-5">
            <div data-gsap="login-field" className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-foreground/80">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError(null);
                }}
                disabled={busy}
                className={`h-12 text-[15px] rounded-[6px] border bg-[hsl(210_14%_95%)] transition-colors duration-200 disabled:opacity-50 placeholder:text-foreground/55 ${
                  emailError
                    ? 'border-destructive bg-destructive/5'
                    : email
                      ? 'border-[hsl(214_11%_55%)] bg-card'
                      : 'border-[hsl(214_11%_65%/0.35)] hover:border-[hsl(214_11%_50%/0.35)]'
                } focus:bg-card focus:ring-2 focus:ring-primary/25 focus:border-primary`}
              />
              {emailError && (
                <p className="text-[12px] text-destructive font-medium animate-fade-in">{emailError}</p>
              )}
            </div>
            <div data-gsap="login-field" className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-medium text-foreground/80">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(null);
                  }}
                  disabled={busy}
                  className={`h-12 text-[15px] rounded-[6px] border bg-[hsl(210_14%_95%)] transition-colors duration-200 disabled:opacity-50 placeholder:text-foreground/55 pr-11 ${
                    passwordError
                      ? 'border-destructive bg-destructive/5'
                      : password
                        ? 'border-[hsl(214_11%_55%)] bg-card'
                        : 'border-[hsl(214_11%_65%/0.35)] hover:border-[hsl(214_11%_50%/0.35)]'
                  } focus:bg-card focus:ring-2 focus:ring-primary/25 focus:border-primary`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordError && (
                <p className="text-[12px] text-destructive font-medium animate-fade-in">{passwordError}</p>
              )}
            </div>

            <AnimatePresence mode="popLayout">
              {portalMismatch && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0, x: [-5, 5, -5, 5, 0] }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, type: 'spring' }}
                  className="text-[13px] text-destructive font-medium"
                >
                  Este acesso pertence ao portal {selectedPortal === 'internal' ? 'Cliente' : 'Equipe Interna'}.
                </motion.p>
              )}
              {errorInfo && !portalMismatch && (
                <motion.div
                  ref={errorBannerRef}
                  role="alert"
                  aria-live="assertive"
                  aria-atomic="true"
                  tabIndex={-1}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0, x: [-5, 5, -5, 5, 0] }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, type: 'spring' }}
                  className="rounded-[6px] border border-destructive/30 bg-destructive/5 px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
                >
                  <p className="text-[13px] text-destructive font-medium">{errorInfo.title}</p>
                  <p className="text-[12px] text-destructive/80 mt-1 leading-snug">{errorInfo.sub}</p>
                  {errorInfo.type === 'not_confirmed' && (
                    <button
                      type="button"
                      onClick={handleResendConfirmation}
                      disabled={resending}
                      className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
                      {resending ? 'Reenviando…' : 'Reenviar convite'}
                    </button>
                  )}
                  {(errorInfo.type === 'credentials' || errorInfo.type === 'not_found') && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                    >
                      <Mail className="h-3 w-3" />
                      Recuperar acesso
                    </button>
                  )}
                  {errorInfo.type === 'suspended' && (
                    <a
                      href={`mailto:suporte@klengenharia.com.br?subject=${encodeURIComponent('Acesso bloqueado - KL Control')}&body=${encodeURIComponent('Olá, meu acesso ao KL Control aparece como bloqueado.\n\nE-mail cadastrado: ' + (email || '(preencha aqui)') + '\n\nPor favor, verifique o motivo e me ajude a reativar.')}`}
                      className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                    >
                      <Mail className="h-3 w-3" />
                      Falar com o suporte
                    </a>
                  )}
                </motion.div>
              )}
              {failureCount >= ALERT_THRESHOLD && !portalMismatch && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-[6px] border border-amber-500/40 bg-amber-500/10 px-3 py-2.5"
                  role="alert"
                >
                  <p className="text-[13px] font-semibold text-amber-700">
                    Detectamos {failureCount} tentativas de acesso sem sucesso
                  </p>
                  <p className="text-[12px] text-amber-700/85 mt-1 leading-snug">
                    Para evitar bloqueio automático da sua conta, recomendamos redefinir sua senha antes de tentar novamente.
                  </p>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-amber-800 hover:underline"
                  >
                    <Mail className="h-3 w-3" />
                    Recuperar acesso agora
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div data-gsap="login-cta" className="pt-1 lg:pt-2">
              {locked && (
                <p className="mb-2 text-[12px] text-amber-700 font-medium text-center" role="status" aria-live="polite">
                  {failureCount >= ALERT_THRESHOLD
                    ? `Muitas tentativas sem sucesso. Aguarde ${lockSecondsLeft}s antes de tentar de novo — recomendamos redefinir sua senha nesse tempo.`
                    : `Novas tentativas bloqueadas por ${lockSecondsLeft}s para proteger sua conta.`}
                </p>
              )}
              <Button
                type="submit"
                className="group w-full gap-2 h-[52px] text-[15px] font-semibold rounded-[6px] bg-primary text-primary-foreground shadow-[0_2px_12px_-2px_hsl(var(--primary)/0.25)] hover:shadow-[0_4px_16px_-2px_hsl(var(--primary)/0.3)] hover:bg-primary active:scale-[0.97] active:bg-primary transition-all duration-200"
                disabled={busy}
              >
                {buttonContent()}
              </Button>
            </div>
          </form>

          <div data-gsap="login-footer" className="mt-6 lg:mt-8 text-center">
            <button className="text-[12px] text-muted-foreground transition-colors" onClick={handleForgotPassword}>
              Problemas para acessar?{' '}
              <span className="font-semibold text-primary hover:opacity-80 transition-opacity">Recuperar acesso</span>
            </button>
          </div>
        </div>

        <div className="absolute bottom-4 sm:bottom-6 w-full px-6 sm:px-12 flex flex-col 2xl:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-[11px] sm:text-[12px] text-muted-foreground/60 font-medium pointer-events-auto">
            <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">
              Política de Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">
              Termos de Uso
            </Link>
            <Link to="/direitos-lgpd" className="hover:text-foreground transition-colors">
              Seus Direitos LGPD
            </Link>
          </div>
          <p className="text-[11px] text-muted-foreground/40 select-none pointer-events-none">
            Desenvolvido por <a href="https://www.instagram.com/fcs_studio/" target="_blank" rel="noopener noreferrer" className="font-medium text-muted-foreground/50 hover:text-foreground transition-colors pointer-events-auto">FCS-STUDIO</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
