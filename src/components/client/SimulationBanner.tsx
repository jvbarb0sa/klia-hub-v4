import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { Eye, X } from 'lucide-react';

/**
 * Faixa fina no topo do Portal do Cliente que avisa quando um usuário
 * INTERNAL está simulando um cliente. Cliente real nunca vê este banner.
 */
export function SimulationBanner() {
  const { activePortal, activeClientId, setActivePortal, internalAccessLevel } = useAuth();
  const navigate = useNavigate();
  const { data: clients = [] } = useClientsQuery();

  const isAdmin = internalAccessLevel === 'admin';
  if (!isAdmin || activePortal !== 'client' || !activeClientId) return null;

  const client = clients.find(c => c.id === activeClientId);

  const handleExit = () => {
    setActivePortal('internal');
    navigate('/internal/dashboard');
  };

  return (
    <div className="flex items-center justify-between gap-3 border-b border-primary-foreground/20 bg-primary px-4 py-2.5 text-[12px] text-primary-foreground md:px-7 relative z-50">
      <div className="flex min-w-0 items-center gap-2">
        <Eye className="h-4 w-4 shrink-0 text-primary-foreground" />
        <span className="truncate">
          <span className="font-bold tracking-wide text-primary-foreground">⚠️ MODO DEUS: </span>
          Simulando visão de{' '}
          <span className="font-bold text-primary-foreground">
            {client?.name ?? 'cliente'}
          </span>
          {client?.company && (
            <span className="font-mono-data text-primary-foreground/75"> · {client.company}</span>
          )}
        </span>
      </div>
      <button
        type="button"
        onClick={handleExit}
        className="flex shrink-0 items-center gap-1.5 rounded-[6px] border border-primary-foreground/50 bg-primary-foreground/15 px-3 py-1.5 text-[11px] font-bold text-primary-foreground transition-all hover:bg-primary-foreground/25 hover:border-primary-foreground/70 active:scale-[0.98]"
      >
        <X className="h-3.5 w-3.5" />
        Encerrar Simulação
      </button>
    </div>
  );
}