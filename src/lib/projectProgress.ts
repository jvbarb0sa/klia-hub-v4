import {
  getProjectProgressWithChecklist,
  getStageProgressWithChecklist,
} from '@/stores/checklistStore';
import { getProjectStages } from '@/stores/projectStore';
import type { Stage } from '@/types';

/**
 * Fonte única para percentuais de progresso.
 * Reusa o cálculo canônico do checklistStore — não recalcula.
 */

export type ProgressBand = 'empty' | 'low' | 'mid' | 'high' | 'done';

export interface ProgressInfo {
  value: number; // 0-100
  band: ProgressBand;
  label: string;
  hasStages: boolean;
}

function bandOf(value: number, hasStages: boolean): ProgressBand {
  if (!hasStages) return 'empty';
  if (value >= 100) return 'done';
  if (value >= 67) return 'high';
  if (value >= 34) return 'mid';
  return 'low';
}

function labelOf(value: number, band: ProgressBand): string {
  if (band === 'empty') return 'Sem etapas';
  if (band === 'done') return 'Concluído';
  return `${value}%`;
}

export function computeProjectProgress(projectId: string): ProgressInfo {
  const stages = getProjectStages(projectId);
  const hasStages = stages.length > 0;
  const value = hasStages ? getProjectProgressWithChecklist(projectId) : 0;
  const band = bandOf(value, hasStages);
  return { value, band, label: labelOf(value, band), hasStages };
}

export function computeStageProgress(stage: Stage): ProgressInfo {
  const value = getStageProgressWithChecklist(stage);
  const hasStages = true;
  const band = bandOf(value, hasStages);
  return { value, band, label: labelOf(value, band), hasStages };
}

export function formatProgressLabel(value: number, hasStages = true): string {
  const band = bandOf(value, hasStages);
  return labelOf(value, band);
}