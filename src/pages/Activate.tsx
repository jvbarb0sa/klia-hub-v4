import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import logoDark from '@/assets/logo-klia-dark.svg';
import { Building2, CheckCircle2, LayoutGrid, Loader2, AlertTriangle } from 'lucide-react';

type ActivateState = 'loading' | 'ready' | 'submitting' | 'done' | 'error';

const Activate = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [state, setState] = useState<ActivateState>('loading');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [projectNames, setProjectNames] = useState<string[]>([]);

  // On mount, Supabase auto-exchanges the invite token from the URL hash.
  // We listen for the SIGNED_IN event with type=invite to know we're ready.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!session?.user) return;

        const meta = session.user.user_metadata ?? {};
        setName(meta.full_name || '');
        setTitle(meta.title || '');

        // Fetch company name from client_users → clients
        const clientId = meta.client_id;
        if (clientId) {
          const { data: client } = await supabase
            .from('clients')
            .select('company')
            .eq('id', clientId)
            .maybeSingle();
          if (client) setCompanyName(client.company);
        }

        // Fetch linked project names
        const projectIds: string[] = meta.project_ids || [];
        if (projectIds.length > 0) {
          const { data: projects } = await supabase
            .from('projects')
            .select('name')
            .in('id', projectIds);
          if (projects) setProjectNames(projects.map((p) => p.name));
        }

        setState('ready');
      }
    );

    // Fallback: if session already exists (page reload), check it
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const meta = session.user.user_metadata ?? {};
        setName(meta.full_name || '');
        setTitle(meta.title || '');

        const clientId = meta.client_id;
        if (clientId) {
          supabase.from('clients').select('company').eq('id', clientId).maybeSingle()
            .then(({ data }) => { if (data) setCompanyName(data.company); });
        }
        const projectIds: string[] = meta.project_ids || [];
        if (projectIds.length > 0) {
          supabase.from('projects').select('name').in('id', projectIds)
            .then(({ data }) => { if (data) setProjectNames(data.map((p) => p.name)); });
        }

        setState('ready');
      } else {
        // No session and no hash → invalid link
        const hash = window.location.hash;
        if (!hash || !hash.includes('type=invite')) {
          setState('error');
        }
        // Otherwise Supabase is still processing the hash, wait for onAuthStateChange
      }
    });

    // Timeout safety
    const timeout = setTimeout(() => {
      setState((prev) => (prev === 'loading' ? 'error' : prev));
    }, 15000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({ title: 'Nome obrigatório', description: 'Informe seu nome completo.', variant: 'destructive' });
      return;
    }
    if (password.length < 8) {
      toast({ title: 'Senha muito curta', description: 'A senha deve ter no mínimo 6 caracteres.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Senhas não coincidem', description: 'Confirme a senha corretamente.', variant: 'destructive' });
      return;
    }

    setState('submitting');

    // Update password and profile metadata
    const { error } = await supabase.auth.updateUser({
      password,
      data: { full_name: name, title },
    });

    if (error) {
      toast({ title: 'Erro na ativação', description: error.message, variant: 'destructive' });
      setState('ready');
      return;
    }

    // Update profile table
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('profiles').upsert({
        id: user.id,
        full_name: name,
        title,
      }, { onConflict: 'id' });
    }

    setState('done');
    toast({ title: 'Conta ativada!', description: 'Redirecionando...' });

    setTimeout(() => {
      navigate('/client/dashboard', { replace: true });
    }, 1500);
  };

  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Verificando convite...</p>
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="text-center max-w-sm space-y-4">
          <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="font-display text-xl font-semibold text-foreground">Convite inválido</h1>
          <p className="text-sm text-muted-foreground">Este link de ativação é inválido, expirou ou já foi utilizado.</p>
          <Button onClick={() => navigate('/login')}>Ir para o login</Button>
        </div>
      </div>
    );
  }

  if (state === 'done') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="text-center max-w-sm space-y-4">
          <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
          <h1 className="font-display text-xl font-semibold text-foreground">Conta ativada!</h1>
          <p className="text-sm text-muted-foreground">Redirecionando para o portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left: branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-card border-r border-border items-center justify-center p-16">
        <div className="max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <img src={logoDark} alt="KL Engenharia" className="h-12" />
            <span className="text-muted-foreground text-lg">|</span>
            <span className="font-display text-base text-muted-foreground">Hub da Obra</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-foreground tracking-tight mb-4">
            Ative sua conta.
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            Você foi convidado para acessar o sistema. Complete os dados abaixo para ativar sua conta.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <img src={logoDark} alt="KL Engenharia" className="h-10" />
            <span className="text-muted-foreground text-lg">|</span>
            <span className="font-display text-base text-muted-foreground">Hub da Obra</span>
          </div>

          <h2 className="font-display text-xl font-semibold text-foreground mb-1">Ativar Conta</h2>
          <p className="text-sm text-muted-foreground mb-6">Confirme seus dados e crie sua senha.</p>

          {/* Context: company & projects */}
          {(companyName || projectNames.length > 0) && (
            <div className="border border-border rounded-lg p-4 mb-6 space-y-3 bg-muted/30">
              {companyName && (
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Empresa:</span>
                  <span className="font-medium text-foreground">{companyName}</span>
                </div>
              )}
              {projectNames.length > 0 && (
                <div className="flex items-start gap-2 text-sm">
                  <LayoutGrid className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <span className="text-muted-foreground">Obras vinculadas:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {projectNames.map((name) => (
                        <span key={name} className="inline-flex px-1.5 py-0.5 rounded bg-muted text-xs font-mono">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="activate-name">Nome completo</Label>
              <Input id="activate-name" placeholder="Seu nome completo" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activate-title">Cargo</Label>
              <Input id="activate-title" placeholder="Ex: Diretor, Engenheiro" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activate-password">Senha</Label>
              <Input id="activate-password" type="password" placeholder="Mínimo 8 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activate-confirm">Confirmar senha</Label>
              <Input id="activate-confirm" type="password" placeholder="Repita a senha" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <Button type="submit" className="w-full gap-2" disabled={state === 'submitting'}>
              {state === 'submitting' ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Ativando...</>
              ) : (
                <><CheckCircle2 className="h-4 w-4" /> Ativar conta</>
              )}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-6">
            Já possui conta?{' '}
            <button className="text-primary hover:underline" onClick={() => navigate('/login')}>Fazer login</button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Activate;
