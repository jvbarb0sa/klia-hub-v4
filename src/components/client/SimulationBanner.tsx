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
    <div className="flex items-center justify-between gap-3 border-b border-primary/40 bg-primary px-4 py-2 text-[12px] text-primary-foreground md:px-7">
      <div className="flex min-w-0 items-center gap-2">
        <Eye className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">
          Visualizando como{' '}
          <span className="font-semibold">
            {client?.name ?? 'cliente'}
          </span>
          {client?.company && (
            <span className="font-mono-data text-primary-foreground/85"> · {client.company}</span>
          )}{' '}
          <span className="text-primary-foreground/85">— modo interno</span>
        </span>
      </div>
      <button
        type="button"
        onClick={handleExit}
        className="flex shrink-0 items-center gap-1 rounded-[6px] border border-primary-foreground/30 px-2 py-1 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/15 active:scale-[0.98]"
      >
        <X className="h-3.5 w-3.5" />
        Sair da simulação
      </button>
    </div>
  );
}