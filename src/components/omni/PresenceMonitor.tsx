import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePresence } from '@/hooks/usePresence';
import { useAuth } from '@/components/AuthProvider';
import { cn } from '@/lib/utils';

/**
 * Quem está respirando dentro da plataforma agora.
 *
 * Reaproveita o canal `global-presence` que o app já mantém (o mesmo que
 * alimenta o contador do dashboard) e resolve os nomes/portais de quem aparece.
 *
 * Limite honesto: o canal atual só publica `user_id` e `online_at`. Saber a PÁGINA
 * exata que cada um está vendo exige o app inteiro publicar isso na presença —
 * é uma mudança de instrumentação, não de tela. Fica para a Fase 2.
 */

interface Person {
  id: string;
  name: string;
  portal: 'interno' | 'cliente' | '—';
}

export function PresenceMonitor() {
  const { user } = useAuth();
  const onlineIds = usePresence(user?.id);
  const [people, setPeople] = useState<Record<string, Person>>({});

  const ids = [...onlineIds];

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
  }, [ids.join(',')]);

  const list = ids.map((id) => people[id]).filter(Boolean) as Person[];
  const internos = list.filter((p) => p.portal === 'interno').length;
  const clientes = list.filter((p) => p.portal === 'cliente').length;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-baseline gap-3">
        <span className="font-mono-data text-[28px] font-semibold leading-none tabular-nums text-white">
          {ids.length}
        </span>
        <span className="font-mono-data text-[10px] uppercase tracking-[0.16em] text-white/35">
          online agora
        </span>
        <span className="ml-auto font-mono-data text-[10px] tabular-nums text-white/30">
          {internos} equipe · {clientes} cliente
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {list.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-white/25">
            Ninguém online.
          </p>
        ) : (
          <ul className="flex flex-col">
            {list.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-2.5 border-b border-white/[0.04] py-2 last:border-0"
              >
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                />
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-white/80">
                  {p.name}
                  {p.id === user?.id && (
                    <span className="ml-1.5 font-mono-data text-[10px] text-white/30">você</span>
                  )}
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-[3px] px-1.5 py-[2px] font-mono-data text-[9px] uppercase tracking-[0.1em]',
                    p.portal === 'interno'
                      ? 'bg-white/[0.06] text-white/50'
                      : 'bg-[#e8472a]/12 text-[#e8472a]/90',
                  )}
                >
                  {p.portal}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
