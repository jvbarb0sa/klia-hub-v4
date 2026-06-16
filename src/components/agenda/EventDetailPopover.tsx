import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  X, MapPin, Clock, Users as UsersIcon, Pencil, Copy,
  Link as LinkIcon, Trash2, ExternalLink, Repeat,
} from 'lucide-react';
import {
  CalendarEvent, EVENT_TYPE_TOKENS, isEditableEvent, isRecurringEvent,
} from './types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface EventDetailPopoverProps {
  open: boolean;
  event: CalendarEvent | null;
  anchor: HTMLElement | null;
  onClose: () => void;
  onEdit: (event: CalendarEvent) => void;
  onDuplicate: (event: CalendarEvent) => void;
  onCopyLink: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
  onNavigateToSource: (event: CalendarEvent) => void;
}

const POPOVER_WIDTH = 340;
const POPOVER_GAP = 8;
const POPOVER_ESTIMATED_HEIGHT = 380;

export function EventDetailPopover({
  open, event, anchor, onClose, onEdit, onDuplicate, onCopyLink, onDelete, onNavigateToSource,
}: EventDetailPopoverProps) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) { setPosition(null); return; }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!anchor) {
      // Fallback: center on screen (used for deep-link opens without anchor)
      const left = Math.max(16, Math.round((vw - POPOVER_WIDTH) / 2));
      const top = Math.max(16, Math.round((vh - POPOVER_ESTIMATED_HEIGHT) / 2));
      setPosition({ top, left });
      return;
    }
    const rect = anchor.getBoundingClientRect();
    let left = rect.right + POPOVER_GAP;
    if (left + POPOVER_WIDTH > vw - 16) left = rect.left - POPOVER_WIDTH - POPOVER_GAP;
    if (left < 16) left = 16;
    let top = rect.top;
    if (top + POPOVER_ESTIMATED_HEIGHT > vh - 16) top = vh - POPOVER_ESTIMATED_HEIGHT - 16;
    if (top < 16) top = 16;
    setPosition({ top, left });
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const tid = setTimeout(() => {
      document.addEventListener('mousedown', handleMouseDown);
      document.addEventListener('keydown', handleKeyDown);
    }, 0);
    return () => {
      clearTimeout(tid);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!event || !position) return null;

  const token = EVENT_TYPE_TOKENS[event.eventType];
  const Icon = token.icon;
  const editable = isEditableEvent(event);
  const recurring = isRecurringEvent(event);

  const sameDay = event.startsAt.toDateString() === event.endsAt.toDateString();
  const formattedDate = format(event.startsAt, "EEE, d 'de' MMM", { locale: ptBR });
  const formattedTime = sameDay
    ? `${format(event.startsAt, 'HH:mm')} – ${format(event.endsAt, 'HH:mm')}`
    : `${format(event.startsAt, 'd MMM HH:mm', { locale: ptBR })} – ${format(event.endsAt, 'd MMM HH:mm', { locale: ptBR })}`;

  const translateEntityType = (type: string) => {
    const map: Record<string, string> = { project: 'Projetos', stage: 'Etapas', installment: 'Parcelas', call: 'Chamadas', approval: 'Aprovações' };
    return map[type] || type;
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          initial={{ opacity: 0, scale: 0.97, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.08 } }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          className="fixed z-dropdown bg-card border border-border rounded-[6px] overflow-hidden"
          style={{ top: position.top, left: position.left, width: POPOVER_WIDTH }}
          role="dialog"
          aria-labelledby="event-detail-title"
        >
          {/* Header — colored accent stripe + type badge */}
          <div className="relative">
            <div className={cn('absolute left-0 top-0 bottom-0 w-[3px]', token.accentClass)} aria-hidden="true" />
            <div className="flex items-start justify-between gap-2 pl-4 pr-2 pt-3 pb-2 bg-secondary/60">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className={cn('h-2 w-2 rounded-full shrink-0', token.accentClass)} />
                  <span className={cn('text-[10px] uppercase tracking-[0.08em] font-semibold', token.textClass)}>
                    {token.label}
                  </span>
                  {recurring && <Repeat className="h-3 w-3 text-muted-foreground/60 shrink-0" />}
                </div>
                <h3
                  id="event-detail-title"
                  className="text-[14px] font-semibold text-foreground leading-snug pr-2"
                >
                  {event.title}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="h-6 w-6 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 mt-0.5"
                aria-label="Fechar"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Meta rows */}
          <div className="px-4 py-3 space-y-2">
            <MetaRow icon={Clock}>
              <div className="flex flex-col">
                <span className="text-foreground text-[12px] font-medium capitalize">{formattedDate}</span>
                <span className="text-[11px] tabular-nums font-mono-data text-muted-foreground">{formattedTime}</span>
              </div>
            </MetaRow>

            {event.location && (
              <MetaRow icon={MapPin}>
                <span className="text-foreground text-[12px]">{event.location}</span>
              </MetaRow>
            )}

            {event.attendees && event.attendees.length > 0 && (
              <MetaRow icon={UsersIcon}>
                <div className="flex items-center gap-1">
                  {event.attendees.slice(0, 4).map((a, i) => (
                    <div
                      key={a.userId}
                      className="h-5 w-5 rounded-full bg-secondary border border-card text-[9px] font-semibold flex items-center justify-center text-muted-foreground"
                      style={{ marginLeft: i > 0 ? -4 : 0 }}
                      title={a.name}
                    >
                      {a.name.charAt(0).toUpperCase()}
                    </div>
                  ))}
                  <span className="text-[11px] text-muted-foreground ml-1">
                    {event.attendees.length} {event.attendees.length === 1 ? 'participante' : 'participantes'}
                  </span>
                </div>
              </MetaRow>
            )}

            {event.description && (
              <p className="text-[12px] text-muted-foreground whitespace-pre-wrap leading-relaxed pt-1 pl-6">
                {event.description}
              </p>
            )}

            {!editable && event.relatedEntity && (
              <div className="mt-1 rounded-[6px] bg-secondary/80 border border-border/50 px-2.5 py-2 text-[11px] text-muted-foreground flex items-start gap-2">
                <LinkIcon className="h-3 w-3 mt-0.5 shrink-0" />
                <span>
                  Este evento vive no módulo de{' '}
                  <span className="font-semibold text-foreground">{translateEntityType(event.relatedEntity.type)}</span>.
                  Alterações devem ser feitas lá.
                </span>
              </div>
            )}
          </div>

          {/* Actions footer */}
          <div className="flex items-center justify-between gap-1 px-3 py-2 bg-secondary/40 border-t border-border/50">
            {editable ? (
              <>
                <div className="flex items-center gap-0.5">
                  <IconAction icon={Pencil} label="Editar" onClick={() => { onEdit(event); onClose(); }} />
                  <IconAction icon={Copy} label="Duplicar" onClick={() => { onDuplicate(event); onClose(); }} />
                  <IconAction icon={LinkIcon} label="Copiar link" onClick={() => onCopyLink(event)} />
                </div>
                <IconAction icon={Trash2} label="Excluir" destructive onClick={() => { onDelete(event); onClose(); }} />
              </>
            ) : (
              <>
                <div />
                <Button size="sm" variant="default" className="h-10 sm:h-7 text-[11px]" onClick={() => { onNavigateToSource(event); onClose(); }}>
                  <ExternalLink className="h-3 w-3 mr-1.5" />
                  Ir para origem
                </Button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ── Shared sub-components ── */

function MetaRow({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 text-[12px]">
      <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/70" />
      {children}
    </div>
  );
}

function IconAction({ icon: Icon, label, onClick, destructive }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'h-10 w-10 sm:h-7 sm:w-7 flex items-center justify-center rounded-[6px] transition-colors',
        'text-muted-foreground hover:text-foreground hover:bg-muted',
        destructive && 'hover:text-[hsl(var(--status-error))] hover:bg-[hsl(var(--status-error)/0.08)]'
      )}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
