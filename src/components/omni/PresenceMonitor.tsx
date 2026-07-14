import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePresenceDetails } from '@/hooks/usePresence';
import { useAuth } from '@/components/AuthProvider';
import { cn } from '@/lib/utils';

/**
 * Quem está respirando dentro da plataforma agora — e em que tela.
 *
 * A rota vem do PresenceBeacon montado nos dois layouts. Mostramos o NOME da
 * tela, não a URL crua: "Custos do projeto" diz mais que /internal/projects/:id.
 */

/** Traduz rota → nome humano. Segmentos de id viram '·' para não vazar dado. */
function describePath(path?: string): string {
  if (!path) return 'em algum lugar';

  const named: Array<[RegExp, string]> = [
    [/^\/internal\/hq/, 'O.M.N.I.'],
    [/^\/internal\/dashboard/, 'Dashboard'],
    [/^\/internal\/projects\/[^/]+\/financial/, 'Financeiro de uma obra'],
    [/^\/internal\/projects\/[^/]+/, 'Detalhe de uma obra'],
    [/^\/internal\/projects/, 'Projetos'],
    [/^\/internal\/costs/, 'Custos'],
    [/^\/internal\/materials/, 'Materiais'],
    [/^\/internal\/purchases/, 'Compras'],
    [/^\/internal\/estoque/, 'Estoque'],
    [/^\/internal\/chat/, 'Chat'],
    [/^\/internal\/team/, 'Equipe'],
    [/^\/internal\/clients/, 'Empresas'],
    [/^\/internal\/users/, 'Usuários'],
    [/^\/internal\/analytics/, 'Análises'],
    [/^\/internal\/agenda/, 'Agenda'],
    [/^\/internal\/timeline/, 'Atualizações'],
    [/^\/internal\/settings/, 'Configurações'],
    [/^\/internal\/profile/, 'Perfil'],
    [/^\/client\/dashboard/, 'Painel do cliente'],
    [/^\/client\/projects\/[^/]+/, 'Obra dele'],
    [/^\/client\/projects/, 'Obras dele'],
    [/^\/client\/documents/, 'Documentos'],
    [/^\/client\/approvals/, 'Aprovações'],
    [/^\/client\/tickets/, 'Chamados'],
    [/^\/client\/timeline/, 'Linha do tempo'],
    [/^\/client\/weekly-summary/, 'Resumo semanal'],
    [/^\/login/, 'Tela de login'],
  ];

  for (const [re, label] of named) if (re.test(path)) return label;
  return path.replace(/\/[0-9a-f-]{8,}/gi, '/·');
}

interface Person {
  id: string;
  name: string;
  portal: 'interno' | 'cliente' | '—';
}

export function PresenceMonitor() {
  const { user } = useAuth();
  const presences = usePresenceDetails(user?.id);
  const [people, setPeople] = useState<Record<string, Person>>({});

  const ids = useMemo(() => Object.keys(presences), [presences]);
  const idsKey = ids.join(',');

  useEffect(() => {
    const missing = ids.filter((id) => !(id in people));
    if (missing.length === 0) return;
    let cancelled = false;

    void (async () => {
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from('profiles').select('id, full_name').in('id', missing),
        supabase.from('user_roles').select('user_id, role').in('user_id', missing),
      ]);
      if (cancelled) return;

      const roleOf: Record<string, Person['portal']> = {};
      for (const r of (roles ?? []) as { user_id: string; role: string }[]) {
        roleOf[r.user_id] = r.role === 'internal' ? 'interno' : 'cliente';
      }

      setPeople((prev) => {
        const next = { ...prev };
        for (const id of missing) {
          next[id] = { id, name: 'Usuário', portal: roleOf[id] ?? '—' };
        }
        for (const p of (profiles ?? []) as { id: string; full_name: string | null }[]) {
          next[p.id] = {
            id: p.id,
            name: p.full_name || 'Sem nome',
            portal: roleOf[p.id] ?? '—',
          };
        }
        return next;
      });
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const list = ids.map((id) => people[id]).filter(Boolean) as Person[];
  const internos = list.filter((p) => p.portal === 'interno').length;
  const clientes = list.filter((p) => p.portal === 'cliente').length;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-baseline gap-3">
        <span className="font-mono-data text-[28px] font-semibold leading-none tabular-nums text-[#E8EAED]">
          {ids.length}
        </span>
        <span className="font-mono-data text-[10px] uppercase tracking-[0.16em] text-[#C3C7CC]">
          online agora
        </span>
        <span className="ml-auto font-mono-data text-[10px] tabular-nums text-[#A1A6AD]">
          {internos} equipe · {clientes} cliente
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {list.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-[#A1A6AD]">
            Ninguém online.
          </p>
        ) : (
          <ul className="flex flex-col">
            {list.map((p) => {
              const where = describePath(presences[p.id]?.path);
              const isClient = p.portal === 'cliente';
              return (
                <li
                  key={p.id}
                  className="flex items-center gap-2.5 border-b border-[#2E323A] py-2 last:border-0"
                >
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-[#E8EAED]">
                      {p.name}
                      {p.id === user?.id && (
                        <span className="ml-1.5 font-mono-data text-[10px] text-[#A1A6AD]">
                          você
                        </span>
                      )}
                    </span>
                    <span className="block truncate font-mono-data text-[10px] text-[#A1A6AD]">
                      {where}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-[3px] px-1.5 py-[2px] font-mono-data text-[9px] uppercase tracking-[0.1em]',
                      isClient
                        ? 'bg-[#e8472a]/12 text-[#FF7F63]'
                        : 'bg-[#16181C] text-[#A1A6AD]',
                    )}
                  >
                    {p.portal}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
