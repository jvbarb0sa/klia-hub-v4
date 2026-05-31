import { differenceInCalendarDays } from 'date-fns';

/**
 * Fonte única para prazos de projetos.
 * Único lugar do código que classifica daysLeft em buckets.
 * Limites: late <0, urgent 0-6, near 7-29, ok >=30.
 */

export type DeadlineBucket = 'ok' | 'near' | 'urgent' | 'late' | 'done';
export type DeadlineTone = 'neutral' | 'warning' | 'risk' | 'success';

export interface DeadlineInfo {
  daysLeft: number;
  bucket: DeadlineBucket;
  tone: DeadlineTone;
  /** Etiqueta curta (cards, tabelas). Ex.: "12d", "3d acima do prazo". */
  shortLabel: string;
  /** Etiqueta de contexto (cor + intenção). Ex.: "Prazo crítico". */
  contextLabel: string;
  /** Etiqueta suavizada para o Portal do Cliente. */
  clientLabel: string;
}

function bucketOf(daysLeft: number, isCompleted: boolean): DeadlineBucket {
  if (isCompleted) return 'done';
  if (daysLeft < 0) return 'late';
  if (daysLeft < 7) return 'urgent';
  if (daysLeft < 30) return 'near';
  return 'ok';
}

function toneOf(bucket: DeadlineBucket): DeadlineTone {
  switch (bucket) {
    case 'late': return 'risk';
    case 'urgent': return 'warning';
    case 'near': return 'warning';
    case 'done': return 'success';
    case 'ok':
    default: return 'neutral';
  }
}

function shortOf(daysLeft: number, bucket: DeadlineBucket): string {
  if (bucket === 'done') return 'Concluído';
  if (bucket === 'late') return `${Math.abs(daysLeft)}d atrasado`;
  if (daysLeft === 0) return 'Hoje';
  return `${daysLeft}d`;
}

function contextOf(daysLeft: number, bucket: DeadlineBucket): string {
  switch (bucket) {
    case 'late': return 'Prazo ultrapassado';
    case 'urgent': return 'Prazo crítico';
    case 'near': return 'Prazo próximo';
    case 'done': return 'Entregue';
    case 'ok':
    default: return 'Dentro do prazo';
  }
}

function clientOf(daysLeft: number, bucket: DeadlineBucket): string {
  // Vocabulário suavizado conforme regra do Portal do Cliente.
  if (bucket === 'done') return 'Entregue';
  if (bucket === 'late') return `${Math.abs(daysLeft)}d acima do prazo`;
  if (daysLeft === 0) return 'Hoje';
  return `${daysLeft}d para o prazo`;
}

export interface ComputeDeadlineInput {
  deadline: string | Date;
  /** Quando true, força bucket 'done' (status completed). */
  isCompleted?: boolean;
  /** Permite testar com data fixa. */
  now?: Date;
}

export function computeDeadline({
  deadline,
  isCompleted = false,
  now = new Date(),
}: ComputeDeadlineInput): DeadlineInfo {
  const target = deadline instanceof Date ? deadline : new Date(deadline);
  const daysLeft = differenceInCalendarDays(target, now);
  const bucket = bucketOf(daysLeft, isCompleted);
  const tone = toneOf(bucket);
  return {
    daysLeft,
    bucket,
    tone,
    shortLabel: shortOf(daysLeft, bucket),
    contextLabel: contextOf(daysLeft, bucket),
    clientLabel: clientOf(daysLeft, bucket),
  };
}

/** Classes utilitárias do design system para o tom retornado. */
export function deadlineToneClass(tone: DeadlineTone): string {
  switch (tone) {
    case 'risk':
      return 'text-destructive';
    case 'warning':
      return 'text-amber-600 dark:text-amber-400';
    case 'success':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'neutral':
    default:
      return 'text-muted-foreground';
  }
}

export function deadlineBarClass(bucket: DeadlineBucket): string {
  switch (bucket) {
    case 'late':
      return 'bg-destructive';
    case 'urgent':
      return 'bg-amber-500';
    case 'near':
      return 'bg-amber-400';
    case 'done':
      return 'bg-emerald-500';
    case 'ok':
    default:
      return 'bg-emerald-500';
  }
}