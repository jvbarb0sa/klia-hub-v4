import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';
import { KliaLoader } from '@/components/loading/KliaLoader';
import { logAuth } from '@/lib/authDiagnostics';
import { useEffect } from 'react';

interface ProtectedRouteProps {
  expectedPortal: 'client' | 'internal';
  children: React.ReactNode;
}

export default function ProtectedRoute({ expectedPortal, children }: ProtectedRouteProps) {
  const { user, portalRoles, activePortal, setActivePortal, signOut, loading } = useAuth();
  const navigate = useNavigate();

  const allowed = !!user && portalRoles.includes(expectedPortal);
  const noRoles = !!user && portalRoles.length === 0;

  useEffect(() => {
    if (loading || !user) return;
    if (noRoles) {
      logAuth('roles_empty', { email: user.email, portal: expectedPortal });
      return;
    }
    if (!allowed) {
      logAuth('portal_mismatch', {
        email: user.email,
        portal: expectedPortal,
        extra: { active: activePortal ?? 'none', has: portalRoles.join(',') },
      });
    }
  }, [loading, user, allowed, noRoles, expectedPortal, activePortal, portalRoles]);

  // Show loading while auth state is being resolved
  if (loading) {
    return <KliaLoader fullScreen text="Verificando autenticação..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowed) {
    return <>{children}</>;
  }

  // User authenticated but has no roles assigned — force sign-out and back to login.
  if (noRoles) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-8">
        <div className="max-w-sm text-center space-y-6">
          <div className="mx-auto h-14 w-14 rounded-[6px] bg-amber-100 flex items-center justify-center">
            <ShieldAlert className="h-8 w-8 text-amber-600" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-semibold text-foreground">Acesso não configurado</h1>
            <p className="text-sm text-muted-foreground">
              Sua conta ainda não possui vínculo com nenhum portal. Peça a um administrador
              da KL Engenharia para liberar seu acesso.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={async () => { await signOut(); navigate('/login', { replace: true }); }}
          >
            Voltar ao login
          </Button>
        </div>
      </div>
    );
  }

  const correctPath = portalRoles.includes('client') ? '/client/projects' : '/internal/dashboard';
  const portalLabel = portalRoles.includes('client') ? 'Portal do Cliente' : 'Painel Interno';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-8">
      <div className="max-w-sm text-center space-y-6">
        <div className="mx-auto h-14 w-14 rounded-[6px] bg-amber-100 flex items-center justify-center">
          <ShieldAlert className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-amber-600" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-xl font-semibold text-foreground">Área incorreta</h1>
          <p className="text-sm text-muted-foreground">
            Você não tem acesso a esta área. Esta seção é exclusiva para{' '}
            {expectedPortal === 'internal' ? 'a equipe interna' : 'clientes'}.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button onClick={() => {
            const role = portalRoles[0];
            if (role) setActivePortal(role);
            navigate(correctPath, { replace: true });
          }} className="w-full">
            Ir para o {portalLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
