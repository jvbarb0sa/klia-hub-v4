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
    <div className="flex items-center justify-between gap-3 border-b-2 border-red-500/50 bg-[#2b0808] px-4 py-2.5 text-[12px] text-red-100 md:px-7 shadow-[0_4px_20px_rgba(220,38,38,0.25)] relative z-50">
      <div className="flex min-w-0 items-center gap-2">
        <Eye className="h-4 w-4 shrink-0 text-red-500" />
        <span className="truncate">
          <span className="font-bold tracking-wide text-red-500">⚠️ MODO DEUS: </span>
          Simulando visão de{' '}
          <span className="font-bold text-white">
            {client?.name ?? 'cliente'}
          </span>
          {client?.company && (
            <span className="font-mono-data text-red-200/70"> · {client.company}</span>
          )}
        </span>
      </div>
      <button
        type="button"
        onClick={handleExit}
        className="flex shrink-0 items-center gap-1.5 rounded-[6px] border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-100 transition-all hover:bg-red-500/30 hover:border-red-400 active:scale-[0.98]"
      >
        <X className="h-3.5 w-3.5" />
        Encerrar Simulação
      </button>
    </div>
  );
}