import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { EventBlock } from './EventBlock';
import {
  CalendarEvent,
  WORKDAY_START_HOUR,
  WORKDAY_END_HOUR,
  HOUR_HEIGHT_PX,
} from './types';
import {
  addDays,
  addMinutes,
  startOfWeek,
  format,
  isSameDay,
  isToday,
  differenceInMinutes,
  setHours,
  setMinutes,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface WeekViewProps {
  anchorDate: Date;
  events: CalendarEvent[];
  selectedEventId?: string;
  onEventClick: (event: CalendarEvent, anchor: HTMLElement) => void;
  onEmptySlotClick: (date: Date, anchor: HTMLElement) => void;
  onEventMove?: (eventId: string, newStart: Date, newEnd: Date) => void;
}

export function WeekView({
  anchorDate,
  events,
  selectedEventId,
  onEventClick,
  onEmptySlotClick,
  onEventMove,
}: WeekViewProps) {
  const weekStart = startOfWeek(anchorDate, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const hours = Array.from(
    { length: WORKDAY_END_HOUR - WORKDAY_START_HOUR + 1 },
    (_, i) => WORKDAY_START_HOUR + i
  );

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const pixelFromDate = (d: Date): number => {
    const minutesSinceStart =
      (d.getHours() - WORKDAY_START_HOUR) * 60 + d.getMinutes();
    return (minutesSinceStart / 60) * HOUR_HEIGHT_PX;
  };

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    days.forEach((d) => map.set(d.toDateString(), []));
    events.forEach((ev) => {
      if (ev.allDay) return;
      const key = ev.startsAt.toDateString();
      if (map.has(key)) map.get(key)!.push(ev);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, weekStart.getTime()]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = (8 - WORKDAY_START_HOUR) * HOUR_HEIGHT_PX;
    }
  }, []);

  const [dropTarget, setDropTarget] = useState<{ dayIndex: number; hour: number; half: 0 | 1 } | null>(null);

  const handleSlotClick =
    (day: Date, hour: number, minutes: number) =>
    (e: React.MouseEvent<HTMLDivElement>) => {
      const date = setMinutes(setHours(day, hour), minutes);
      onEmptySlotClick(date, e.currentTarget);
    };

  const handleDragOver = useCallback(
    (dayIndex: number, hour: number, half: 0 | 1) =>
    (e: React.DragEvent<HTMLDivElement>) => {
      if (!e.dataTransfer.types.includes('application/calendar-event-id')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDropTarget({ dayIndex, hour, half });
    },
    []
  );

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDropTarget(null);
  }, []);

  const handleDrop = useCallback(
    (day: Date, hour: number, half: 0 | 1) =>
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDropTarget(null);
      const eventId = e.dataTransfer.getData('application/calendar-event-id');
      const oldStart = e.dataTransfer.getData('application/calendar-event-start');
      const oldEnd = e.dataTransfer.getData('application/calendar-event-end');
      if (!eventId || !oldStart || !oldEnd || !onEventMove) return;

      const minutes = half === 0 ? 0 : 30;
      const newStart = setMinutes(setHours(day, hour), minutes);
      const duration = differenceInMinutes(new Date(oldEnd), new Date(oldStart));
      const newEnd = addMinutes(newStart, duration);
      onEventMove(eventId, newStart, newEnd);
    },
    [onEventMove]
  );

  return (
    <div className={cn(
      'flex flex-col h-full overflow-hidden',
      'rounded-[6px] border border-border bg-card',
    )}>
      {/* ── Sticky day header ── */}
      <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-muted/20 z-sticky">
        {/* gutter */}
        <div aria-hidden="true" className="border-r border-border/60" />
        {days.map((day) => {
          const today = isToday(day);
          return (
            <div
              key={day.toISOString()}
              className={cn(
                'flex flex-col items-center justify-center h-[68px] gap-0.5',
                'border-l border-border/60',
                today && 'bg-primary/[0.06]',
              )}
            >
              <span className={cn(
                'text-[10px] uppercase tracking-[0.1em] font-semibold',
                today ? 'text-primary' : 'text-muted-foreground/60',
              )}>
                {format(day, 'EEE', { locale: ptBR })}
              </span>
              <span
                className={cn(
                  'flex items-center justify-center h-10 w-10 sm:h-7 sm:w-7 rounded-full text-[14px] font-semibold tabular-nums',
                  today
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground',
                )}
              >
                {format(day, 'd')}
              </span>
              {today && (
                <span className="text-[9px] uppercase tracking-[0.14em] font-semibold text-primary mt-0.5">
                  Hoje
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Scrollable time grid ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto relative">
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] relative">
          {/* Hour gutter */}
          <div className="border-r border-border/60">
            {hours.map((hour) => (
              <div
                key={hour}
                className="relative flex items-start justify-end pr-3"
                style={{ height: HOUR_HEIGHT_PX }}
              >
                <span className="-mt-[6px] text-[10px] tabular-nums font-semibold text-muted-foreground/70 select-none">
                  {hour.toString().padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((day) => {
            const dayEvents = eventsByDay.get(day.toDateString()) || [];
            const showNowLine = isSameDay(day, now);
            const laidOut = layoutDayEvents(dayEvents);
            const today = isToday(day);

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  'relative border-l border-border/50',
                  today && 'bg-primary/[0.035]',
                )}
              >
                {hours.map((hour) => {
                  const dayIndex = days.indexOf(day);
                  const isDropTop = dropTarget?.dayIndex === dayIndex && dropTarget?.hour === hour && dropTarget?.half === 0;
                  const isDropBottom = dropTarget?.dayIndex === dayIndex && dropTarget?.hour === hour && dropTarget?.half === 1;

                  return (
                    <div
                      key={hour}
                      className="relative border-b border-border/45"
                      style={{ height: HOUR_HEIGHT_PX }}
                    >
                      {/* Half-hour guide */}
                      <div className="absolute inset-x-0 top-1/2 h-px bg-border/25" aria-hidden="true" />

                      {/* Click/drop zones */}
                      <div
                        className={cn(
                          "absolute inset-x-0 top-0 h-1/2 cursor-pointer transition-colors duration-100",
                          isDropTop ? 'bg-primary/10' : 'hover:bg-primary/[0.03]',
                        )}
                        onClick={handleSlotClick(day, hour, 0)}
                        onDragOver={handleDragOver(dayIndex, hour, 0)}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop(day, hour, 0)}
                        aria-label={`Criar evento às ${hour}:00`}
                        role="button"
                        tabIndex={-1}
                      />
                      <div
                        className={cn(
                          "absolute inset-x-0 bottom-0 h-1/2 cursor-pointer transition-colors duration-100",
                          isDropBottom ? 'bg-primary/10' : 'hover:bg-primary/[0.03]',
                        )}
                        onClick={handleSlotClick(day, hour, 30)}
                        onDragOver={handleDragOver(dayIndex, hour, 1)}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop(day, hour, 1)}
                        aria-label={`Criar evento às ${hour}:30`}
                        role="button"
                        tabIndex={-1}
                      />
                    </div>
                  );
                })}

                {/* Now line */}
                {showNowLine && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute left-0 right-0 z-sticky pointer-events-none"
                    style={{ top: pixelFromDate(now) }}
                    aria-hidden="true"
                  >
                    <div className="relative h-0">
                      <div className="absolute -left-[5px] top-0 -translate-y-1/2 h-[10px] w-[10px] rounded-full bg-[hsl(var(--status-error))]" />
                      <div className="absolute left-0 right-0 top-0 h-[2px] bg-[hsl(var(--status-error))] shadow-[0_0_0_1px_hsl(var(--status-error)/0.15)]" />
                    </div>
                  </motion.div>
                )}

                {/* Positioned events */}
                <div className="absolute inset-0 pointer-events-none px-0.5">
                  {laidOut.map(({ event, column, totalColumns, hasConflict }) => {
                    const top = pixelFromDate(event.startsAt);
                    const duration = Math.max(
                      15,
                      differenceInMinutes(event.endsAt, event.startsAt)
                    );
                    const height = (duration / 60) * HOUR_HEIGHT_PX;
                    const colWidth = 100 / totalColumns;
                    const leftPct = column * colWidth;
                    const widthPct = colWidth - 0.5;

                    return (
                      <div
                        key={event.id}
                        className="absolute pointer-events-auto"
                        style={{
                          top,
                          height: Math.max(height, 20),
                          left: `calc(${leftPct}% + 1px)`,
                          width: `calc(${widthPct}% - 1px)`,
                        }}
                      >
                        <EventBlock
                          event={event}
                          isSelected={event.id === selectedEventId}
                          compact={height < 36}
                          draggable={!!onEventMove}
                          hasConflict={hasConflict}
                          onClick={(anchor, ev) => onEventClick(ev, anchor)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function layoutDayEvents(events: CalendarEvent[]): Array<{
  event: CalendarEvent;
  column: number;
  totalColumns: number;
  hasConflict: boolean;
}> {
  const sorted = [...events].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime()
  );

  const columns: CalendarEvent[][] = [];

  sorted.forEach((ev) => {
    let placed = false;
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      const last = col[col.length - 1];
      if (last.endsAt.getTime() <= ev.startsAt.getTime()) {
        col.push(ev);
        placed = true;
        break;
      }
    }
    if (!placed) {
      columns.push([ev]);
    }
  });

  const totalColumns = Math.max(columns.length, 1);

  // Conflict = any other event in the day overlapping in time.
  const conflictIds = new Set<string>();
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (a.startsAt < b.endsAt && b.startsAt < a.endsAt) {
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }

  const result: Array<{
    event: CalendarEvent;
    column: number;
    totalColumns: number;
    hasConflict: boolean;
  }> = [];

  columns.forEach((col, colIndex) => {
    col.forEach((ev) => {
      result.push({
        event: ev,
        column: colIndex,
        totalColumns,
        hasConflict: conflictIds.has(ev.id),
      });
    });
  });

  return result;
}
