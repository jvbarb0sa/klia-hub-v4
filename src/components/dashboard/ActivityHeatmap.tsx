import { memo, useMemo, useState } from 'react';
import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameDay,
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
  isToday: boolean;
  weekday: number; // 0 = dom
}

interface ActivityHeatmapProps {
  projects: Project[];
  updates: Update[];
  events?: Array<{ startsAt: Date | string }>;
  days?: number;
}

const WEIGHTS = { updates: 1, stages: 2, events: 1 } as const;
const CELL = 13; // px
const GAP = 3;   // px
const STEP = CELL + GAP;

const WEEKDAY_LABEL = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function fmtKey(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

function quantiles(values: number[]): [number, number, number, number] {
  if (values.length === 0) return [1, 2, 3, 4];
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  return [q(0.25), q(0.5), q(0.75), q(0.95)];
}

function ActivityHeatmapImpl({ projects, updates, events = [], days = 365 }: ActivityHeatmapProps) {
  const [hover, setHover] = useState<{ col: number; row: number; cell: DayBucket } | null>(null);

  const data = useMemo(() => {
    const today = startOfDay(new Date());
    const safeDays = Math.max(1, days || 365);
    const rangeStart = subDays(today, safeDays - 1);
    const gridStart = startOfWeek(rangeStart, { weekStartsOn: 0 });
    const totalCols = Math.max(1, Math.ceil((differenceInCalendarDays(today, gridStart) + 1) / 7));

    const buckets = new Map<string, DayBucket>();
    for (let i = 0; i < totalCols * 7; i++) {
      const d = addDays(gridStart, i);
      if (d > today) continue;
      const k = fmtKey(d);
      buckets.set(k, {
        date: d, key: k, updates: 0, stages: 0, events: 0, total: 0, weighted: 0,
        level: 0, isToday: isSameDay(d, today), weekday: d.getDay(),
      });
    }

    const inRange = (d: Date) => d >= rangeStart && d <= today;

    for (const u of (updates || [])) {
      if (!u?.createdAt) continue;
      const d = startOfDay(new Date(u.createdAt));
      if (!inRange(d)) continue;
      const b = buckets.get(fmtKey(d));
      if (b) b.updates++;
    }

    for (const p of (projects || [])) {
      if (!p?.id) continue;
      const stages: Stage[] = getProjectStages(p.id) || [];
      for (const s of stages) {
        if (!s || s.status !== 'completed' || !s.endDate) continue;
        const d = startOfDay(new Date(s.endDate));
        if (!inRange(d)) continue;
        const b = buckets.get(fmtKey(d));
        if (b) b.stages++;
      }
    }

    for (const ev of (events || [])) {
      if (!ev?.startsAt) continue;
      const d = startOfDay(new Date(ev.startsAt));
      if (!inRange(d)) continue;
      const b = buckets.get(fmtKey(d));
      if (b) b.events++;
    }

    buckets.forEach((b) => {
      b.total = b.updates + b.stages + b.events;
      b.weighted =
        b.updates * WEIGHTS.updates + b.stages * WEIGHTS.stages + b.events * WEIGHTS.events;
    });

    const active = Array.from(buckets.values()).filter((b) => b.weighted > 0).map((b) => b.weighted);
    const [q1, q2, q3, q4] = quantiles(active);
    buckets.forEach((b) => {
      if (b.weighted <= 0) b.level = 0;
      else if (b.weighted <= q1) b.level = 1;
      else if (b.weighted <= q2) b.level = 2;
      else if (b.weighted <= q3) b.level = 3;
      else b.level = 4;
    });

    // matriz
    const weeks: (DayBucket | null)[][] = [];
    for (let c = 0; c < totalCols; c++) {
      const col: (DayBucket | null)[] = [];
      for (let r = 0; r < 7; r++) {
        const d = addDays(gridStart, c * 7 + r);
        col.push(d > today ? null : buckets.get(fmtKey(d)) ?? null);
      }
      weeks.push(col);
    }

    // estatísticas
    let totalActivities = 0;
    let totalUpdates = 0;
    let totalStages = 0;
    let totalEvents = 0;
    let activeDays = 0;
    let peak: DayBucket | null = null;
    const byWeekday = [0, 0, 0, 0, 0, 0, 0];
    const byWeek: number[] = new Array(totalCols).fill(0);

    buckets.forEach((b) => {
      totalActivities += b.total;
      totalUpdates += b.updates;
      totalStages += b.stages;
      totalEvents += b.events;
      if (b.total > 0) activeDays++;
      if (!peak || b.weighted > peak.weighted) peak = b;
      byWeekday[b.weekday] += b.total;
    });
    weeks.forEach((col, ci) => {
      col.forEach((cell) => { if (cell) byWeek[ci] += cell.total; });
    });

    // streak atual (dias consecutivos com atividade contando de hoje pra trás)
    let streak = 0;
    for (let i = 0; i < days; i++) {
      const d = subDays(today, i);
      const b = buckets.get(fmtKey(d));
      if (b && b.total > 0) streak++;
      else if (i > 0) break; // permite hoje vazio sem cortar
      else continue;
    }

    // best weekday
    let bestWeekday = 0;
    byWeekday.forEach((v, i) => { if (v > byWeekday[bestWeekday]) bestWeekday = i; });

    // delta últimos 30 vs 30 anteriores
    let last30 = 0, prev30 = 0;
    buckets.forEach((b) => {
      const diff = differenceInCalendarDays(today, b.date);
      if (diff >= 0 && diff < 30) last30 += b.total;
      else if (diff >= 30 && diff < 60) prev30 += b.total;
    });
    const delta = prev30 === 0 ? (last30 > 0 ? 100 : 0) : Math.round(((last30 - prev30) / prev30) * 100);

    // série diária dos últimos 30 dias (sparkline)
    const last30Series: number[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = subDays(today, i);
      const b = buckets.get(fmtKey(d));
      last30Series.push(b ? b.total : 0);
    }

    // últimos 7 dias pra dot-streak
    const last7Series: { date: Date; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(today, i);
      const b = buckets.get(fmtKey(d));
      last7Series.push({ date: d, total: b?.total ?? 0 });
    }

    // melhor streak histórico
    let bestStreak = 0, run = 0;
    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(today, i);
      const b = buckets.get(fmtKey(d));
      if (b && b.total > 0) { run++; if (run > bestStreak) bestStreak = run; }
      else run = 0;
    }

    return {
      weeks, totalCols,
      totals: { totalActivities, totalUpdates, totalStages, totalEvents, activeDays },
      peak,
      byWeekday,
      bestWeekday,
      byWeek,
      streak,
      bestStreak,
      delta,
      last30,
      prev30,
      last30Series,
      last7Series,
    };
  }, [projects, updates, events, days]);

  const {
    weeks, totalCols, totals, peak, byWeekday, bestWeekday, byWeek,
    streak, bestStreak, delta, last30, prev30, last30Series, last7Series,
  } = data;

  const levelClass = (lvl: DayBucket['level']) =>
    [
      'bg-muted/30',
      'bg-foreground/12',
      'bg-foreground/28',
      'bg-foreground/55',
      'bg-foreground/90',
    ][lvl];

  // mês labels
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

  const maxWeekTotal = Math.max(1, ...byWeek);
  const maxWeekdayTotal = Math.max(1, ...byWeekday);
  const gridWidth = totalCols * STEP - GAP;

  return (
    <section className="rounded-[6px] border border-border bg-card overflow-hidden">
      {/* ── HEADER COM HERO METRICS ── */}
      <header className="px-4 md:px-5 pt-5 pb-4 md:pt-4 md:pb-3 border-b border-border/60">
        <div className="flex items-end justify-between gap-5 md:gap-6 flex-wrap">
          <div className="min-w-0">
            <p className="text-[11px] md:text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
              Pulso operacional · 12 meses
            </p>
            <div className="flex items-baseline gap-3 mt-2 md:mt-1.5">
              <h2 className="text-[32px] md:text-[28px] font-semibold text-foreground tabular-nums leading-none tracking-tight">
                {totals.totalActivities.toLocaleString('pt-BR')}
              </h2>
              <span className="text-[13px] md:text-[12px] text-muted-foreground">
                atividades em <span className="text-foreground font-semibold tabular-nums">{totals.activeDays}</span> dias
              </span>
            </div>
          </div>

          {/* mini KPIs editoriais — grid 2x2 no mobile, strip horizontal no desktop */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-5 w-full pt-1 md:pt-0 md:w-auto md:flex md:items-stretch md:divide-x md:divide-border/60 md:-my-1 md:gap-0">
            <Metric
              label="Últimos 30d"
              value={last30.toLocaleString('pt-BR')}
              viz={<Sparkline values={last30Series} />}
              sub={
                last30 === 0 && prev30 === 0 ? (
                  <span className="text-muted-foreground/70">aguardando primeira ação</span>
                ) : prev30 === 0 ? (
                  <span className="text-muted-foreground">primeira janela registrada</span>
                ) : (
                  <span className={cn(
                    'tabular-nums font-medium',
                    delta > 0 ? 'text-status-success'
                    : delta < 0 ? 'text-muted-foreground'
                    : 'text-muted-foreground'
                  )}>
                    {delta > 0 ? '↑' : delta < 0 ? '↓' : '·'} {Math.abs(delta)}% <span className="text-muted-foreground/70">vs 30d ant.</span>
                  </span>
                )
              }
            />
            <Metric
              label="Streak"
              value={streak > 0 ? `${streak}d` : '—'}
              viz={<StreakDots data={last7Series} />}
              sub={
                <span className="text-muted-foreground">
                  {streak === 0
                    ? 'nenhum dia ativo na semana'
                    : bestStreak > streak
                      ? <>recorde <span className="text-foreground tabular-nums">{bestStreak}d</span></>
                      : 'novo recorde em curso'}
                </span>
              }
            />
            <Metric
              label="Pico"
              value={peak && peak.weighted > 0 ? format(peak.date, "d 'de' MMM", { locale: ptBR }) : '—'}
              viz={peak && peak.weighted > 0
                ? <span className="text-[9px] uppercase tracking-[0.1em] text-muted-foreground/60 tabular-nums">{format(peak.date, 'yyyy')}</span>
                : null}
              sub={
                <span className="text-muted-foreground tabular-nums">
                  {peak && peak.weighted > 0
                    ? <><span className="text-foreground font-medium">{peak.total}</span> ação{peak.total > 1 ? 'es' : ''} no dia</>
                    : 'sem registros ainda'}
                </span>
              }
            />
            <Metric
              label="Pico semanal"
              value={byWeekday[bestWeekday] > 0 ? WEEKDAY_LABEL[bestWeekday] : '—'}
              viz={<WeekdayMini values={byWeekday} best={bestWeekday} />}
              sub={
                <span className="text-muted-foreground tabular-nums">
                  {byWeekday[bestWeekday] > 0
                    ? <><span className="text-foreground font-medium">{byWeekday[bestWeekday].toLocaleString('pt-BR')}</span> ações acumuladas</>
                    : 'distribuição em formação'}
                </span>
              }
            />
          </div>
        </div>
      </header>

      {/* ── BODY: GRID + WEEKDAY BARS ── */}
      <div className="px-4 md:px-5 py-4 md:py-4 flex gap-5">
        <div className="overflow-x-auto flex-1 min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div style={{ width: gridWidth + 28 }}>
            {/* month labels */}
            <div className="relative h-3.5 ml-[28px]" style={{ width: gridWidth }}>
              {monthLabels.map(({ col, label }) => (
                <span
                  key={`${col}-${label}`}
                  className="absolute text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground/70"
                  style={{ left: col * STEP }}
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="flex mt-1">
              {/* day labels */}
              <div
                className="flex flex-col mr-2 text-[9px] font-medium text-muted-foreground/60 select-none"
                style={{ gap: GAP }}
              >
                {['', 'Seg', '', 'Qua', '', 'Sex', ''].map((d, i) => (
                  <span key={i} className="leading-none" style={{ height: CELL }}>
                    {d}
                  </span>
                ))}
              </div>

              {/* columns */}
              <div className="flex" style={{ gap: GAP }}>
                {weeks.map((col, ci) => (
                  <div key={ci} className="flex flex-col" style={{ gap: GAP }}>
                    {col.map((cell, ri) => {
                      if (!cell) {
                        return <span key={ri} style={{ width: CELL, height: CELL }} />;
                      }
                      const isHover = hover && (hover.col === ci || hover.row === ri);
                      const isExact = hover && hover.col === ci && hover.row === ri;
                      return (
                        <span
                          key={ri}
                          onMouseEnter={() => setHover({ col: ci, row: ri, cell })}
                          onMouseLeave={() => setHover(null)}
                          className={cn(
                            'rounded-[2px] transition-all duration-100 cursor-default',
                            levelClass(cell.level),
                            cell.isToday && 'ring-1 ring-foreground ring-offset-1 ring-offset-card',
                            isExact && 'ring-1 ring-foreground/80 ring-offset-1 ring-offset-card scale-110',
                            !isExact && isHover && 'opacity-100',
                            hover && !isHover && 'opacity-40',
                          )}
                          style={{ width: CELL, height: CELL }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* weekly trend ribbon */}
            <div className="mt-3 ml-[28px]" style={{ width: gridWidth }}>
              <div className="flex items-end" style={{ gap: GAP, height: 20 }}>
                {byWeek.map((v, i) => (
                  <span
                    key={i}
                    className={cn(
                      'rounded-[1px] transition-colors',
                      hover && hover.col === i ? 'bg-foreground' : 'bg-foreground/25',
                    )}
                    style={{
                      width: CELL,
                      height: Math.max(1, (v / maxWeekTotal) * 20),
                    }}
                  />
                ))}
              </div>
              <p className="text-[9px] font-medium uppercase tracking-[0.1em] text-muted-foreground/60 mt-1">
                Volume semanal
              </p>
            </div>
          </div>
        </div>

        {/* weekday bars side panel */}
        <aside className="shrink-0 w-[140px] border-l border-border/60 pl-5 hidden md:block">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70 mb-2.5">
            Por dia da semana
          </p>
          <div className="space-y-1.5">
            {byWeekday.map((v, i) => {
              const pct = (v / maxWeekdayTotal) * 100;
              const isBest = i === bestWeekday && v > 0;
              return (
                <div key={i} className="flex items-center gap-2">
                  <span className={cn(
                    'text-[10px] font-medium w-6 tabular-nums',
                    isBest ? 'text-foreground' : 'text-muted-foreground'
                  )}>
                    {WEEKDAY_LABEL[i]}
                  </span>
                  <div className="flex-1 h-[6px] bg-muted/40 rounded-[1px] overflow-hidden">
                    <div
                      className={cn(
                        'h-full transition-all',
                        isBest ? 'bg-foreground' : 'bg-foreground/40',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-muted-foreground w-8 text-right">
                    {v}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* ── FOOTER: BREAKDOWN + HOVER DETAIL + LEGEND ── */}
      <footer className="px-4 md:px-5 py-4 md:py-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:gap-y-2">
        {/* hover OR composition */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] md:text-[11px] tabular-nums min-h-[16px]">
          {hover ? (
            <>
              <span className="text-foreground font-semibold">
                {format(hover.cell.date, "d 'de' MMMM, yyyy", { locale: ptBR })}
              </span>
              {hover.cell.total === 0 ? (
                <span className="text-muted-foreground">sem atividade</span>
              ) : (
                <span className="text-muted-foreground">
                  {hover.cell.total} {hover.cell.total === 1 ? 'ação' : 'ações'}
                  {hover.cell.stages > 0 && <> · <span className="text-foreground">{hover.cell.stages}</span> etapa{hover.cell.stages > 1 ? 's' : ''}</>}
                  {hover.cell.updates > 0 && <> · <span className="text-foreground">{hover.cell.updates}</span> update{hover.cell.updates > 1 ? 's' : ''}</>}
                  {hover.cell.events > 0 && <> · <span className="text-foreground">{hover.cell.events}</span> evento{hover.cell.events > 1 ? 's' : ''}</>}
                </span>
              )}
            </>
          ) : (
            <>
              <BreakdownDot label="etapas" value={totals.totalStages} total={totals.totalActivities} weight="bg-foreground/90" />
              <BreakdownDot label="updates" value={totals.totalUpdates} total={totals.totalActivities} weight="bg-foreground/55" />
              <BreakdownDot label="eventos" value={totals.totalEvents} total={totals.totalActivities} weight="bg-foreground/28" />
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] md:text-[10px] text-muted-foreground">
          <span>Menos</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={cn('rounded-[2px] w-[13px] h-[13px] md:w-[11px] md:h-[11px]', levelClass(lvl))} />
          ))}
          <span>Mais</span>
        </div>
      </footer>
    </section>
  );
}

/* ── sub: hero metric ── */
function Metric({
  label, value, sub, viz,
}: { label: string; value: string; sub: React.ReactNode; viz?: React.ReactNode }) {
  return (
    <div className="md:px-4 md:first:pl-0 md:last:pr-0 md:py-1 md:min-w-[120px] min-w-0">
      <p className="text-[10.5px] md:text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground/70">
        {label}
      </p>
      <div className="flex items-baseline gap-2 mt-1.5 md:mt-0.5">
        <p className="text-[19px] md:text-[15px] font-semibold text-foreground tabular-nums leading-none md:leading-tight">
          {value}
        </p>
        {viz ? <div className="flex-1 min-w-0">{viz}</div> : null}
      </div>
      <p className="text-[12px] md:text-[10px] mt-1.5 md:mt-1 leading-snug md:leading-tight truncate">{sub}</p>
    </div>
  );
}

/* ── sub: sparkline 30 dias ── */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const hasAny = values.some((v) => v > 0);
  return (
    <div className="flex items-end gap-[1.5px] h-[18px]" aria-hidden>
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            'w-[2px] rounded-[0.5px]',
            !hasAny ? 'bg-muted/50'
              : v === 0 ? 'bg-foreground/8'
              : 'bg-foreground/60',
          )}
          style={{ height: Math.max(1.5, (v / max) * 18) }}
        />
      ))}
    </div>
  );
}

/* ── sub: 7 pontinhos do streak ── */
function StreakDots({ data }: { data: { date: Date; total: number }[] }) {
  return (
    <div className="flex items-center gap-[3px]" aria-hidden>
      {data.map((d, i) => {
        const active = d.total > 0;
        const isToday = i === data.length - 1;
        return (
          <span
            key={i}
            title={`${format(d.date, "d 'de' MMM", { locale: ptBR })} · ${d.total}`}
            className={cn(
              'w-[6px] h-[6px] rounded-full',
              active ? 'bg-foreground/85' : 'bg-foreground/15',
              isToday && 'ring-1 ring-foreground/50 ring-offset-1 ring-offset-card',
            )}
          />
        );
      })}
    </div>
  );
}

/* ── sub: 7 mini-barras por dia da semana ── */
function WeekdayMini({ values, best }: { values: number[]; best: number }) {
  const max = Math.max(1, ...values);
  const hasAny = values.some((v) => v > 0);
  return (
    <div className="flex items-end gap-[2px] h-[18px]" aria-hidden>
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            'w-[5px] rounded-[1px]',
            !hasAny ? 'bg-muted/50'
              : i === best && v > 0 ? 'bg-foreground/85'
              : v === 0 ? 'bg-foreground/10'
              : 'bg-foreground/40',
          )}
          style={{ height: Math.max(2, (v / max) * 18) }}
        />
      ))}
    </div>
  );
}

/* ── sub: breakdown chip ── */
function BreakdownDot({ label, value, total, weight }: { label: string; value: number; total: number; weight: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('w-[8px] h-[8px] rounded-[1px]', weight)} />
      <span className="text-muted-foreground">
        <span className="text-foreground font-semibold">{value.toLocaleString('pt-BR')}</span> {label}
        <span className="text-muted-foreground/60"> ({pct}%)</span>
      </span>
    </span>
  );
}

export const ActivityHeatmap = memo(ActivityHeatmapImpl);