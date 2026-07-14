import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

/**
 * Feed implacável: tudo que a equipe faz, ao vivo.
 *
 * Lê o histórico recente de `audit_logs` e depois fica escutando INSERTs pelo
 * Realtime — cada ação nova entra no topo com um flash. O que aparece aqui é o
 * que o banco de fato registrou; não há filtro cosmético escondendo nada.
 */

interface AuditRow {
  id: string;
  user_id: string;
  action: string;
  table_name: string;
  record_id: string;
  created_at: string;
}

const MAX_ROWS = 60;

/** Ações destrutivas ou de comando ganham destaque — é o que você quer ver de relance. */
function severityOf(action: string): 'critical' | 'omni' | 'normal' {
  const a = action.toLowerCase();
  if (a.startsWith('omni.')) return 'omni';
  if (a.includes('delete') || a.includes('remove') || a.includes('destroy')) return 'critical';
  return 'normal';
}

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour12: false });
}

export function AuditStream() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [live, setLive] = useState(false);
  const flashRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('id, user_id, action, table_name, record_id, created_at')
        .order('created_at', { ascending: false })
        .limit(MAX_ROWS);
      if (!cancelled && data) setRows(data as AuditRow[]);
    })();

    const channel = supabase
      .channel('omni-audit-stream')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        (payload) => {
          const row = payload.new as AuditRow;
          flashRef.current.add(row.id);
          setRows((prev) => [row, ...prev].slice(0, MAX_ROWS));
        },
      )
      .subscribe((status) => setLive(status === 'SUBSCRIBED'));

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, []);

  // Resolve nomes dos autores em lote, só para os ids que ainda não conhecemos.
  const unknownIds = useMemo(() => {
    const ids = new Set(rows.map((r) => r.user_id));
    return [...ids].filter((id) => !(id in names));
  }, [rows, names]);

  useEffect(() => {
    if (unknownIds.length === 0) return;
    let cancelled = false;

    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', unknownIds);
      if (cancelled || !data) return;
      setNames((prev) => {
        const next = { ...prev };
        for (const id of unknownIds) next[id] = 'Desconhecido';
        for (const p of data as { id: string; full_name: string | null }[]) {
          next[p.id] = p.full_name || 'Sem nome';
        }
        return next;
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [unknownIds]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 px-4 pt-3 pb-2">
        <span
          aria-hidden
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            live ? 'bg-[#34D399] animate-pulse' : 'bg-[#4A5058]',
          )}
        />
        <span className="font-mono-data text-[10px] uppercase tracking-[0.16em] text-[#C3C7CC]">
          {live ? 'Transmitindo ao vivo' : 'Conectando…'}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
        {rows.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-[#A1A6AD]">
            Sem atividade registrada.
          </p>
        ) : (
          <ul className="flex flex-col">
            {rows.map((r) => {
              const sev = severityOf(r.action);
              const isNew = flashRef.current.has(r.id);
              return (
                <li
                  key={r.id}
                  className={cn(
                    'flex items-baseline gap-2.5 border-b border-[#2E323A] py-1.5 font-mono-data text-[11px] last:border-0',
                    isNew && 'animate-in fade-in-0 slide-in-from-top-1 duration-500',
                  )}
                >
                  <span className="shrink-0 tabular-nums text-[#A1A6AD]">
                    {timeOf(r.created_at)}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 truncate max-w-[110px]',
                      sev === 'critical' ? 'text-[#FF7F63]' : 'text-[#C3C7CC]',
                    )}
                  >
                    {names[r.user_id] ?? '…'}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 rounded-[3px] px-1 py-[1px] text-[10px] tracking-[0.06em]',
                      sev === 'critical' && 'bg-[#e8472a]/15 text-[#FF7F63]',
                      sev === 'omni' && 'bg-[#FBBF24]/15 text-[#FBBF24]',
                      sev === 'normal' && 'bg-[#16181C] text-[#C3C7CC]',
                    )}
                  >
                    {r.action}
                  </span>
                  <span className="min-w-0 truncate text-[#A1A6AD]">{r.table_name}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
