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
        <Search className="pointer-events-none absolute left-[26px] top-1/2 mt-[6px] h-3.5 w-3.5 -translate-y-1/2 text-[#A1A6AD]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cliente…"
          className="w-full rounded-[7px] border border-[#6E747C] bg-[#0A0B0D] py-2 pl-8 pr-3 text-[12.5px] text-[#E8EAED] outline-none placeholder:text-[#A1A6AD] focus:border-[#7C838B]"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {isLoading ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-[#A1A6AD]">
            Carregando clientes…
          </p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-[#A1A6AD]">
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
                    'group flex w-full items-center gap-2.5 border-b border-[#2E323A] py-2.5 text-left transition-colors last:border-0',
                    'hover:bg-[#101114] focus-visible:bg-[#101114] focus-visible:outline-none',
                  )}
                >
                  <Eye className="h-3.5 w-3.5 shrink-0 text-[#A1A6AD] transition-colors group-hover:text-[#FF7F63]" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-[#E8EAED]">
                      {c.name}
                    </span>
                    {c.company && (
                      <span className="block truncate font-mono-data text-[10px] text-[#A1A6AD]">
                        {c.company}
                      </span>
                    )}
                  </div>
                  {/* Sempre visível: um botão que só aparece no hover é uma porta
                      sem maçaneta — e no toque não existe hover nenhum. */}
                  <span className="shrink-0 font-mono-data text-[10px] uppercase tracking-[0.1em] text-[#A1A6AD] transition-colors group-hover:text-[#FF7F63]">
                    Entrar
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="m-4 mt-3 shrink-0 rounded-[6px] border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-2.5 font-mono-data text-[10px] leading-relaxed text-[#FBBF24]">
        Entrar na visão de um cliente fica registrado em audit_logs com seu nome e
        o horário. O cliente não é notificado, mas o rastro existe — e é isso que
        te protege numa auditoria de LGPD.
      </p>
    </div>
  );
}
