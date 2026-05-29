import { forwardRef, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  CalendarEvent,
  EVENT_TYPE_TOKENS,
  getCategoryFor,
} from './types';
import { EventStateBadges } from './EventStateBadges';
import { format, isPast, isWithinInterval } from 'date-fns';

interface EventBlockProps {
  event: CalendarEvent;
  isSelected?: boolean;
  compact?: boolean;
  draggable?: boolean;
  hasConflict?: boolean;
  onClick?: (anchor: HTMLElement, event: CalendarEvent) => void;
}

export const EventBlock = forwardRef<HTMLButtonElement, EventBlockProps>(
  function EventBlock({ event, isSelected, compact, draggable = false, hasConflict, onClick }, forwardedRef) {
    const internalRef = useRef<HTMLButtonElement>(null);
    const buttonRef = (forwardedRef as React.RefObject<HTMLButtonElement>) || internalRef;

    const isOverdueDeadline =
      event.eventType === 'deadline' && isPast(event.endsAt);

    const baseToken = getCategoryFor(event);
    const token = isOverdueDeadline
      ? {
          ...baseToken,
          bgClass: 'bg-[hsl(var(--status-error)/0.18)]',
          borderLClass: 'border-l-[hsl(var(--status-error))]',
          textClass: 'text-[hsl(var(--status-error))]',
        }
      : baseToken;

    const Icon = token.icon;
    const typeLabel = EVENT_TYPE_TOKENS[event.eventType].label;
    const isProjected = event.source === 'projected';
    const isHappeningNow = !event.allDay && isWithinInterval(new Date(), {
      start: event.startsAt,
      end: event.endsAt,
    });
    const enr = event.enrichment;
    const isCritical = enr?.priority === 'critical';
    const isHighPriority = enr?.priority === 'high';

    // Linha operacional: projeto · responsável · status. Filtra vazios.
    const opSegments = !compact
      ? [enr?.projectName, enr?.ownerName, enr?.statusLabel].filter(Boolean) as string[]
      : [];

    const startStr = format(event.startsAt, 'HH:mm');
    const endStr = format(event.endsAt, 'HH:mm');

    const handleClick = () => {
      if (buttonRef.current) {
        onClick?.(buttonRef.current, event);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick();
      }
    };

    const handleDragStart = (e: React.DragEvent<HTMLButtonElement>) => {
      if (!draggable || event.source !== 'manual') return;
      e.dataTransfer.setData('application/calendar-event-id', event.id);
      e.dataTransfer.setData('application/calendar-event-start', event.startsAt.toISOString());
      e.dataTransfer.setData('application/calendar-event-end', event.endsAt.toISOString());
      e.dataTransfer.effectAllowed = 'move';
      requestAnimationFrame(() => {
        if (buttonRef.current) buttonRef.current.style.opacity = '0.4';
      });
    };

    const handleDragEnd = () => {
      if (buttonRef.current) buttonRef.current.style.opacity = '1';
    };

    const isDraggable = draggable && event.source === 'manual';

    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        draggable={isDraggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className={cn(
          'group relative w-full h-full text-left',
          'rounded-[6px] overflow-hidden',
          'transition-all duration-150',
          // Soft base + category tint
          'bg-foreground/[0.03]',
          token.bgClass,
          'border border-border/40',
          isCritical ? 'border-l-[5px]' : 'border-l-[4px]',
          token.borderLClass,
          // Hover: subtle brightness lift
          'hover:brightness-[0.96] dark:hover:brightness-110',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-card',
          isProjected && 'opacity-75 border-l-dashed',
          event.allDay && 'bg-[image:repeating-linear-gradient(135deg,transparent_0_6px,hsl(var(--foreground)/0.04)_6px_7px)]',
          isHappeningNow && 'ring-1 ring-primary/60 shadow-[0_0_0_1px_hsl(var(--primary)/0.2)]',
          hasConflict && !isSelected && 'ring-1 ring-[hsl(var(--status-warning)/0.6)]',
          isSelected && 'ring-2 ring-primary ring-offset-1 ring-offset-card brightness-95',
          isDraggable && 'cursor-grab active:cursor-grabbing',
        )}
        aria-label={`${token.label}: ${event.title}, ${startStr} até ${endStr}`}
      >
        {isHighPriority && !isCritical && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[hsl(var(--status-error))] shadow-[0_0_0_2px_hsl(var(--card))]"
          />
        )}
        <div className={cn('px-2', compact ? 'py-[3px]' : 'py-1.5')}>
          {/* Title row */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Icon
              className={cn(
                'shrink-0',
                compact ? 'h-3 w-3' : 'h-3.5 w-3.5',
                token.textClass,
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                'font-semibold truncate leading-tight tracking-tight',
                compact ? 'text-[11px]' : 'text-[12px]',
                token.textClass,
              )}
            >
              {event.title}
            </span>

            {/* State badges */}
            <div className="shrink-0 ml-auto flex items-center gap-1">
              {isHappeningNow && (
                <span
                  className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-[hsl(var(--status-error))]"
                  aria-label="Em andamento"
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[hsl(var(--status-error))] opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[hsl(var(--status-error))]" />
                  </span>
                  {!compact && 'Ao vivo'}
                </span>
              )}
              <EventStateBadges event={event} hasConflict={hasConflict} size="xs" />
            </div>
          </div>

          {/* All-day pill or time + location (non-compact) */}
          {!compact && event.allDay && (
            <div
              className={cn(
                'mt-0.5 text-[10px] uppercase tracking-wider font-semibold leading-tight',
                token.textClass,
                'opacity-70',
              )}
            >
              Dia inteiro
              {event.location && (
                <span className="opacity-80 normal-case tracking-normal font-medium"> · {event.location}</span>
              )}
            </div>
          )}
          {!compact && !event.allDay && (
            <div className={cn(
              'text-[10.5px] mt-0.5 leading-tight truncate tabular-nums font-medium',
              token.textClass, 'opacity-80',
            )}>
              {startStr} – {endStr}
              {event.location && (
                <span className="opacity-75"> · {event.location}</span>
              )}
            </div>
          )}
          {opSegments.length > 0 && (
            <div className="mt-0.5 text-[10.5px] leading-tight truncate text-muted-foreground/85">
              {opSegments.map((s, i) => (
                <span key={i}>
                  {i > 0 && <span className="text-muted-foreground/40"> · </span>}
                  <span className={cn(i === 0 && 'font-semibold text-foreground/80')}>{s}</span>
                </span>
              ))}
            </div>
          )}
          {!compact && typeLabel !== token.label && (
            <div className="mt-0.5 text-[9px] uppercase tracking-[0.12em] font-semibold text-muted-foreground/70 truncate">
              {typeLabel}
            </div>
          )}
        </div>
      </button>
    );
  }
);
