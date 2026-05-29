import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  CalendarEvent,
  EVENT_TYPE_TOKENS,
  getCategoryFor,
  TYPE_TO_CATEGORY,
  EVENT_CATEGORIES,
  EventCategory,
} from './types';
import { EventStateBadges } from './EventStateBadges';
import {
  format,
  isToday,
  isTomorrow,
  isYesterday,
  isSameDay,
  differenceInMinutes,
  isWithinInterval,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MapPin, Users, CalendarX } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AgendaListViewProps {
  events: CalendarEvent[];
  selectedEventId?: string;
  onEventClick: (event: CalendarEvent, anchor: HTMLElement) => void;
}

interface DayGroup {
  date: Date;
  label: string;
  events: CalendarEvent[];
}

function getDayLabel(date: Date): string {
  if (isToday(date)) return 'Hoje';
  if (isTomorrow(date)) return 'Amanhã';
  if (isYesterday(date)) return 'Ontem';
  return format(date, "EEEE, d 'de' MMMM", { locale: ptBR });
}

export function AgendaListView({
  events,
  selectedEventId,
  onEventClick,
}: AgendaListViewProps) {
  const groups = useMemo<DayGroup[]>(() => {
    const sorted = [...events].sort(
      (a, b) => a.startsAt.getTime() - b.startsAt.getTime()
    );
    const result: DayGroup[] = [];
    let current: DayGroup | null = null;

    sorted.forEach((ev) => {
      if (!current || !isSameDay(current.date, ev.startsAt)) {
        current = {
          date: ev.startsAt,
          label: getDayLabel(ev.startsAt),
          events: [],
        };
        result.push(current);
      }
      current.events.push(ev);
    });

    return result;
  }, [events]);

  // Map of eventId -> true when overlapping with another event on the same day.
  const conflictMap = useMemo(() => {
    const map = new Map<string, boolean>();
    groups.forEach((g) => {
      const timed = g.events.filter((e) => !e.allDay);
      for (let i = 0; i < timed.length; i++) {
        for (let j = i + 1; j < timed.length; j++) {
          const a = timed[i];
          const b = timed[j];
          if (a.startsAt < b.endsAt && b.startsAt < a.endsAt) {
            map.set(a.id, true);
            map.set(b.id, true);
          }
        }
      }
    });
    return map;
  }, [groups]);

  if (events.length === 0) {
    return (
      <div className="flex items-center justify-center h-full rounded-lg border border-border bg-card">
        <div className="text-center py-16 space-y-3">
          <CalendarX className="h-10 w-10 text-muted-foreground/20 mx-auto" />
          <p className="text-[13px] text-muted-foreground">
            Nenhum evento neste período.
          </p>
          <p className="text-[11px] text-muted-foreground/50">
            Clique em "Novo evento" para começar
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden rounded-lg border border-border bg-card">
      <ScrollArea className="flex-1">
        <div className="max-w-[1280px] mx-auto px-8 py-6">
          {groups.map((group, gi) => {
            const today = isToday(group.date);
            const isPastDay = group.date.getTime() < new Date().setHours(0, 0, 0, 0);

            // Mix por categoria (poucas cores, mais legível)
            const catCounts = new Map<EventCategory, number>();
            group.events.forEach((ev) => {
              const c = TYPE_TO_CATEGORY[ev.eventType];
              catCounts.set(c, (catCounts.get(c) || 0) + 1);
            });
            const catOrder = Array.from(catCounts.keys()).slice(0, 5);

            return (
              <section
                key={group.date.toISOString()}
                className={cn(
                  'grid grid-cols-[160px_1fr_120px] gap-6 py-5',
                  'border-b border-border',
                )}
              >
                {/* Col 1 — date marker (sticky) */}
                <div className="sticky top-4 self-start">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'text-[12px] uppercase tracking-[0.12em] font-semibold',
                        today ? 'text-primary' : isPastDay ? 'text-muted-foreground/55' : 'text-muted-foreground',
                      )}
                    >
                      {format(group.date, 'EEEE', { locale: ptBR })}
                    </div>
                    {today && (
                      <span className="inline-flex items-center h-4 px-1.5 rounded-[3px] bg-primary text-primary-foreground text-[9px] uppercase tracking-[0.14em] font-semibold">
                        Hoje
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      'mt-1 text-[32px] font-semibold tabular-nums leading-none tracking-tight',
                      today ? 'text-primary' : isPastDay ? 'text-muted-foreground/70' : 'text-foreground',
                    )}
                  >
                    {format(group.date, 'd')}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground/60 capitalize">
                    {format(group.date, "MMMM yyyy", { locale: ptBR })}
                  </div>
                </div>

                {/* Col 2 — event rows */}
                <div className="flex flex-col gap-2 min-w-0">
                  {group.events.map((ev, ei) => {
                    const cat = getCategoryFor(ev);
                    const typeToken = EVENT_TYPE_TOKENS[ev.eventType];
                    const Icon = cat.icon;
                    const duration = differenceInMinutes(ev.endsAt, ev.startsAt);
                    const durationStr =
                      duration >= 60
                        ? `${Math.floor(duration / 60)}h${duration % 60 > 0 ? ` ${duration % 60}min` : ''}`
                        : `${duration}min`;
                    const originLabel = ev.relatedEntity?.label;
                    const hasConflict = conflictMap.get(ev.id) === true;
                    const isHappeningNow =
                      !ev.allDay &&
                      isWithinInterval(new Date(), { start: ev.startsAt, end: ev.endsAt });
                    const isSelected = ev.id === selectedEventId;
                    const eventIsPast = ev.endsAt.getTime() < Date.now();

                    // Fase 4 — linha "agora" antes do primeiro evento futuro do dia de hoje
                    const now = new Date();
                    const showNowLine =
                      today &&
                      ev.startsAt.getTime() >= now.getTime() &&
                      (ei === 0 ||
                        group.events[ei - 1].startsAt.getTime() < now.getTime());

                    return (
                      <div key={ev.id} className="flex flex-col">
                        {showNowLine && (
                          <div
                            className="relative flex items-center gap-2 -mt-1 mb-1 select-none"
                            aria-label="Agora"
                          >
                            <span className="text-[9.5px] uppercase tracking-[0.14em] font-semibold text-[hsl(var(--status-error))] font-mono-data tabular-nums">
                              {format(now, 'HH:mm')} · agora
                            </span>
                            <span className="flex-1 h-px bg-[hsl(var(--status-error)/0.4)]" />
                          </div>
                        )}
                      <button
                        type="button"
                        onClick={(e) => onEventClick(ev, e.currentTarget)}
                        className={cn(
                          'group grid grid-cols-[88px_1fr_auto] items-center gap-4',
                          'min-h-[56px] px-4 py-3 rounded-[6px] text-left',
                          'bg-muted/30 border-l-[3px]',
                          cat.borderLClass,
                          'transition-colors hover:bg-muted/55',
                          isSelected && 'ring-1 ring-primary bg-primary/[0.04]',
                          hasConflict && !isSelected && 'bg-[hsl(var(--status-warning)/0.06)]',
                          eventIsPast && !isSelected && !hasConflict && 'opacity-70',
                        )}
                      >
                        {/* Time col */}
                        <div className="leading-tight">
                          {ev.allDay ? (
                            <div className="text-[13px] font-semibold tabular-nums text-muted-foreground">
                              —
                            </div>
                          ) : (
                            <>
                              <div className={cn(
                                'text-[13px] font-semibold tabular-nums',
                                eventIsPast && !isHappeningNow ? 'text-muted-foreground/70' : 'text-foreground',
                              )}>
                                {format(ev.startsAt, 'HH:mm')}
                              </div>
                              <div className="text-[10px] tabular-nums text-muted-foreground/70 mt-0.5">
                                {durationStr}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Content col */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Icon className={cn('h-3.5 w-3.5 shrink-0', cat.textClass)} />
                            <span className="text-[13.5px] font-semibold text-foreground truncate">
                              {ev.title}
                            </span>
                            <EventStateBadges event={ev} hasConflict={hasConflict} size="sm" />
                            {isHappeningNow && (
                              <span
                                className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-[hsl(var(--status-error))]"
                                aria-label="Em andamento"
                              >
                                <span className="relative flex h-1.5 w-1.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[hsl(var(--status-error))] opacity-75" />
                                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[hsl(var(--status-error))]" />
                                </span>
                                Ao vivo
                              </span>
                            )}
                          </div>
                          {(() => {
                            const enr = ev.enrichment;
                            const segs = [enr?.projectName, enr?.ownerName, enr?.statusLabel].filter(Boolean) as string[];
                            if (segs.length === 0) return null;
                            return (
                              <div className="flex items-center gap-1.5 mt-1 text-[12px] text-muted-foreground min-w-0">
                                {segs.map((s, i) => (
                                  <span key={i} className="truncate">
                                    {i > 0 && <span className="mx-1 text-muted-foreground/40">·</span>}
                                    <span className={cn(i === 0 && 'font-semibold text-foreground')}>{s}</span>
                                  </span>
                                ))}
                              </div>
                            );
                          })()}
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground/80 min-w-0">
                            {typeToken.label !== cat.label && (
                              <>
                                <span className="font-medium text-muted-foreground">{typeToken.label}</span>
                                {(ev.location || ev.attendees?.length || originLabel) && (
                                  <span className="text-muted-foreground/30">·</span>
                                )}
                              </>
                            )}
                            {ev.location && (
                              <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                                <MapPin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/50" />
                                {ev.location}
                              </span>
                            )}
                            {ev.attendees && ev.attendees.length > 0 && (
                              <>
                                {ev.location && <span className="text-muted-foreground/30">·</span>}
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Users className="h-2.5 w-2.5 text-muted-foreground/50" />
                                  {ev.attendees.length}
                                </span>
                              </>
                            )}
                            {originLabel && (
                              <>
                                {(ev.location || ev.attendees?.length) && <span className="text-muted-foreground/30">·</span>}
                                <span className="truncate max-w-[240px] text-muted-foreground">
                                  {originLabel}
                                </span>
                              </>
                            )}
                            {ev.source === 'external' && ev.externalSource === 'google' && (
                              <>
                                <span className="text-muted-foreground/30">·</span>
                                <span className="text-muted-foreground">Google</span>
                              </>
                            )}
                            {hasConflict && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-px rounded-[3px] bg-[hsl(var(--status-warning)/0.15)] text-[10px] font-semibold text-[hsl(var(--status-warning))]">
                                Conflito
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Badge col: categoria + (status crítico) */}
                        <div className="shrink-0 flex flex-col items-end gap-1">
                          <span className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-full border',
                            'text-[10px] uppercase tracking-[0.08em] font-semibold',
                            cat.badgeClass,
                          )}>
                            {cat.label}
                          </span>
                          {(() => {
                            const sl = ev.enrichment?.statusLabel;
                            if (!sl) return null;
                            const isAttn = sl === 'Atrasado' || sl === 'Em andamento' || sl === 'Hoje';
                            if (!isAttn) return null;
                            const tone = sl === 'Atrasado'
                              ? 'bg-[hsl(var(--status-error)/0.12)] text-[hsl(var(--status-error))] border-[hsl(var(--status-error)/0.30)]'
                              : sl === 'Em andamento'
                              ? 'bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))] border-[hsl(var(--primary)/0.30)]'
                              : 'bg-muted text-foreground border-border';
                            return (
                              <span className={cn(
                                'inline-flex items-center px-2 py-0.5 rounded-full border',
                                'text-[10px] uppercase tracking-[0.08em] font-semibold',
                                tone,
                              )}>
                                {sl}
                              </span>
                            );
                          })()}
                        </div>
                      </button>
                      </div>
                    );
                  })}
                </div>

                {/* Col 3 — summary */}
                <div className="flex flex-col items-end gap-1.5 pt-1">
                  <span className="text-[11px] tabular-nums font-semibold text-muted-foreground">
                    {group.events.length} {group.events.length === 1 ? 'evento' : 'eventos'}
                  </span>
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
                </div>
              </section>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
