import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { Eye, X } from 'lucide-react';

/**
 * Faixa fina no topo do Portal do Cliente que avisa quando um usuário
 * INTERNAL está simulando um cliente. Cliente real nunca vê este banner.
 */
export function SimulationBanner() {
  const { activePortal, activeClientId, portalRoles, setActivePortal } = useAuth();
  const navigate = useNavigate();
  const { data: clients = [] } = useClientsQuery();

  const isInternal = portalRoles.includes('internal');
  if (!isInternal || activePortal !== 'client' || !activeClientId) return null;

  const client = clients.find(c => c.id === activeClientId);

  const handleExit = () => {
    setActivePortal('internal');
    navigate('/internal/dashboard');
  };

  return (
    <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/60 px-4 py-1.5 text-[11px] text-muted-foreground md:px-7">
      <div className="flex min-w-0 items-center gap-2">
        <Eye className="h-3 w-3 shrink-0" />
        <span className="truncate">
          Visualizando como{' '}
          <span className="font-semibold text-foreground">
            {client?.name ?? 'cliente'}
          </span>
          {client?.company && (
            <span className="font-mono-data text-muted-foreground"> · {client.company}</span>
          )}{' '}
          — modo interno
        </span>
      </div>
      <button
        type="button"
        onClick={handleExit}
        className="flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-background"
      >
        <X className="h-3 w-3" />
        Sair da simulação
      </button>
    </div>
  );
}