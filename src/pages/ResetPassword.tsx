import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import logoDark from '@/assets/logo-klia-dark.svg';
import { CheckCircle2, Lock, AlertTriangle } from 'lucide-react';

const ResetPassword = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
      }
    });

    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      setIsRecovery(true);
    }

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      toast({ title: 'Senha muito curta', description: 'Use pelo menos 8 caracteres.', variant: 'destructive' });
      return;
    }
    if (password !== confirm) {
      toast({ title: 'Senhas não conferem', description: 'Verifique e tente novamente.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      toast({ title: 'Erro ao redefinir senha', description: error.message, variant: 'destructive' });
    } else {
      setSuccess(true);
      toast({ title: 'Senha redefinida', description: 'Você será redirecionado ao login.' });
      await supabase.auth.signOut();
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <img src={logoDark} alt="KL Engenharia" className="h-10 sm:h-8 mx-auto mb-2" />
          <h1 className="text-xs font-normal text-muted-foreground/60">Redefinir acesso</h1>
        </div>

        {success ? (
          <div className="text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Senha redefinida</h2>
              <p className="text-sm text-muted-foreground mt-1">Redirecionando para o login…</p>
            </div>
          </div>
        ) : !isRecovery ? (
          <div className="text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-destructive" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Link inválido ou expirado</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Solicite um novo link de recuperação na tela de login.
              </p>
            </div>
            <Button onClick={() => navigate('/login')} className="w-full">
              Voltar ao login
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Lock className="h-5 w-5 text-primary" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Nova senha</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Defina uma nova senha para seu acesso
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nova senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="h-12"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirmar senha</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="h-12"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12"
              disabled={loading || !password || !confirm}
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                'Redefinir senha'
              )}
            </Button>
          </form>
        )}

        <p className="text-center text-[10px] text-muted-foreground/40">
          Desenvolvido por <a href="https://www.instagram.com/fcs_studio/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors font-medium">FCS-STUDIO</a>
        </p>
      </div>
    </main>
  );
};

export default ResetPassword;
