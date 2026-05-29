/**
 * Tipos e tokens do módulo Agenda.
 */

import type { LucideIcon } from 'lucide-react';
import {
  Users,
  HardHat,
  ListTodo,
  Focus,
  Palmtree,
  GraduationCap,
  AlertTriangle,
  Phone,
  CheckCircle2,
  Calendar as CalendarIcon,
  Package,
} from 'lucide-react';
import { isPast, isToday as dfIsToday, differenceInHours, isWithinInterval } from 'date-fns';

export type ManualEventType =
  | 'meeting'
  | 'site_visit'
  | 'internal_task'
  | 'focus_block'
  | 'time_off'
  | 'training'
  | 'other';

export type ProjectedEventType = 'deadline' | 'call' | 'approval';

export type EventType = ManualEventType | ProjectedEventType;

export type EventSource = 'manual' | 'projected' | 'external';

export type EventVisibility = 'private' | 'team';

export type CalendarViewMode = 'week' | 'month' | 'agenda';

export interface CalendarEvent {
  id: string;
  userId: string;
  title: string;
  description?: string;
  startsAt: Date;
  endsAt: Date;
  allDay: boolean;
  eventType: EventType;
  source: EventSource;
  location?: string;
  visibility: EventVisibility;
  recurrenceRule?: string;
  recurrenceParentId?: string;
  isException?: boolean;
  exceptionDate?: Date;
  externalSource?: 'google';
  externalId?: string;
  relatedEntity?: {
    type: 'project' | 'stage' | 'installment' | 'call' | 'approval';
    id: string;
    label?: string;
  };
  attendees?: Array<{
    userId: string;
    name: string;
    avatarUrl?: string;
    status: 'pending' | 'accepted' | 'declined';
  }>;
  createdAt: Date;
  updatedAt: Date;
  /** Camada operacional derivada client-side (Fase 3). Opcional. */
  enrichment?: EventEnrichment;
}

// ─────────────────────────────────────────────────────────────
// ENRICHMENT — informações operacionais inline (Fase 3)
// ─────────────────────────────────────────────────────────────

export type EventPriority = 'critical' | 'high' | 'medium' | 'normal';

export interface EventEnrichment {
  projectName?: string;
  ownerName?: string;
  statusLabel?: string;
  priority?: EventPriority;
}

/** Status humano derivado de tempo + tipo. */
export function deriveStatusLabel(event: CalendarEvent): string {
  const now = new Date();
  const isOverdueDeadline =
    event.eventType === 'deadline' && isPast(event.endsAt);
  if (isOverdueDeadline) return 'Atrasado';

  if (event.eventType === 'deadline') {
    if (dfIsToday(event.startsAt)) return 'Hoje';
    return 'Pendente';
  }

  if (!event.allDay && isWithinInterval(now, { start: event.startsAt, end: event.endsAt })) {
    return 'Em andamento';
  }
  if (event.endsAt.getTime() < now.getTime()) return 'Concluído';
  if (dfIsToday(event.startsAt)) return 'Hoje';
  return 'Agendado';
}

/** Prioridade visual derivada (não persistida). */
export function derivePriority(event: CalendarEvent): EventPriority {
  const now = new Date();
  const isOverdueDeadline =
    event.eventType === 'deadline' && isPast(event.endsAt);
  if (isOverdueDeadline) return 'critical';

  if (!event.allDay && isWithinInterval(now, { start: event.startsAt, end: event.endsAt })) {
    return 'high';
  }
  if (event.eventType === 'deadline' && dfIsToday(event.startsAt)) return 'high';

  const hoursUntil = differenceInHours(event.startsAt, now);
  if (hoursUntil >= 0 && hoursUntil <= 24) return 'medium';
  return 'normal';
}

export interface EventTypeToken {
  label: string;
  icon: LucideIcon;
  bgClass: string;
  borderClass: string;
  textClass: string;
  accentClass: string;
  pillClass: string;
}

export const EVENT_TYPE_TOKENS: Record<EventType, EventTypeToken> = {
  meeting: {
    label: 'Reunião',
    icon: Users,
    bgClass: 'bg-[hsl(var(--chart-1)/0.12)]',
    borderClass: 'border-[hsl(var(--chart-1)/0.35)]',
    textClass: 'text-[hsl(var(--chart-1))]',
    accentClass: 'bg-[hsl(var(--chart-1))]',
    pillClass: 'bg-[hsl(var(--chart-1)/0.15)] text-[hsl(var(--chart-1))]',
  },
  site_visit: {
    label: 'Visita de obra',
    icon: HardHat,
    bgClass: 'bg-[hsl(var(--chart-2)/0.12)]',
    borderClass: 'border-[hsl(var(--chart-2)/0.35)]',
    textClass: 'text-[hsl(var(--chart-2))]',
    accentClass: 'bg-[hsl(var(--chart-2))]',
    pillClass: 'bg-[hsl(var(--chart-2)/0.15)] text-[hsl(var(--chart-2))]',
  },
  internal_task: {
    label: 'Tarefa interna',
    icon: ListTodo,
    bgClass: 'bg-muted/60 dark:bg-muted/40',
    borderClass: 'border-border',
    textClass: 'text-foreground',
    accentClass: 'bg-muted-foreground/60',
    pillClass: 'bg-muted text-foreground',
  },
  focus_block: {
    label: 'Bloqueio de foco',
    icon: Focus,
    bgClass: 'bg-black-haze-200/80 dark:bg-black-haze-800/60',
    borderClass: 'border-black-haze-300 dark:border-black-haze-700',
    textClass: 'text-black-haze-800 dark:text-black-haze-100',
    accentClass: 'bg-black-haze-500',
    pillClass:
      'bg-black-haze-200 text-black-haze-800 dark:bg-black-haze-800 dark:text-black-haze-100',
  },
  time_off: {
    label: 'Folga / ausência',
    icon: Palmtree,
    bgClass: 'bg-black-haze-100 dark:bg-black-haze-900',
    borderClass: 'border-dashed border-black-haze-300 dark:border-black-haze-700',
    textClass: 'text-muted-foreground',
    accentClass: 'bg-black-haze-400',
    pillClass: 'bg-black-haze-100 text-muted-foreground dark:bg-black-haze-900',
  },
  training: {
    label: 'Treinamento',
    icon: GraduationCap,
    bgClass: 'bg-[hsl(var(--chart-3)/0.12)]',
    borderClass: 'border-[hsl(var(--chart-3)/0.35)]',
    textClass: 'text-[hsl(var(--chart-3))]',
    accentClass: 'bg-[hsl(var(--chart-3))]',
    pillClass: 'bg-[hsl(var(--chart-3)/0.15)] text-[hsl(var(--chart-3))]',
  },
  other: {
    label: 'Outro',
    icon: CalendarIcon,
    bgClass: 'bg-muted/60',
    borderClass: 'border-border',
    textClass: 'text-foreground',
    accentClass: 'bg-muted-foreground/60',
    pillClass: 'bg-muted text-foreground',
  },
  deadline: {
    label: 'Prazo',
    icon: AlertTriangle,
    bgClass: 'bg-[hsl(var(--status-warning)/0.12)]',
    borderClass: 'border-[hsl(var(--status-warning)/0.35)]',
    textClass: 'text-[hsl(var(--status-warning))]',
    accentClass: 'bg-[hsl(var(--status-warning))]',
    pillClass: 'bg-[hsl(var(--status-warning)/0.15)] text-[hsl(var(--status-warning))]',
  },
  call: {
    label: 'Chamada',
    icon: Phone,
    bgClass: 'bg-[hsl(var(--chart-5)/0.12)]',
    borderClass: 'border-[hsl(var(--chart-5)/0.35)]',
    textClass: 'text-[hsl(var(--chart-5))]',
    accentClass: 'bg-[hsl(var(--chart-5))]',
    pillClass: 'bg-[hsl(var(--chart-5)/0.15)] text-[hsl(var(--chart-5))]',
  },
  approval: {
    label: 'Aprovação',
    icon: CheckCircle2,
    bgClass: 'bg-[hsl(var(--chart-4)/0.12)]',
    borderClass: 'border-[hsl(var(--chart-4)/0.35)]',
    textClass: 'text-[hsl(var(--chart-4))]',
    accentClass: 'bg-[hsl(var(--chart-4))]',
    pillClass: 'bg-[hsl(var(--chart-4)/0.15)] text-[hsl(var(--chart-4))]',
  },
};

export const WORKDAY_START_HOUR = 6;
export const WORKDAY_END_HOUR = 22;
export const HOUR_HEIGHT_PX = 56;
export const TIME_SNAP_MINUTES = 15;
export const DEFAULT_EVENT_DURATION_MINUTES = 60;

export function isEditableEvent(event: CalendarEvent): boolean {
  return event.source === 'manual';
}

export function isRecurringEvent(event: CalendarEvent): boolean {
  return Boolean(event.recurrenceRule) || Boolean(event.recurrenceParentId);
}

export const CREATABLE_EVENT_TYPES: ManualEventType[] = [
  'meeting',
  'site_visit',
  'internal_task',
  'focus_block',
  'training',
  'time_off',
  'other',
];

// ─────────────────────────────────────────────────────────────
// CATEGORY LAYER — agrupa EventType em poucas categorias semânticas.
// Cor passa a vir da categoria; tipo continua como sub-rótulo.
// ─────────────────────────────────────────────────────────────

export type EventCategory =
  | 'prazo'
  | 'cliente'
  | 'reuniao'
  | 'operacao'
  | 'entrega'
  | 'ausencia';

export interface EventCategoryToken {
  id: EventCategory;
  label: string;
  icon: LucideIcon;
  /** fundo do card (lista/semana/pill) */
  bgClass: string;
  /** classe para a barra lateral (border-l) */
  borderLClass: string;
  /** borda padrão (outline de badge) */
  borderClass: string;
  /** texto/ícone na cor da categoria */
  textClass: string;
  /** dot/glyph cheio */
  dotClass: string;
  /** chip/badge da categoria */
  badgeClass: string;
}

export const EVENT_CATEGORIES: Record<EventCategory, EventCategoryToken> = {
  prazo: {
    id: 'prazo',
    label: 'Prazo',
    icon: AlertTriangle,
    bgClass: 'bg-[hsl(var(--status-error)/0.10)]',
    borderLClass: 'border-l-[hsl(var(--status-error))]',
    borderClass: 'border-[hsl(var(--status-error)/0.35)]',
    textClass: 'text-[hsl(var(--status-error))]',
    dotClass: 'bg-[hsl(var(--status-error))]',
    badgeClass:
      'bg-[hsl(var(--status-error)/0.12)] text-[hsl(var(--status-error))] border-[hsl(var(--status-error)/0.30)]',
  },
  cliente: {
    id: 'cliente',
    label: 'Cliente',
    icon: Users,
    bgClass: 'bg-[hsl(var(--chart-1)/0.10)]',
    borderLClass: 'border-l-[hsl(var(--chart-1))]',
    borderClass: 'border-[hsl(var(--chart-1)/0.35)]',
    textClass: 'text-[hsl(var(--chart-1))]',
    dotClass: 'bg-[hsl(var(--chart-1))]',
    badgeClass:
      'bg-[hsl(var(--chart-1)/0.12)] text-[hsl(var(--chart-1))] border-[hsl(var(--chart-1)/0.30)]',
  },
  reuniao: {
    id: 'reuniao',
    label: 'Reunião',
    icon: CalendarIcon,
    bgClass: 'bg-[hsl(var(--chart-3)/0.10)]',
    borderLClass: 'border-l-[hsl(var(--chart-3))]',
    borderClass: 'border-[hsl(var(--chart-3)/0.35)]',
    textClass: 'text-[hsl(var(--chart-3))]',
    dotClass: 'bg-[hsl(var(--chart-3))]',
    badgeClass:
      'bg-[hsl(var(--chart-3)/0.12)] text-[hsl(var(--chart-3))] border-[hsl(var(--chart-3)/0.30)]',
  },
  operacao: {
    id: 'operacao',
    label: 'Operação',
    icon: HardHat,
    bgClass: 'bg-[hsl(var(--primary)/0.08)]',
    borderLClass: 'border-l-[hsl(var(--primary))]',
    borderClass: 'border-[hsl(var(--primary)/0.35)]',
    textClass: 'text-[hsl(var(--primary))]',
    dotClass: 'bg-[hsl(var(--primary))]',
    badgeClass:
      'bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))] border-[hsl(var(--primary)/0.30)]',
  },
  entrega: {
    id: 'entrega',
    label: 'Entrega',
    icon: Package,
    bgClass: 'bg-[hsl(var(--chart-2)/0.10)]',
    borderLClass: 'border-l-[hsl(var(--chart-2))]',
    borderClass: 'border-[hsl(var(--chart-2)/0.35)]',
    textClass: 'text-[hsl(var(--chart-2))]',
    dotClass: 'bg-[hsl(var(--chart-2))]',
    badgeClass:
      'bg-[hsl(var(--chart-2)/0.12)] text-[hsl(var(--chart-2))] border-[hsl(var(--chart-2)/0.30)]',
  },
  ausencia: {
    id: 'ausencia',
    label: 'Ausência',
    icon: Palmtree,
    bgClass: 'bg-muted/60 dark:bg-muted/30',
    borderLClass: 'border-l-muted-foreground/50',
    borderClass: 'border-border',
    textClass: 'text-muted-foreground',
    dotClass: 'bg-muted-foreground/60',
    badgeClass: 'bg-muted text-muted-foreground border-border',
  },
};

export const TYPE_TO_CATEGORY: Record<EventType, EventCategory> = {
  deadline: 'prazo',
  approval: 'cliente',
  call: 'cliente',
  meeting: 'reuniao',
  site_visit: 'operacao',
  internal_task: 'operacao',
  focus_block: 'operacao',
  training: 'operacao',
  time_off: 'ausencia',
  other: 'ausencia',
};

export function getCategoryForType(type: EventType): EventCategoryToken {
  return EVENT_CATEGORIES[TYPE_TO_CATEGORY[type]];
}

export function getCategoryFor(event: CalendarEvent): EventCategoryToken {
  return getCategoryForType(event.eventType);
}

/** Ordem visual canônica: do mais bloqueante ao informativo. */
export const CATEGORY_ORDER: EventCategory[] = [
  'prazo',
  'cliente',
  'reuniao',
  'operacao',
  'entrega',
  'ausencia',
];
