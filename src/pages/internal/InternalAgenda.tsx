import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Plus, SlidersHorizontal,
  Calendar as CalendarIcon, CalendarDays, List,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
  addWeeks, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  format, isSameMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

import { WeekView } from '@/components/agenda/WeekView';
import { MonthView } from '@/components/agenda/MonthView';
import { AgendaListView } from '@/components/agenda/AgendaListView';
import { QuickCreatePopover } from '@/components/agenda/QuickCreatePopover';
import { EventDetailPopover } from '@/components/agenda/EventDetailPopover';
import { NewEventDialog, NewEventPayload } from '@/components/agenda/NewEventDialog';
import { AgendaDiagnosticsPanel } from '@/components/agenda/AgendaDiagnosticsPanel';
import {
  CalendarEvent, CalendarViewMode, EventType, ManualEventType,
  EVENT_TYPE_TOKENS,
} from '@/components/agenda/types';

interface QuickCreateState {
  open: boolean;
  anchor: HTMLElement | null;
  defaultStart: Date;
}

interface EventDetailState {
  open: boolean;
  anchor: HTMLElement | null;
  event: CalendarEvent | null;
}

function hydrateCalendarEvent(row: any): CalendarEvent {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description || undefined,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    allDay: row.all_day,
    eventType: row.event_type as EventType,
    source: (row.source || 'manual') as CalendarEvent['source'],
    location: row.location || undefined,
    visibility: (row.visibility || 'private') as CalendarEvent['visibility'],
    recurrenceRule: row.recurrence_rule || undefined,
    recurrenceParentId: row.recurrence_parent_id || undefined,
    isException: row.is_exception,
    exceptionDate: row.exception_date ? new Date(row.exception_date) : undefined,
    externalSource: row.external_source || undefined,
    externalId: row.external_id || undefined,
    relatedEntity: row.related_entity_type
      ? { type: row.related_entity_type, id: row.related_entity_id }
      : undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export default function InternalAgenda() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [anchorDate, setAnchorDate] = useState<Date>(new Date());
  const [diagMode, setDiagMode] = useState<boolean>(
    () => searchParams.get('diag') === '1',
  );
  const [viewMode, setViewMode] = useState<CalendarViewMode>(
    isMobile ? 'agenda' : 'week'
  );

  const [hiddenTypes, setHiddenTypes] = useState<Set<EventType>>(new Set());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>();
  const [quickCreate, setQuickCreate] = useState<QuickCreateState>({
    open: false, anchor: null, defaultStart: new Date(),
  });
  const [eventDetail, setEventDetail] = useState<EventDetailState>({
    open: false, anchor: null, event: null,
  });
  const [newEventDialog, setNewEventDialog] = useState<{
    open: boolean;
    defaultStart?: Date;
    editEvent?: CalendarEvent | null;
  }>({ open: false });

  const { rangeStart, rangeEnd } = useMemo(() => {
    if (viewMode === 'week') {
      return {
        rangeStart: startOfWeek(anchorDate, { weekStartsOn: 1 }),
        rangeEnd: endOfWeek(anchorDate, { weekStartsOn: 1 }),
      };
    }
    if (viewMode === 'month') {
      return {
        rangeStart: startOfWeek(startOfMonth(anchorDate), { weekStartsOn: 1 }),
        rangeEnd: endOfWeek(endOfMonth(anchorDate), { weekStartsOn: 1 }),
      };
    }
    return { rangeStart: anchorDate, rangeEnd: addWeeks(anchorDate, 4) };
  }, [anchorDate, viewMode]);

  const { data: rawEvents = [], isLoading } = useQuery({
    queryKey: ['calendar', user?.id, rangeStart.toISOString(), rangeEnd.toISOString()],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase.rpc('get_user_calendar', {
        _user_id: user.id,
        _range_start: rangeStart.toISOString(),
        _range_end: rangeEnd.toISOString(),
      });
      if (error) throw error;
      return (data || []).map(hydrateCalendarEvent);
    },
    enabled: !!user?.id,
  });

  const visibleEvents = useMemo(() => {
    return rawEvents.filter((ev) => !hiddenTypes.has(ev.eventType));
  }, [rawEvents, hiddenTypes]);

  const countsByType = useMemo(() => {
    const map = new Map<EventType, number>();
    rawEvents.forEach((ev) => {
      map.set(ev.eventType, (map.get(ev.eventType) || 0) + 1);
    });
    return map;
  }, [rawEvents]);

  // Deep-link: ?event=ID opens the event popover (centered, no anchor)
  useEffect(() => {
    const eventId = searchParams.get('event');
    if (!eventId || rawEvents.length === 0) return;
    const match = rawEvents.find((e) => e.id === eventId);
    if (match) {
      setSelectedEventId(match.id);
      setEventDetail({ open: true, anchor: null, event: match });
      // clear param so closing/reopening doesn't loop
      const next = new URLSearchParams(searchParams);
      next.delete('event');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, rawEvents, setSearchParams]);

  const copyEventLink = useCallback(async (ev: CalendarEvent) => {
    const url = `${window.location.origin}/internal/agenda?event=${ev.id}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      // Fallback for iframes / insecure contexts where Clipboard API is blocked
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      toast({ title: 'Link copiado', description: 'Cole para abrir direto neste evento.' });
    } else {
      toast({
        title: 'Não foi possível copiar',
        description: url,
        variant: 'destructive',
      });
    }
  }, [toast]);

  const createEventMutation = useMutation({
    mutationFn: async (payload: NewEventPayload) => {
      const { data: inserted, error } = await supabase
        .from('calendar_events')
        .insert({
          user_id: user!.id,
          title: payload.title,
          event_type: payload.eventType,
          starts_at: payload.startsAt.toISOString(),
          ends_at: payload.endsAt.toISOString(),
          all_day: payload.allDay,
          location: payload.location || null,
          description: payload.description || null,
          visibility: payload.visibility,
          recurrence_rule: payload.recurrenceRule || null,
        })
        .select('id')
        .single();
      if (error) throw error;

      if (payload.attendeeIds.length > 0 && inserted) {
        const { error: attError } = await supabase
          .from('calendar_event_attendees')
          .insert(
            payload.attendeeIds.map((uid) => ({
              event_id: inserted.id,
              user_id: uid,
              status: 'pending',
            }))
          );
        if (attError) console.error('Attendee insert error:', attError);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', user?.id] });
      toast({ title: 'Evento criado', description: 'Seu evento foi adicionado à agenda.' });
      setNewEventDialog({ open: false });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível criar o evento.', variant: 'destructive' });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async (payload: NewEventPayload & { id: string }) => {
      const { error } = await supabase
        .from('calendar_events')
        .update({
          title: payload.title,
          event_type: payload.eventType,
          starts_at: payload.startsAt.toISOString(),
          ends_at: payload.endsAt.toISOString(),
          all_day: payload.allDay,
          location: payload.location || null,
          description: payload.description || null,
          visibility: payload.visibility,
          recurrence_rule: payload.recurrenceRule || null,
        })
        .eq('id', payload.id);
      if (error) throw error;

      await supabase.from('calendar_event_attendees').delete().eq('event_id', payload.id);
      if (payload.attendeeIds.length > 0) {
        await supabase.from('calendar_event_attendees').insert(
          payload.attendeeIds.map((uid) => ({
            event_id: payload.id,
            user_id: uid,
            status: 'pending',
          }))
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', user?.id] });
      toast({ title: 'Evento atualizado' });
      setNewEventDialog({ open: false });
      setEventDetail({ open: false, anchor: null, event: null });
      setSelectedEventId(undefined);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar o evento.', variant: 'destructive' });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase
        .from('calendar_events')
        .delete()
        .eq('id', eventId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', user?.id] });
      toast({ title: 'Evento excluído' });
    },
  });

  const moveEventMutation = useMutation({
    mutationFn: async ({ eventId, newStart, newEnd }: { eventId: string; newStart: Date; newEnd: Date }) => {
      const { error } = await supabase
        .from('calendar_events')
        .update({
          starts_at: newStart.toISOString(),
          ends_at: newEnd.toISOString(),
        })
        .eq('id', eventId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', user?.id] });
      toast({ title: 'Evento movido', description: 'Horário atualizado com sucesso.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível mover o evento.', variant: 'destructive' });
    },
  });

  const handleEventMove = useCallback((eventId: string, newStart: Date, newEnd: Date) => {
    moveEventMutation.mutate({ eventId, newStart, newEnd });
  }, [moveEventMutation]);

  const goToToday = useCallback(() => setAnchorDate(new Date()), []);
  const goPrevious = useCallback(() => {
    setAnchorDate((d) => viewMode === 'week' ? addWeeks(d, -1) : addMonths(d, -1));
  }, [viewMode]);
  const goNext = useCallback(() => {
    setAnchorDate((d) => viewMode === 'week' ? addWeeks(d, 1) : addMonths(d, 1));
  }, [viewMode]);

  const handleEmptySlotClick = useCallback((date: Date, anchor: HTMLElement) => {
    setEventDetail({ open: false, anchor: null, event: null });
    setQuickCreate({ open: true, anchor, defaultStart: date });
  }, []);

  const handleEventClick = useCallback((event: CalendarEvent, anchor: HTMLElement) => {
    setQuickCreate({ open: false, anchor: null, defaultStart: new Date() });
    setSelectedEventId(event.id);
    setEventDetail({ open: true, anchor, event });
  }, []);

  const handleQuickCreateSave = useCallback((payload: {
    title: string; eventType: ManualEventType; startsAt: Date; endsAt: Date;
  }) => {
    createEventMutation.mutate({
      ...payload,
      allDay: false,
      visibility: 'private',
      attendeeIds: [],
    });
  }, [createEventMutation]);

  const periodLabel = useMemo(() => {
    if (viewMode === 'week') {
      const ws = startOfWeek(anchorDate, { weekStartsOn: 1 });
      const we = endOfWeek(anchorDate, { weekStartsOn: 1 });
      if (isSameMonth(ws, we)) {
        return `${format(ws, 'd')} – ${format(we, "d 'de' MMMM", { locale: ptBR })}`;
      }
      return `${format(ws, 'd MMM', { locale: ptBR })} – ${format(we, "d MMM", { locale: ptBR })}`;
    }
    if (viewMode === 'month') {
      return format(anchorDate, "MMMM 'de' yyyy", { locale: ptBR });
    }
    return format(anchorDate, "d 'de' MMMM", { locale: ptBR });
  }, [anchorDate, viewMode]);

  const creatableTypes: EventType[] = [
    'meeting', 'site_visit', 'internal_task', 'focus_block', 'training', 'time_off',
  ];
  const projectedTypes: EventType[] = ['deadline', 'call', 'approval'];

  const activeFilterCount = hiddenTypes.size;

  if (diagMode) {
    return (
      <AgendaDiagnosticsPanel
        onContinue={() => {
          const next = new URLSearchParams(searchParams);
          next.delete('diag');
          setSearchParams(next, { replace: true });
          setDiagMode(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ═══ HEADER ═══ */}
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="px-5 md:px-8 pt-4 pb-3 border-b border-border bg-background"
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* LEFT: Temporal context + navigation */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="inline-flex items-center bg-muted rounded-[6px] border border-border p-0.5">
              <button
                onClick={goPrevious}
                className="h-7 w-7 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 min-w-[120px] md:min-w-[170px] text-center text-[15px] font-semibold text-foreground capitalize tracking-tight">
                {periodLabel}
              </span>
              <button
                onClick={goNext}
                className="h-7 w-7 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Próximo"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={goToToday}
              className="h-7 px-2 text-[12px] text-muted-foreground hover:text-foreground"
            >
              Hoje
            </Button>
          </div>

          {/* RIGHT: View modes + primary action */}
          <div className="flex items-center gap-2">
            <ViewSwitcher value={viewMode} onChange={setViewMode} />
            <Button
              size="sm"
              onClick={() => setNewEventDialog({ open: true, defaultStart: new Date() })}
              className="h-8 gap-1.5 bg-foreground text-background hover:bg-foreground/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo evento
            </Button>
          </div>
        </div>
      </motion.header>

      {/* ═══ BODY: SIDEBAR + VIEW ═══ */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        {!isMobile && (
          sidebarCollapsed ? (
            <aside className="w-[44px] shrink-0 bg-background border-r border-border flex flex-col items-center py-3 gap-2">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="relative h-7 w-7 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Expandir filtros"
                title="Expandir filtros"
              >
                <PanelLeftOpen className="h-3.5 w-3.5" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-3.5 min-w-[14px] px-1 rounded-full bg-foreground text-background text-[9px] font-semibold flex items-center justify-center tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </aside>
          ) : (
            <aside className="w-[180px] shrink-0 overflow-y-auto bg-background border-r border-border">
              <div className="p-3 space-y-4">
                <div className="flex items-center gap-1.5 h-7">
                  <SlidersHorizontal className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
                    Filtros
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setHiddenTypes(new Set())}
                      className="ml-1 text-[10px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
                    >
                      Limpar ({activeFilterCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed(true)}
                    className="ml-auto h-6 w-6 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    aria-label="Recolher filtros"
                    title="Recolher"
                  >
                    <PanelLeftClose className="h-3 w-3" />
                  </button>
                </div>

                <FilterSection
                  id="creatable"
                  label="Agenda"
                  total={creatableTypes.reduce((s, t) => s + (countsByType.get(t) || 0), 0)}
                  collapsed={collapsedGroups.has('creatable')}
                  onToggle={() =>
                    setCollapsedGroups((prev) => {
                      const n = new Set(prev);
                      if (n.has('creatable')) n.delete('creatable'); else n.add('creatable');
                      return n;
                    })
                  }
                >
                  {creatableTypes.map((type) => (
                    <FilterToggle
                      key={type}
                      type={type}
                      checked={!hiddenTypes.has(type)}
                      count={countsByType.get(type) || 0}
                      onChange={() => {
                        setHiddenTypes((prev) => {
                          const next = new Set(prev);
                          if (next.has(type)) next.delete(type);
                          else next.add(type);
                          return next;
                        });
                      }}
                    />
                  ))}
                </FilterSection>

                <FilterSection
                  id="projected"
                  label="Outros módulos"
                  total={projectedTypes.reduce((s, t) => s + (countsByType.get(t) || 0), 0)}
                  collapsed={collapsedGroups.has('projected')}
                  onToggle={() =>
                    setCollapsedGroups((prev) => {
                      const n = new Set(prev);
                      if (n.has('projected')) n.delete('projected'); else n.add('projected');
                      return n;
                    })
                  }
                >
                  {projectedTypes.map((type) => (
                    <FilterToggle
                      key={type}
                      type={type}
                      checked={!hiddenTypes.has(type)}
                      count={countsByType.get(type) || 0}
                      onChange={() => {
                        setHiddenTypes((prev) => {
                          const next = new Set(prev);
                          if (next.has(type)) next.delete(type);
                          else next.add(type);
                          return next;
                        });
                      }}
                    />
                  ))}
                </FilterSection>
              </div>
            </aside>
          )
        )}

        {/* Main view */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 p-4 md:p-6 overflow-hidden">
            <div className="h-full">
              {isLoading ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-[13px]">
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <span>Carregando agenda…</span>
                  </div>
                </div>
              ) : viewMode === 'week' ? (
                <WeekView
                  anchorDate={anchorDate}
                  events={visibleEvents}
                  selectedEventId={selectedEventId}
                  onEventClick={handleEventClick}
                  onEmptySlotClick={handleEmptySlotClick}
                  onEventMove={handleEventMove}
                />
              ) : viewMode === 'month' ? (
                <MonthView
                  anchorDate={anchorDate}
                  events={visibleEvents}
                  selectedEventId={selectedEventId}
                  onEventClick={handleEventClick}
                  onEventMove={handleEventMove}
                  onDayClick={(date) => {
                    setAnchorDate(date);
                    setViewMode('week');
                  }}
                />
              ) : (
                <AgendaListView
                  events={visibleEvents}
                  selectedEventId={selectedEventId}
                  onEventClick={handleEventClick}
                />
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="h-8 bg-muted border-t border-border flex items-center justify-between px-6">
            <span className="text-[11px] text-muted-foreground tabular-nums font-mono-data">
              <span className="text-foreground">{visibleEvents.length}</span> evento{visibleEvents.length !== 1 ? 's' : ''}
            </span>
            <span className="text-[11px] text-muted-foreground font-mono-data">
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </span>
          </div>
        </main>
      </div>

      {/* Popovers */}
      <QuickCreatePopover
        open={quickCreate.open}
        anchor={quickCreate.anchor}
        defaultStart={quickCreate.defaultStart}
        onClose={() => setQuickCreate({ open: false, anchor: null, defaultStart: new Date() })}
        onSave={handleQuickCreateSave}
        onExpand={(payload) => {
          setQuickCreate({ open: false, anchor: null, defaultStart: new Date() });
          setNewEventDialog({ open: true, defaultStart: payload.startsAt });
        }}
      />

      <EventDetailPopover
        open={eventDetail.open}
        anchor={eventDetail.anchor}
        event={eventDetail.event}
        onClose={() => { setEventDetail({ open: false, anchor: null, event: null }); setSelectedEventId(undefined); }}
        onEdit={(ev) => {
          setEventDetail({ open: false, anchor: null, event: null });
          setNewEventDialog({ open: true, editEvent: ev });
        }}
        onDuplicate={(ev) => {
          createEventMutation.mutate({
            title: ev.title + ' (cópia)',
            eventType: ev.eventType as ManualEventType,
            startsAt: ev.startsAt,
            endsAt: ev.endsAt,
            allDay: ev.allDay,
            visibility: ev.visibility,
            attendeeIds: ev.attendees?.map((a) => a.userId) || [],
            recurrenceRule: ev.recurrenceRule,
          });
        }}
        onCopyLink={(ev) => {
          void copyEventLink(ev);
          setEventDetail({ open: false, anchor: null, event: null });
          setSelectedEventId(undefined);
        }}
        onDelete={(ev) => deleteEventMutation.mutate(ev.id)}
        onNavigateToSource={(ev) => {
          if (!ev.relatedEntity) return;
          const routes: Record<string, string> = {
            project: `/internal/projects/${ev.relatedEntity.id}`,
            stage: `/internal/projects?stage=${ev.relatedEntity.id}`,
            installment: `/internal/projects/${ev.relatedEntity.id}/financial`,
            call: `/internal/agenda`,
            approval: `/internal/projects/${ev.relatedEntity.id}`,
          };
          const target = routes[ev.relatedEntity.type];
          if (target) navigate(target);
        }}
      />

      <NewEventDialog
        open={newEventDialog.open}
        onOpenChange={(open) => setNewEventDialog((prev) => ({ ...prev, open }))}
        defaultStart={newEventDialog.defaultStart}
        editEvent={newEventDialog.editEvent}
        onSave={(payload) => {
          if (newEventDialog.editEvent) {
            updateEventMutation.mutate({ ...payload, id: newEventDialog.editEvent.id });
          } else {
            createEventMutation.mutate(payload);
          }
        }}
        isSaving={createEventMutation.isPending || updateEventMutation.isPending}
      />
    </div>
  );
}

/* ═══ Sub-components ═══ */

function ViewSwitcher({ value, onChange }: { value: CalendarViewMode; onChange: (v: CalendarViewMode) => void }) {
  const options: Array<{ value: CalendarViewMode; label: string; icon: typeof CalendarIcon }> = [
    { value: 'week', label: 'Semana', icon: CalendarDays },
    { value: 'month', label: 'Mês', icon: CalendarIcon },
    { value: 'agenda', label: 'Lista', icon: List },
  ];

  return (
    <div className={cn(
      'inline-flex items-center gap-1 p-1 h-9',
      'bg-muted',
      'rounded-[6px] border border-border',
    )}>
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex items-center gap-1.5 h-7 px-3 rounded-[6px]',
              'text-[12.5px] font-medium transition-all duration-150',
              active
                ? 'bg-background text-foreground shadow-sm border border-border'
                : 'text-muted-foreground hover:text-foreground'
            )}
            aria-pressed={active}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function FilterSection({
  id, label, total, collapsed, onToggle, children,
}: {
  id: string;
  label: string;
  total: number;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-controls={`filter-group-${id}`}
        className="group w-full flex items-center gap-1.5 mb-1.5 text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronDown
          className={cn(
            'h-3 w-3 transition-transform duration-150',
            collapsed && '-rotate-90'
          )}
        />
        <span className="text-[10px] uppercase tracking-[0.12em] font-semibold">
          {label}
        </span>
        <span className="ml-auto text-[10px] tabular-nums font-mono-data text-muted-foreground/70">
          {total}
        </span>
      </button>
      {!collapsed && (
        <div id={`filter-group-${id}`} className="space-y-0">{children}</div>
      )}
    </div>
  );
}

function FilterToggle({ type, checked, count, onChange }: { type: EventType; checked: boolean; count: number; onChange: () => void }) {
  const token = EVENT_TYPE_TOKENS[type];
  const Icon = token.icon;

  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        'group w-full flex items-center gap-2 px-1.5 h-7 rounded-[6px]',
        'text-[12px] transition-colors duration-150',
        checked ? 'bg-muted/40 hover:bg-muted' : 'hover:bg-muted/60'
      )}
      aria-pressed={checked}
    >
      {/* Color swatch (doubles as on/off indicator) */}
      <span
        className={cn(
          'h-2 w-2 rounded-full shrink-0 transition-all',
          checked ? token.accentClass : 'bg-transparent border border-border'
        )}
        aria-hidden="true"
      />

      <Icon
        className={cn(
          'h-3 w-3 shrink-0 transition-colors',
          checked ? 'text-foreground/70' : 'text-muted-foreground/50'
        )}
      />

      <span
        className={cn(
          'truncate flex-1 text-left transition-colors',
          checked ? 'text-foreground font-medium' : 'text-muted-foreground line-through decoration-muted-foreground/40'
        )}
      >
        {token.label}
      </span>
      <span
        className={cn(
          'text-[10.5px] tabular-nums font-mono-data shrink-0 transition-colors',
          checked ? 'text-muted-foreground' : 'text-muted-foreground/40'
        )}
      >
        {count}
      </span>
    </button>
  );
}
