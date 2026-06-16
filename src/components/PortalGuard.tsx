import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';

interface PortalGuardProps {
  expectedPortal: 'client' | 'internal';
}

export default function PortalGuard({ expectedPortal }: PortalGuardProps) {
  const navigate = useNavigate();
  const savedRole = sessionStorage.getItem('portal-role') as 'client' | 'internal' | null;

  // No role saved (not logged in) → redirect to login
  if (!savedRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-8">
        <div className="max-w-sm text-center space-y-6">
          <div className="mx-auto h-14 w-14 rounded-[6px] bg-muted flex items-center justify-center">
            <ShieldAlert className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-semibold text-foreground">Acesso necessário</h1>
            <p className="text-sm text-muted-foreground">Faça login para acessar esta área.</p>
          </div>
          <Button onClick={() => navigate('/login')} className="w-full">Ir para o Login</Button>
        </div>
      </div>
    );
  }

  // Role mismatch → show warning
  if (savedRole !== expectedPortal) {
    const isClient = savedRole === 'client';
    const correctPath = isClient ? '/client/projects' : '/internal/dashboard';
    const portalLabel = isClient ? 'Portal do Cliente' : 'Painel Interno';

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-8">
        <div className="max-w-sm text-center space-y-6">
          <div className="mx-auto h-14 w-14 rounded-[6px] bg-amber-100 flex items-center justify-center">
            <ShieldAlert className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-amber-600" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-semibold text-foreground">Área incorreta</h1>
            <p className="text-sm text-muted-foreground">
              Você está logado como <strong>{isClient ? 'cliente' : 'equipe interna'}</strong>. Esta área é exclusiva para{' '}
              {expectedPortal === 'internal' ? 'a equipe interna' : 'clientes'}.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button onClick={() => navigate(correctPath)} className="w-full">
              Ir para o {portalLabel}
            </Button>
            <Button variant="outline" onClick={() => navigate('/login')} className="w-full">
              Voltar ao Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null; // Access OK
}
