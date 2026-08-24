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
  success: 'bg-status-success/10 text-status-success border-status-success/20',
  warning: 'bg-status-warning/10 text-status-warning border-status-warning/20',
  risk: 'bg-status-risk/10 text-status-risk border-status-risk/20',
  neutral: 'bg-muted/30 text-muted-foreground border-border/40',
  info: 'bg-status-info/10 text-status-info border-status-info/20',
};

const PROJECT_STATUS: Record<ProjectStatus, Omit<StatusInfo, 'tokenClass' | 'key'>> = {
  active: {
    label: 'Em andamento',
    clientLabel: 'Em andamento',
    tone: 'info',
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
    hint: 'Projeto com risco identificado que requer intervenção imediata',
  },
  lost: {
    label: 'Cancelado',
    clientLabel: 'Encerrado',
    tone: 'neutral',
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