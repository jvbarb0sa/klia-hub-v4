import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

/**
 * Trilha de auditoria — tudo que a equipe faz, ao vivo.
 *
 * A primeira versão listava "Lucas · UPDATE · costs" e parava aí. Isso não é
 * auditoria, é fofoca: você fica sabendo que ALGO mudou, mas não O QUÊ. Agora
 * cada linha abre e mostra o diff real, campo a campo.
 *
 * É a diferença entre "alguém mexeu no custo" e "o Lucas baixou o custo da
 * fundação de 180.000 para 40.000 às 14:02". Só a segunda serve para decidir
 * alguma coisa.
 */

interface AuditRow {
  id: string;
  user_id: string;
  action: string;
  table_name: string;
  record_id: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

const MAX_ROWS = 80;

type Filter = 'all' | 'critical' | 'omni';

function severityOf(action: string): 'critical' | 'omni' | 'normal' {
  const a = action.toLowerCase();
  if (a.startsWith('omni.') || a.startsWith('simulation.')) return 'omni';
  if (a.includes('delete') || a.includes('remove') || a.includes('destroy')) return 'critical';
  return 'normal';
}

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour12: false });
}

/** Ruído: campos que mudam sozinhos e não revelam intenção de ninguém. */
const NOISE = new Set(['updated_at', 'created_at', 'id', 'search_vector']);

function fmt(v: unknown): string {
  if (v === null || v === undefined) return '∅';
  if (typeof v === 'object') return JSON.stringify(v);
  const s = String(v);
  return s.length > 40 ? s.slice(0, 40) + '…' : s;
}

/** O que de fato mudou entre o antes e o depois. */
function diffOf(row: AuditRow): Array<{ field: string; from: unknown; to: unknown }> {
  const before = (row.old_value ?? {}) as Record<string, unknown>;
  const after = (row.new_value ?? {}) as Record<string, unknown>;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const out: Array<{ field: string; from: unknown; to: unknown }> = [];

  for (const k of keys) {
    if (NOISE.has(k)) continue;
    if (JSON.stringify(before[k]) === JSON.stringify(after[k])) continue;
    out.push({ field: k, from: before[k], to: after[k] });
  }
  return out;
}

export function AuditStream() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [live, setLive] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const flashRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('id, user_id, action, table_name, record_id, old_value, new_value, created_at')
        .order('created_at', { ascending: false })
        .limit(MAX_ROWS);
      if (!cancelled && data) setRows(data as unknown as AuditRow[]);
    })();

    const channel = supabase
      .channel('omni-audit-stream')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        (payload) => {
          const row = payload.new as unknown as AuditRow;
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

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const sev = severityOf(r.action);
      if (filter === 'critical' && sev !== 'critical') return false;
      if (filter === 'omni' && sev !== 'omni') return false;
      if (!q) return true;
      const who = (names[r.user_id] ?? '').toLowerCase();
      return (
        who.includes(q) ||
        r.action.toLowerCase().includes(q) ||
        r.table_name.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query, names]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      critical: rows.filter((r) => severityOf(r.action) === 'critical').length,
      omni: rows.filter((r) => severityOf(r.action) === 'omni').length,
    }),
    [rows],
  );

  const FILTERS: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: 'Tudo' },
    { key: 'critical', label: 'Deleções' },
    { key: 'omni', label: 'Comando' },
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 space-y-2 px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              live ? 'animate-pulse bg-[#34D399]' : 'bg-[#4A5058]',
            )}
          />
          <span className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#C3C7CC]">
            {live ? 'Ao vivo' : 'Conectando…'}
          </span>

          <div className="ml-auto flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  'rounded-[5px] px-2 py-[3px] font-mono-data text-[9.5px] uppercase tracking-[0.08em] transition-colors',
                  'focus-visible:outline-none focus-visible:ring-[2px] focus-visible:ring-[#FF7F63]/50',
                  filter === f.key
                    ? 'bg-[#2E323A] text-[#E8EAED]'
                    : 'text-[#A1A6AD] hover:bg-[#16181C] hover:text-[#C3C7CC]',
                )}
              >
                {f.label}
                <span className="ml-1 tabular-nums">{counts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#A1A6AD]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por pessoa, ação ou tabela…"
            className="w-full rounded-[6px] border border-[#6E747C] bg-[#0A0B0D] py-1.5 pl-7 pr-2 font-mono-data text-[11px] text-[#E8EAED] outline-none placeholder:text-[#A1A6AD] focus:border-[#7C838B]"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
        {visible.length === 0 ? (
          <p className="py-6 text-center font-mono-data text-[11px] text-[#A1A6AD]">
            {rows.length === 0 ? 'Sem atividade registrada.' : 'Nada com esse filtro.'}
          </p>
        ) : (
          <ul className="flex flex-col">
            {visible.map((r) => {
              const sev = severityOf(r.action);
              const isNew = flashRef.current.has(r.id);
              const isOpen = expanded === r.id;
              const diff = isOpen ? diffOf(r) : [];

              return (
                <li
                  key={r.id}
                  className={cn(
                    'border-b border-[#2E323A] last:border-0',
                    isNew && 'animate-in fade-in-0 slide-in-from-top-1 duration-500',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : r.id)}
                    className={cn(
                      'flex w-full items-baseline gap-2 py-1.5 text-left font-mono-data text-[11px] transition-colors',
                      'hover:bg-[#16181C] focus-visible:bg-[#16181C] focus-visible:outline-none',
                    )}
                  >
                    <ChevronRight
                      className={cn(
                        'h-3 w-3 shrink-0 translate-y-[2px] text-[#A1A6AD] transition-transform',
                        isOpen && 'rotate-90',
                      )}
                    />
                    <span className="shrink-0 tabular-nums text-[#A1A6AD]">
                      {timeOf(r.created_at)}
                    </span>
                    <span
                      className={cn(
                        'max-w-[100px] shrink-0 truncate',
                        sev === 'critical' ? 'text-[#FF7F63]' : 'text-[#C3C7CC]',
                      )}
                    >
                      {names[r.user_id] ?? '…'}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-[3px] px-1 py-[1px] text-[10px] tracking-[0.06em]',
                        sev === 'critical' && 'bg-[#e8472a]/20 text-[#FF7F63]',
                        sev === 'omni' && 'bg-[#FBBF24]/15 text-[#FBBF24]',
                        sev === 'normal' && 'bg-[#16181C] text-[#C3C7CC]',
                      )}
                    >
                      {r.action}
                    </span>
                    <span className="min-w-0 truncate text-[#A1A6AD]">{r.table_name}</span>
                  </button>

                  {/* O diff: o que realmente mudou */}
                  {isOpen && (
                    <div className="mb-2 ml-5 rounded-[6px] border border-[#2E323A] bg-[#0A0B0D] p-2.5">
                      {diff.length === 0 ? (
                        <p className="font-mono-data text-[10px] text-[#A1A6AD]">
                          {r.old_value || r.new_value
                            ? 'Nenhum campo relevante mudou.'
                            : 'Este registro não guardou o antes/depois.'}
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-1.5">
                          {diff.map((d) => (
                            <li
                              key={d.field}
                              className="grid grid-cols-[minmax(0,104px)_1fr] gap-2 font-mono-data text-[10.5px]"
                            >
                              <span className="truncate text-[#C3C7CC]">{d.field}</span>
                              <span className="flex min-w-0 flex-wrap items-baseline gap-1.5">
                                <span className="truncate text-[#A1A6AD] line-through">
                                  {fmt(d.from)}
                                </span>
                                <span aria-hidden className="text-[#A1A6AD]">
                                  →
                                </span>
                                <span className="truncate font-semibold text-[#E8EAED]">
                                  {fmt(d.to)}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-2 truncate font-mono-data text-[9.5px] text-[#A1A6AD]">
                        registro {r.record_id}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
