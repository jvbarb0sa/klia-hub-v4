import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { cn } from '@/lib/utils';

/**
 * Shadow Mode — entrar na visão de um cliente.
 *
 * A máquina de simulação já existia (PortalSwitcher + activeClientId); aqui ela
 * só ganhou uma porta no centro de comando. O que MUDOU de verdade está no
 * AuthProvider: agora entrar e sair registra `simulation.enter`/`simulation.exit`
 * em audit_logs, com o autor carimbado pelo Postgres.
 *
 * Antes disso era possível abrir o portal de qualquer cliente, ler contratos,
 * faturas e documentos, e não sobrar rastro nenhum. Para uma empresa com política
 * de LGPD publicada, essa lacuna era um risco real — e é por isso que o aviso
 * abaixo existe e não é decorativo.
 */
export function ShadowPanel() {
  const { setActivePortal, setActiveClientId } = useAuth();
  const { data: clients = [], isLoading } = useClientsQuery();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q),
    );
  }, [clients, query]);

  function enter(clientId: string) {
    // A ordem importa: portal primeiro, senão o ClientLayout monta sem cliente
    // e cai no gate de seleção.
    setActivePortal('client');
    setActiveClientId(clientId);
    navigate('/client/dashboard');
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative shrink-0 px-4 pt-4 pb-3">
        <Search className="pointer-events-none absolute left-[26px] top-1/2 mt-[6px] h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cliente…"
          className="w-full rounded-[7px] border border-white/10 bg-black/40 py-2 pl-8 pr-3 text-[12.5px] text-white outline-none placeholder:text-white/50 focus:border-white/25"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {isLoading ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-white/50">
            Carregando clientes…
          </p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-white/50">
            {query ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado.'}
          </p>
        ) : (
          <ul className="flex flex-col">
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => enter(c.id)}
                  className={cn(
                    'group flex w-full items-center gap-2.5 border-b border-white/[0.04] py-2.5 text-left transition-colors last:border-0',
                    'hover:bg-white/[0.03] focus-visible:bg-white/[0.03] focus-visible:outline-none',
                  )}
                >
                  <Eye className="h-3.5 w-3.5 shrink-0 text-white/50 transition-colors group-hover:text-[#e8472a]" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-white/90">
                      {c.name}
                    </span>
                    {c.company && (
                      <span className="block truncate font-mono-data text-[10px] text-white/50">
                        {c.company}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono-data text-[10px] uppercase tracking-[0.1em] text-white/0 transition-colors group-hover:text-[#e8472a]">
                    Entrar
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="m-4 mt-3 shrink-0 rounded-[6px] border border-amber-500/25 bg-amber-500/[0.08] p-2.5 font-mono-data text-[10px] leading-relaxed text-amber-400">
        Entrar na visão de um cliente fica registrado em audit_logs com seu nome e
        o horário. O cliente não é notificado, mas o rastro existe — e é isso que
        te protege numa auditoria de LGPD.
      </p>
    </div>
  );
}
