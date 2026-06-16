import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  expectedPortal: 'client' | 'internal';
  children: React.ReactNode;
}

export default function ProtectedRoute({ expectedPortal, children }: ProtectedRouteProps) {
  const { user, portalRoles, setActivePortal, loading } = useAuth();
  const navigate = useNavigate();

  // Show loading while auth state is being resolved
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (portalRoles.includes(expectedPortal)) {
    return <>{children}</>;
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
