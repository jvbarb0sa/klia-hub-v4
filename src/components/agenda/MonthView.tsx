import { useMemo, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  CalendarEvent,
  getCategoryFor,
  TYPE_TO_CATEGORY,
  EVENT_CATEGORIES,
  EventCategory,
} from './types';
import { computeMonthLoad } from '@/hooks/useAgendaInsights';
import {
  addDays,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  differenceInMinutes,
  addMinutes,
  setHours,
  setMinutes,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MonthViewProps {
  anchorDate: Date;
  events: CalendarEvent[];
  selectedEventId?: string;
  onEventClick: (event: CalendarEvent, anchor: HTMLElement) => void;
  onDayClick?: (date: Date) => void;
  onEventMove?: (eventId: string, newStart: Date, newEnd: Date) => void;
}

const WEEKDAY_LABELS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const MAX_VISIBLE_EVENTS = 3;

export function MonthView({
  anchorDate,
  events,
  selectedEventId,
  onEventClick,
  onDayClick,
  onEventMove,
}: MonthViewProps) {
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  const handleDragOver = useCallback(
    (dayKey: string) => (e: React.DragEvent<HTMLDivElement>) => {
      if (!e.dataTransfer.types.includes('application/calendar-event-id')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDropTargetKey(dayKey);
    },
    []
  );

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDropTargetKey(null);
  }, []);

  const handleDrop = useCallback(
    (day: Date) => (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDropTargetKey(null);
      const eventId = e.dataTransfer.getData('application/calendar-event-id');
      const oldStart = e.dataTransfer.getData('application/calendar-event-start');
      const oldEnd = e.dataTransfer.getData('application/calendar-event-end');
      if (!eventId || !oldStart || !oldEnd || !onEventMove) return;

      const prev = new Date(oldStart);
      const duration = differenceInMinutes(new Date(oldEnd), prev);
      const newStart = setMinutes(setHours(day, prev.getHours()), prev.getMinutes());
      const newEnd = addMinutes(newStart, duration);
      onEventMove(eventId, newStart, newEnd);
    },
    [onEventMove]
  );

  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = useMemo(() => {
    const result: Date[] = [];
    let current = gridStart;
    while (current <= gridEnd) {
      result.push(current);
      current = addDays(current, 1);
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridStart.getTime(), gridEnd.getTime()]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((ev) => {
      const key = ev.startsAt.toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ev);
    });
    map.forEach((list) =>
      list.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    );
    return map;
  }, [events]);

  // Fase 4 — heatmap: carga normalizada por dia + dia pico
  const { byDay: loadByDay, peakKey } = useMemo(
    () => computeMonthLoad(events),
    [events],
  );

  return (
    <div className={cn(
      'relative flex flex-col h-full overflow-hidden',
      'rounded-[6px] border border-border bg-card',
    )}>
      {/* ── Weekday header ── */}
      <div className="grid grid-cols-7 border-b border-border/80 bg-card">
        {WEEKDAY_LABELS.map((label, i) => (
          <div
            key={label}
            className={cn(
              'py-2.5 text-center',
              i > 0 && 'border-l border-border/30',
            )}
          >
            <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground/60">
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* ── Day grid ── */}
      <div className="flex-1 grid grid-cols-7 auto-rows-fr">
        {days.map((day, idx) => {
          const dayKey = day.toDateString();
          const dayEvents = eventsByDay.get(dayKey) || [];
          const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS);
          const hiddenCount = dayEvents.length - visibleEvents.length;

          const inMonth = isSameMonth(day, anchorDate);
          const today = isToday(day);
          const isDrop = dropTargetKey === format(day, 'yyyy-MM-dd');

          // Carga: contagem por CATEGORIA para o glifo de densidade
          const catCounts = new Map<EventCategory, number>();
          dayEvents.forEach((ev) => {
            const c = TYPE_TO_CATEGORY[ev.eventType];
            catCounts.set(c, (catCounts.get(c) || 0) + 1);
          });
          const catOrder = Array.from(catCounts.keys()).slice(0, 5);
          const isHeavy = inMonth && dayEvents.length >= 4;

          // Heatmap: 5 níveis discretos sobre fundo
          const load = inMonth ? loadByDay.get(dayKey) : undefined;
          const heatStep =
            load && load.intensity > 0
              ? load.intensity > 0.8
                ? 4
                : load.intensity > 0.6
                ? 3
                : load.intensity > 0.4
                ? 2
                : load.intensity > 0.2
                ? 1
                : 0
              : -1;
          const heatClass =
            heatStep === 4
              ? 'bg-foreground/[0.10]'
              : heatStep === 3
              ? 'bg-foreground/[0.07]'
              : heatStep === 2
              ? 'bg-foreground/[0.05]'
              : heatStep === 1
              ? 'bg-foreground/[0.03]'
              : heatStep === 0
              ? 'bg-foreground/[0.015]'
              : '';
          const isPeak = inMonth && peakKey === dayKey && (load?.count || 0) > 1;

          const col = idx % 7;
          const row = Math.floor(idx / 7);

          return (
            <div
              key={dayKey}
              className={cn(
                'group relative flex flex-col text-left',
                'min-h-[112px] cursor-pointer',
                'transition-colors duration-150',

                col > 0 && 'border-l border-border/60',
                row > 0 && 'border-t border-border/60',

                inMonth ? 'bg-card' : 'bg-muted/60 dark:bg-muted/25',
                today && 'bg-primary/[0.06] ring-1 ring-inset ring-primary/20',
                isDrop && 'bg-primary/[0.08]',

                inMonth
                  ? 'hover:bg-muted/40 dark:hover:bg-muted/20'
                  : 'hover:bg-muted/80 dark:hover:bg-muted/35',
              )}
              onClick={() => onDayClick?.(day)}
              onDragOver={handleDragOver(format(day, 'yyyy-MM-dd'))}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop(day)}
            >
              {/* Heatmap layer (Fase 4) — fica abaixo do conteúdo */}
              {heatClass && !today && (
                <div className={cn('absolute inset-0 pointer-events-none', heatClass)} aria-hidden="true" />
              )}
              {isPeak && !today && (
                <div className="absolute inset-0 ring-1 ring-inset ring-foreground/15 pointer-events-none" aria-hidden="true" />
              )}
              {/* Today: left accent bar (more presence than a top hairline) */}
              {today && (
                <div className="absolute inset-y-0 left-0 w-[2px] bg-primary" aria-hidden="true" />
              )}
              {/* Day header: number + load summary */}
              <div className="relative flex items-center justify-between px-2 pt-1.5 pb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={cn(
                      'flex items-center justify-center h-6 w-6 rounded-full text-[12px] font-medium tabular-nums',
                      !inMonth && 'text-foreground/45 dark:text-muted-foreground/55',
                      inMonth && !today && 'text-foreground font-semibold',
                      today && 'bg-primary text-primary-foreground font-semibold text-[11px]',
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                  {today ? (
                    <span className="text-[9px] uppercase tracking-[0.1em] font-semibold text-primary">
                      Hoje
                    </span>
                  ) : isPeak ? (
                    <span className="text-[9px] uppercase tracking-[0.1em] font-semibold text-foreground/70">
                      Pico
                    </span>
                  ) : null}
                </div>

                {inMonth && dayEvents.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    {/* Category mix dots — sinaliza carga e composição (por categoria) */}
                    <div className="flex items-center gap-[2px]" aria-hidden="true">
                      {catOrder.map((c) => {
                        const tok = EVENT_CATEGORIES[c];
                        return (
                          <span
                            key={c}
                            className={cn('h-1.5 w-1.5 rounded-full', tok.dotClass)}
                          />
                        );
                      })}
                    </div>
                    <span
                      className={cn(
                        'text-[10px] tabular-nums font-semibold',
                        isHeavy ? 'text-foreground' : 'text-muted-foreground/70',
                        today && 'text-primary',
                      )}
                    >
                      {dayEvents.length}
                      {load && load.critical > 0 && (
                        <span className="ml-1 text-[hsl(var(--status-error))]">
                          · {load.critical}
                        </span>
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* Event pills */}
              <div className="relative flex-1 flex flex-col gap-[2px] px-1 pb-1 min-h-0 overflow-hidden">
                {visibleEvents.map((ev) => {
                  const token = getCategoryFor(ev);
                  const TypeIcon = token.icon;
                  const startStr = format(ev.startsAt, 'HH:mm');
                  const enr = ev.enrichment;
                  const isCritical = enr?.priority === 'critical';
                  const showProject =
                    !!enr?.projectName && visibleEvents.length <= 2;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      draggable={ev.source === 'manual'}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/calendar-event-id', ev.id);
                        e.dataTransfer.setData('application/calendar-event-start', ev.startsAt.toISOString());
                        e.dataTransfer.setData('application/calendar-event-end', ev.endsAt.toISOString());
                        e.dataTransfer.effectAllowed = 'move';
                        requestAnimationFrame(() => {
                          (e.target as HTMLElement).style.opacity = '0.4';
                        });
                      }}
                      onDragEnd={(e) => {
                        (e.target as HTMLElement).style.opacity = '1';
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(ev, e.currentTarget);
                      }}
                      className={cn(
                        'flex w-full flex-col justify-center gap-[1px]',
                        showProject ? 'min-h-[34px] py-[3px]' : 'h-[26px]',
                        'pl-1.5 pr-1.5 rounded-[4px]',
                        isCritical ? 'border-l-[4px]' : 'border-l-[3px]',
                        'bg-foreground/[0.025]',
                        'transition-colors duration-100',
                        token.bgClass,
                        token.borderLClass,
                        'hover:brightness-95 dark:hover:brightness-110',
                        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary',
                        ev.id === selectedEventId && 'ring-1 ring-primary',
                        !inMonth && 'opacity-50 saturate-50',
                      )}
                      aria-label={`${token.label}: ${ev.title} às ${startStr}`}
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <TypeIcon className={cn('h-3 w-3 shrink-0', token.textClass)} />
                        {!ev.allDay && (
                          <span className={cn('text-[10.5px] tabular-nums shrink-0 font-semibold leading-none', token.textClass, 'opacity-85')}>
                            {startStr}
                          </span>
                        )}
                        <span className={cn('text-[11.5px] font-semibold truncate tracking-tight leading-none', token.textClass)}>
                          {ev.title}
                        </span>
                      </div>
                      {showProject && (
                        <span className="text-[10px] truncate text-muted-foreground/85 pl-[14px] leading-none">
                          {enr!.projectName}
                        </span>
                      )}
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDayClick?.(day);
                    }}
                    className={cn(
                      'h-[20px] px-1.5 rounded-[4px] text-left',
                      'text-[10.5px] font-semibold tabular-nums',
                      'text-foreground/70 hover:text-foreground',
                      'hover:bg-muted/40 transition-colors',
                    )}
                    aria-label={`Mais ${hiddenCount} eventos`}
                  >
                    + {hiddenCount} {hiddenCount === 1 ? 'evento' : 'eventos'}
                  </button>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
