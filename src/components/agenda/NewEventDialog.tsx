import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addMinutes, format } from 'date-fns';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AttendeeSelector } from '@/components/AttendeeSelector';
import { RecurrenceEditor } from './RecurrenceEditor';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  ManualEventType, EventVisibility,
  CREATABLE_EVENT_TYPES, EVENT_TYPE_TOKENS,
  DEFAULT_EVENT_DURATION_MINUTES,
  CalendarEvent,
} from './types';
import { cn } from '@/lib/utils';
import {
  MapPin, AlignLeft, Eye, Calendar as CalendarIcon,
  Repeat, ChevronDown,
} from 'lucide-react';

/* ─── Schema ───────────────────────────────────────────────── */

const eventSchema = z.object({
  title: z.string().trim().min(1, 'Título é obrigatório').max(120, 'Máx. 120 caracteres'),
  eventType: z.string().min(1),
  startDate: z.string().min(1, 'Obrigatório'),
  startTime: z.string().min(1, 'Obrigatório'),
  endDate: z.string().min(1, 'Obrigatório'),
  endTime: z.string().min(1, 'Obrigatório'),
  allDay: z.boolean(),
  location: z.string().max(200).optional(),
  description: z.string().max(2000).optional(),
  visibility: z.enum(['private', 'team']),
  attendeeIds: z.array(z.string()),
  recurrenceRule: z.string().optional(),
});

type EventFormValues = z.infer<typeof eventSchema>;

/* ─── Payload (output) ─────────────────────────────────────── */

export interface NewEventPayload {
  title: string;
  eventType: ManualEventType;
  startsAt: Date;
  endsAt: Date;
  allDay: boolean;
  location?: string;
  description?: string;
  visibility: EventVisibility;
  attendeeIds: string[];
  recurrenceRule?: string;
}

/* ─── Props ────────────────────────────────────────────────── */

interface NewEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultStart?: Date;
  editEvent?: CalendarEvent | null;
  onSave: (payload: NewEventPayload) => void;
  isSaving?: boolean;
}

/* ─── Helpers ──────────────────────────────────────────────── */

function toDateStr(d: Date) { return format(d, 'yyyy-MM-dd'); }
function toTimeStr(d: Date) { return format(d, 'HH:mm'); }

function combineDatetime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

/* ─── Component ────────────────────────────────────────────── */

export function NewEventDialog({
  open, onOpenChange, defaultStart, editEvent, onSave, isSaving,
}: NewEventDialogProps) {

  const isEditing = !!editEvent;

  const defaults = useMemo<EventFormValues>(() => {
    if (editEvent) {
      return {
        title: editEvent.title,
        eventType: editEvent.eventType,
        startDate: toDateStr(editEvent.startsAt),
        startTime: toTimeStr(editEvent.startsAt),
        endDate: toDateStr(editEvent.endsAt),
        endTime: toTimeStr(editEvent.endsAt),
        allDay: editEvent.allDay,
        location: editEvent.location || '',
        description: editEvent.description || '',
        visibility: editEvent.visibility,
        attendeeIds: editEvent.attendees?.map((a) => a.userId) || [],
        recurrenceRule: editEvent.recurrenceRule || '',
      };
    }
    const start = defaultStart || new Date();
    const end = addMinutes(start, DEFAULT_EVENT_DURATION_MINUTES);
    return {
      title: '',
      eventType: 'meeting',
      startDate: toDateStr(start),
      startTime: toTimeStr(start),
      endDate: toDateStr(end),
      endTime: toTimeStr(end),
      allDay: false,
      location: '',
      description: '',
      visibility: 'private',
      attendeeIds: [],
      recurrenceRule: '',
    };
  }, [editEvent, defaultStart]);

  const {
    register, handleSubmit, control, watch, setValue, reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults, reset]);

  const allDay = watch('allDay');
  const eventType = watch('eventType');

  const onSubmit = (vals: EventFormValues) => {
    const startsAt = vals.allDay
      ? new Date(`${vals.startDate}T00:00:00`)
      : combineDatetime(vals.startDate, vals.startTime);
    const endsAt = vals.allDay
      ? new Date(`${vals.endDate}T23:59:59`)
      : combineDatetime(vals.endDate, vals.endTime);

    onSave({
      title: vals.title,
      eventType: vals.eventType as ManualEventType,
      startsAt,
      endsAt,
      allDay: vals.allDay,
      location: vals.location || undefined,
      description: vals.description || undefined,
      visibility: vals.visibility as EventVisibility,
      attendeeIds: vals.attendeeIds,
      recurrenceRule: vals.recurrenceRule || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/40">
          <DialogTitle className="text-[16px] font-semibold">
            {isEditing ? 'Editar evento' : 'Novo evento'}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <form id="new-event-form" onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-5">

            {/* ── Title ───────────────────────────────── */}
            <div className="space-y-1.5">
              <Label htmlFor="ev-title" className="text-[12px] font-medium">Título *</Label>
              <Input
                id="ev-title"
                placeholder="Ex.: Reunião de alinhamento"
                {...register('title')}
                className="h-9 text-[13px]"
                autoFocus
              />
              {errors.title && (
                <p className="text-[11px] text-destructive">{errors.title.message}</p>
              )}
            </div>

            {/* ── Date / Time ─────────────────────────── */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
                  Data e horário
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">Dia inteiro</span>
                  <Controller
                    control={control}
                    name="allDay"
                    render={({ field }) => (
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">Início</Label>
                  <div className={cn('flex gap-2', allDay && 'flex-col')}>
                    <Input type="date" {...register('startDate')} className="h-10 sm:h-8 text-[12px] flex-1" />
                    {!allDay && (
                      <Input type="time" {...register('startTime')} className="h-10 sm:h-8 text-[12px] w-[100px]" />
                    )}
                  </div>
                  {errors.startDate && <p className="text-[11px] text-destructive">{errors.startDate.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">Fim</Label>
                  <div className={cn('flex gap-2', allDay && 'flex-col')}>
                    <Input type="date" {...register('endDate')} className="h-10 sm:h-8 text-[12px] flex-1" />
                    {!allDay && (
                      <Input type="time" {...register('endTime')} className="h-10 sm:h-8 text-[12px] w-[100px]" />
                    )}
                  </div>
                  {errors.endDate && <p className="text-[11px] text-destructive">{errors.endDate.message}</p>}
                </div>
              </div>
            </div>

            {/* ── Event type (grouped compact chips) ─────── */}
            <div className="space-y-2">
              <Label className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
                Tipo
              </Label>
              <Controller
                control={control}
                name="eventType"
                render={({ field }) => (
                  <div className="space-y-1.5">
                    {/* Mais usados */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground/60 shrink-0 w-[60px]">Mais usados</span>
                      <div className="flex flex-wrap gap-1">
                        {(['meeting', 'site_visit', 'internal_task'] as ManualEventType[]).map((type) => {
                          const token = EVENT_TYPE_TOKENS[type];
                          const Icon = token.icon;
                          const active = field.value === type;
                          return (
                            <TypeChip
                              key={type}
                              type={type}
                              token={token}
                              Icon={Icon}
                              active={active}
                              onClick={() => field.onChange(type)}
                            />
                          );
                        })}
                      </div>
                    </div>
                    {/* Outros */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground/60 shrink-0 w-[60px]">Outros</span>
                      <div className="flex flex-wrap gap-1">
                        {(['focus_block', 'training', 'time_off', 'other'] as ManualEventType[]).map((type) => {
                          const token = EVENT_TYPE_TOKENS[type];
                          const Icon = token.icon;
                          const active = field.value === type;
                          return (
                            <TypeChip
                              key={type}
                              type={type}
                              token={token}
                              Icon={Icon}
                              active={active}
                              onClick={() => field.onChange(type)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              />
            </div>

            {/* ── Participantes (inline) ────────────── */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
                Participantes
              </Label>
              <Controller
                control={control}
                name="attendeeIds"
                render={({ field }) => (
                  <AttendeeSelector
                    selected={field.value}
                    onChange={field.onChange}
                    className="border border-border/40 rounded-[6px] p-2"
                  />
                )}
              />
            </div>

            <Separator />

            {/* ── Collapsible: Detalhes (Local + Descrição) ───── */}
            <CollapsibleSection icon={AlignLeft} label="Detalhes" hint="Local e descrição">
              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ev-location" className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3 w-3" /> Local
                  </Label>
                  <Input
                    id="ev-location"
                    placeholder="Endereço, sala ou link de videoconferência"
                    {...register('location')}
                    className="h-9 text-[13px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ev-desc" className="text-[11px] text-muted-foreground">Descrição</Label>
                  <Textarea
                    id="ev-desc"
                    placeholder="Pauta, observações, links úteis…"
                    {...register('description')}
                    rows={3}
                    className="text-[13px] resize-none"
                  />
                </div>
              </div>
            </CollapsibleSection>

            {/* ── Collapsible: Mais opções (Visibilidade + Recorrência) ─ */}
            <CollapsibleSection icon={Eye} label="Mais opções" hint="Visibilidade e recorrência">
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Eye className="h-3 w-3" /> Visibilidade
                  </Label>
                  <Controller
                    control={control}
                    name="visibility"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="h-10 sm:h-8 text-[12px] w-[180px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="private" className="text-[12px]">Privado (só eu)</SelectItem>
                          <SelectItem value="team" className="text-[12px]">Equipe</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Repeat className="h-3 w-3" /> Recorrência
                  </Label>
                  <Controller
                    control={control}
                    name="recurrenceRule"
                    render={({ field }) => (
                      <RecurrenceEditor
                        value={field.value || undefined}
                        onChange={(v) => field.onChange(v || '')}
                      />
                    )}
                  />
                </div>
              </div>
            </CollapsibleSection>
          </form>
        </ScrollArea>

        <DialogFooter className="px-6 py-4 border-t border-border/40">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="new-event-form" size="sm" disabled={isSaving} className="gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5" />
            {isEditing ? 'Salvar alterações' : 'Criar evento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TypeChip({
  type,
  token,
  Icon,
  active,
  onClick,
}: {
  type: ManualEventType;
  token: { label: string; accentClass: string };
  Icon: typeof MapPin;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      key={type}
      type="button"
      onClick={onClick}
      title={token.label}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 h-7 px-2 rounded-[6px] border transition-colors text-[11.5px]',
        active
          ? 'bg-foreground/[0.04] border-foreground text-foreground font-medium'
          : 'bg-transparent border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', token.accentClass)} aria-hidden="true" />
      <Icon className="h-3 w-3" />
      <span>{token.label}</span>
    </button>
  );
}

function CollapsibleSection({
  icon: Icon,
  label,
  hint,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Collapsible>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="group w-full flex items-center gap-2 text-left hover:bg-muted/40 rounded-[6px] px-1 py-1 -mx-1 transition-colors"
        >
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[12px] font-medium text-foreground">{label}</span>
          {hint && (
            <span className="text-[11px] text-muted-foreground/60 truncate">· {hint}</span>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-auto transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
