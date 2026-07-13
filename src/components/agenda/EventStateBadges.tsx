import { Lock, Repeat, Link2, Cloud, AlertOctagon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CalendarEvent, isRecurringEvent } from './types';

interface EventStateBadgesProps {
  event: CalendarEvent;
  hasConflict?: boolean;
  size?: 'xs' | 'sm';
  className?: string;
}

/**
 * Cluster of state icons for an event. Consistent across week / month / list.
 * Order: conflict → recorrente → privado → projetado → externo.
 */
export function EventStateBadges({
  event,
  hasConflict,
  size = 'sm',
  className,
}: EventStateBadgesProps) {
  const recurring = isRecurringEvent(event);
  const isPrivate = event.visibility === 'private';
  const isProjected = event.source === 'projected';
  const isExternal = event.source === 'external';

  if (!hasConflict && !recurring && !isPrivate && !isProjected && !isExternal) {
    return null;
  }

  const iconClass = cn(
    'shrink-0',
    size === 'xs' ? 'h-2.5 w-2.5' : 'h-3 w-3',
    'text-muted-foreground',
  );

  const externalLabel =
    event.externalSource === 'google' ? 'Sincronizado do Google' : 'Sincronizado';

  return (
    <div className={cn('inline-flex items-center gap-0.5', className)}>
      {hasConflict && (
        <AlertOctagon
          className={cn(iconClass, 'text-[hsl(var(--status-warning))]')}
          aria-label="Conflito de horário"
        />
      )}
      {recurring && <Repeat className={iconClass} aria-label="Recorrente" />}
      {isPrivate && <Lock className={iconClass} aria-label="Privado" />}
      {isProjected && (
        <Link2 className={iconClass} aria-label="De outro módulo" />
      )}
      {isExternal && <Cloud className={iconClass} aria-label={externalLabel} />}
    </div>
  );
}