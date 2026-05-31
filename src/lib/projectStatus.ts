import type { ProjectStatus } from '@/types';

/**
 * Fonte única para o rótulo, tom e classes do status de projeto.
 * Consumido pelo StatusBadge e por componentes que precisam do tom semântico.
 */

export type StatusTone = 'success' | 'warning' | 'risk' | 'neutral' | 'info';
export type StatusAudience = 'internal' | 'client';

export interface StatusInfo {
  key: ProjectStatus;
  label: string;
  clientLabel: string;
  tone: StatusTone;
  hint: string;
  tokenClass: string;
}

const TOKEN_BY_TONE: Record<StatusTone, string> = {
  success: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  warning: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
  risk: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  neutral: 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20',
  info: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
};

const PROJECT_STATUS: Record<ProjectStatus, Omit<StatusInfo, 'tokenClass' | 'key'>> = {
  active: {
    label: 'Em andamento',
    clientLabel: 'Em andamento',
    tone: 'success',
    hint: 'Projeto em execução ativa',
  },
  cooling: {
    label: 'Aguardando',
    clientLabel: 'Aguardando',
    tone: 'warning',
    hint: 'Aguardando decisão ou recurso externo',
  },
  risk: {
    label: 'Atenção necessária',
    clientLabel: 'Atenção necessária',
    tone: 'risk',
    hint: 'Projeto com risco identificado',
  },
  lost: {
    label: 'Cancelado',
    clientLabel: 'Encerrado',
    tone: 'risk',
    hint: 'Projeto cancelado',
  },
  completed: {
    label: 'Concluído',
    clientLabel: 'Entregue',
    tone: 'success',
    hint: 'Todas as etapas finalizadas',
  },
  paused: {
    label: 'Pausado',
    clientLabel: 'Pausado',
    tone: 'neutral',
    hint: 'Execução temporariamente suspensa',
  },
};

export function computeProjectStatus(key: ProjectStatus): StatusInfo {
  const base = PROJECT_STATUS[key] ?? PROJECT_STATUS.active;
  return {
    key,
    ...base,
    tokenClass: TOKEN_BY_TONE[base.tone],
  };
}

export function projectStatusLabel(
  key: ProjectStatus,
  audience: StatusAudience = 'internal',
): string {
  const info = computeProjectStatus(key);
  return audience === 'client' ? info.clientLabel : info.label;
}