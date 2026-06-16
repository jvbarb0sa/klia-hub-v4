import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { X, ChevronRight, Clock } from 'lucide-react';
import {
  ManualEventType,
  EVENT_TYPE_TOKENS,
  CREATABLE_EVENT_TYPES,
  DEFAULT_EVENT_DURATION_MINUTES,
} from './types';
import { format, addMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface QuickCreatePopoverProps {
  open: boolean;
  anchor: HTMLElement | null;
  defaultStart: Date;
  defaultDuration?: number;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    eventType: ManualEventType;
    startsAt: Date;
    endsAt: Date;
  }) => void;
  onExpand: (payload: {
    title: string;
    eventType: ManualEventType;
    startsAt: Date;
    endsAt: Date;
  }) => void;
}

const POPOVER_WIDTH = 300;
const POPOVER_GAP = 8;
const POPOVER_ESTIMATED_HEIGHT = 320;

function usePopoverPosition(open: boolean, anchor: HTMLElement | null) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!open || !anchor) { setPosition(null); return; }
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.right + POPOVER_GAP;
    if (left + POPOVER_WIDTH > vw - 16) left = rect.left - POPOVER_WIDTH - POPOVER_GAP;
    if (left < 16) left = 16;
    let top = rect.top;
    if (top + POPOVER_ESTIMATED_HEIGHT > vh - 16) top = vh - POPOVER_ESTIMATED_HEIGHT - 16;
    if (top < 16) top = 16;
    setPosition({ top, left });
  }, [open, anchor]);

  return position;
}

function useClickOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const tid = setTimeout(() => document.addEventListener('mousedown', handleMouseDown), 0);
    return () => { clearTimeout(tid); document.removeEventListener('mousedown', handleMouseDown); };
  }, [open, onClose, ref]);
}

export function QuickCreatePopover({
  open, anchor, defaultStart, defaultDuration = DEFAULT_EVENT_DURATION_MINUTES,
  onClose, onSave, onExpand,
}: QuickCreatePopoverProps) {
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<ManualEventType>('meeting');
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const position = usePopoverPosition(open, anchor);

  useClickOutside(panelRef, open, onClose);

  useEffect(() => {
    if (open) {
      setTitle('');
      setEventType('meeting');
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [open]);

  const endsAt = addMinutes(defaultStart, defaultDuration);

  const buildPayload = () => ({ title: title.trim(), eventType, startsAt: defaultStart, endsAt });

  const handleSubmit = () => { if (!title.trim()) return; onSave(buildPayload()); onClose(); };
  const handleExpand = () => { onExpand(buildPayload()); onClose(); };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  if (!position) return null;

  const selectedToken = EVENT_TYPE_TOKENS[eventType];
  const SelectedIcon = selectedToken.icon;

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
          onKeyDown={handleKeyDown}
          role="dialog"
          aria-label="Criar novo evento"
        >
          {/* Header with accent stripe */}
          <div className="relative">
            <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${selectedToken.accentClass}`} />
            <div className="flex items-center justify-between pl-4 pr-2 py-2 bg-secondary/60">
              <div className="flex items-center gap-1.5">
                <SelectedIcon className={`h-3 w-3 ${selectedToken.textClass}`} />
                <span className="text-[10px] uppercase tracking-[0.08em] font-semibold text-muted-foreground">
                  Novo evento
                </span>
              </div>
              <button
                onClick={onClose}
                className="h-6 w-6 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Fechar"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="px-3 pt-3 pb-2 space-y-3">
            <Input
              ref={inputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Adicionar título"
              className="h-10 sm:h-8 text-[13px] border-transparent bg-secondary/50 focus-visible:bg-card placeholder:text-muted-foreground/50"
              aria-label="Título do evento"
            />

            {/* Time row */}
            <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-foreground text-[12px] font-medium capitalize">
                  {format(defaultStart, "EEE, d 'de' MMM", { locale: ptBR })}
                </span>
                <span className="text-[11px] tabular-nums font-mono-data">
                  {format(defaultStart, 'HH:mm')} – {format(endsAt, 'HH:mm')}
                </span>
              </div>
            </div>

            {/* Type selector */}
            <Select value={eventType} onValueChange={(v) => setEventType(v as ManualEventType)}>
              <SelectTrigger className="h-10 sm:h-8 text-[12px] border-transparent bg-secondary/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CREATABLE_EVENT_TYPES.map((key) => {
                  const token = EVENT_TYPE_TOKENS[key];
                  const Icon = token.icon;
                  return (
                    <SelectItem key={key} value={key}>
                      <span className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${token.accentClass}`} />
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                        {token.label}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-3 py-2 bg-secondary/40 border-t border-border/50">
            <Button
              variant="ghost"
              size="sm"
              className="h-10 sm:h-7 text-[11px] text-muted-foreground hover:text-foreground px-2"
              onClick={handleExpand}
            >
              Mais opções
              <ChevronRight className="h-3 w-3 ml-0.5" />
            </Button>
            <Button
              size="sm"
              className="h-10 sm:h-7 text-[11px] px-3"
              disabled={!title.trim()}
              onClick={handleSubmit}
            >
              Salvar
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
