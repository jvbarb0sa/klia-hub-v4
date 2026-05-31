import { memo, useMemo } from 'react';
import {
  addDays,
  differenceInCalendarDays,
  format,
  startOfDay,
  startOfWeek,
  subDays,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { Project, Stage, Update } from '@/types';
import { getProjectStages } from '@/stores/projectStore';

/* ── Tipos ── */
interface DayBucket {
  date: Date;
  key: string;
  updates: number;
  stages: number;
  events: number;
  total: number;
  weighted: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ActivityHeatmapProps {
  projects: Project[];
  updates: Update[];
  /** Eventos opcionais (Agenda). Omissível — fallback usa só updates + etapas. */
  events?: Array<{ startsAt: Date | string }>;
  /** dias para trás (default: 365) */
  days?: number;
}

const WEIGHTS = { updates: 1, stages: 2, events: 1 } as const;

function fmtKey(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/* Quantis nos dias ATIVOS (>0). Evita 1 outlier achatar tudo. */
function quantiles(values: number[]): [number, number, number, number] {
  if (values.length === 0) return [1, 2, 3, 4];
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  return [q(0.25), q(0.5), q(0.75), q(0.95)];
}

function ActivityHeatmapImpl({ projects, updates, events = [], days = 365 }: ActivityHeatmapProps) {
  const { weeks, totals, peak } = useMemo(() => {
    const today = startOfDay(new Date());
    const rangeStart = subDays(today, days - 1);
    // alinhar ao domingo anterior para preencher coluna 0
    const gridStart = startOfWeek(rangeStart, { weekStartsOn: 0 });
    const totalCols = Math.ceil((differenceInCalendarDays(today, gridStart) + 1) / 7);

    // bucket inicial: todos os dias do range
    const buckets = new Map<string, DayBucket>();
    for (let i = 0; i < totalCols * 7; i++) {
      const d = addDays(gridStart, i);
      if (d > today) continue;
      const k = fmtKey(d);
      buckets.set(k, {
        date: d, key: k, updates: 0, stages: 0, events: 0, total: 0, weighted: 0, level: 0,
      });
    }

    const inRange = (d: Date) => d >= rangeStart && d <= today;

    // updates
    for (const u of updates) {
      const d = startOfDay(new Date(u.createdAt));
      if (!inRange(d)) continue;
      const b = buckets.get(fmtKey(d));
      if (b) b.updates++;
    }

    // etapas concluídas
    for (const p of projects) {
      const stages: Stage[] = getProjectStages(p.id);
      for (const s of stages) {
        if (s.status !== 'completed' || !s.endDate) continue;
        const d = startOfDay(new Date(s.endDate));
        if (!inRange(d)) continue;
        const b = buckets.get(fmtKey(d));
        if (b) b.stages++;
      }
    }

    // eventos
    for (const ev of events) {
      const d = startOfDay(new Date(ev.startsAt));
      if (!inRange(d)) continue;
      const b = buckets.get(fmtKey(d));
      if (b) b.events++;
    }

    // pesos + total
    buckets.forEach((b) => {
      b.total = b.updates + b.stages + b.events;
      b.weighted =
        b.updates * WEIGHTS.updates + b.stages * WEIGHTS.stages + b.events * WEIGHTS.events;
    });

    // quantis sobre dias ativos
    const active = Array.from(buckets.values()).filter((b) => b.weighted > 0).map((b) => b.weighted);
    const [q1, q2, q3, q4] = quantiles(active);
    buckets.forEach((b) => {
      if (b.weighted <= 0) b.level = 0;
      else if (b.weighted <= q1) b.level = 1;
      else if (b.weighted <= q2) b.level = 2;
      else if (b.weighted <= q3) b.level = 3;
      else b.level = 4;
    });

    // montar matriz semanas x 7 dias
    const weeks: (DayBucket | null)[][] = [];
    for (let c = 0; c < totalCols; c++) {
      const col: (DayBucket | null)[] = [];
      for (let r = 0; r < 7; r++) {
        const d = addDays(gridStart, c * 7 + r);
        col.push(d > today ? null : buckets.get(fmtKey(d)) ?? null);
      }
      weeks.push(col);
    }

    // totais
    let totalActivities = 0;
    let totalStages = 0;
    let peakBucket: DayBucket | null = null;
    buckets.forEach((b) => {
      totalActivities += b.total;
      totalStages += b.stages;
      if (!peakBucket || b.weighted > peakBucket.weighted) peakBucket = b;
    });

    return {
      weeks,
      totals: { totalActivities, totalStages },
      peak: peakBucket,
    };
  }, [projects, updates, events, days]);

  const levelClass = (lvl: DayBucket['level']) =>
    [
      'bg-muted/40',
      'bg-foreground/15',
      'bg-foreground/30',
      'bg-foreground/55',
      'bg-foreground/85',
    ][lvl];

  // labels de mês — exibe quando muda o mês na linha do topo (row 0)
  const monthLabels: { col: number; label: string }[] = [];
  let lastMonth = -1;
  weeks.forEach((col, idx) => {
    const first = col.find((c) => c !== null);
    if (!first) return;
    const m = first.date.getMonth();
    if (m !== lastMonth) {
      monthLabels.push({ col: idx, label: format(first.date, 'MMM', { locale: ptBR }) });
      lastMonth = m;
    }
  });

  return (
    <section className="rounded-[6px] border border-border bg-card">
      {/* header */}
      <header className="px-5 py-3.5 border-b border-border/60 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-foreground tracking-tight">
            Atividade dos últimos 12 meses
          </h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Updates publicados, etapas concluídas e eventos da agenda — agregados por dia.
          </p>
        </div>
      </header>

      {/* grid */}
      <div className="px-5 pt-3 pb-2 overflow-x-auto">
        <div className="inline-block min-w-full">
          {/* labels de mês */}
          <div className="relative h-3.5 ml-[26px]" style={{ width: weeks.length * 13 }}>
            {monthLabels.map(({ col, label }) => (
              <span
                key={`${col}-${label}`}
                className="absolute text-[9px] font-medium text-muted-foreground uppercase tracking-wider"
                style={{ left: col * 13 }}
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex">
            {/* labels de dia */}
            <div className="flex flex-col gap-[2px] mr-1.5 text-[9px] text-muted-foreground/70 select-none">
              {['', 'Seg', '', 'Qua', '', 'Sex', ''].map((d, i) => (
                <span key={i} className="h-[11px] leading-[11px]">
                  {d}
                </span>
              ))}
            </div>

            {/* colunas */}
            <div className="flex gap-[2px]">
              {weeks.map((col, ci) => (
                <div key={ci} className="flex flex-col gap-[2px]">
                  {col.map((cell, ri) => {
                    if (!cell) {
                      return <span key={ri} className="w-[11px] h-[11px]" />;
                    }
                    const breakdown: string[] = [];
                    if (cell.stages) breakdown.push(`${cell.stages} etapa${cell.stages > 1 ? 's' : ''} concluída${cell.stages > 1 ? 's' : ''}`);
                    if (cell.updates) breakdown.push(`${cell.updates} update${cell.updates > 1 ? 's' : ''}`);
                    if (cell.events) breakdown.push(`${cell.events} evento${cell.events > 1 ? 's' : ''}`);
                    const title =
                      cell.total === 0
                        ? `${format(cell.date, "d 'de' MMM", { locale: ptBR })} · sem atividade`
                        : `${format(cell.date, "d 'de' MMM", { locale: ptBR })} · ${cell.total} atividade${cell.total > 1 ? 's' : ''}${breakdown.length ? ` (${breakdown.join(', ')})` : ''}`;
                    return (
                      <span
                        key={ri}
                        title={title}
                        className={cn(
                          'w-[11px] h-[11px] rounded-[2px] transition-colors hover:ring-1 hover:ring-foreground/40 cursor-default',
                          levelClass(cell.level),
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* footer: stats + legenda */}
      <footer className="px-5 py-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-muted-foreground tabular-nums">
          <span className="text-foreground font-semibold">{totals.totalActivities.toLocaleString('pt-BR')}</span> atividades
          {' · '}
          <span className="text-foreground font-semibold">{totals.totalStages.toLocaleString('pt-BR')}</span> etapas concluídas
          {peak && peak.weighted > 0 && (
            <>
              {' · '}pico em{' '}
              <span className="text-foreground font-semibold">
                {format(peak.date, "d 'de' MMM", { locale: ptBR })}
              </span>
            </>
          )}
        </p>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>Menos</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={cn('w-[10px] h-[10px] rounded-[2px]', levelClass(lvl))} />
          ))}
          <span>Mais</span>
        </div>
      </footer>
    </section>
  );
}

export const ActivityHeatmap = memo(ActivityHeatmapImpl);