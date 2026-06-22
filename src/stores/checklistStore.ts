import { useSyncExternalStore } from 'react';
import { getProjectStages, getStoreStages, getStoreProjects, updateStageStatus, updateProject } from '@/stores/projectStore';
import { supabase } from '@/integrations/supabase/client';
import type { Stage } from '@/types';

// Module-level state
let checklistOverrides: Record<string, boolean> = {};
const listeners: Set<() => void> = new Set();

function emitChange() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return checklistOverrides;
}

// Public API
export function toggleChecklistItem(itemId: string, defaultValue: boolean, stage?: Stage) {
  const current = itemId in checklistOverrides ? checklistOverrides[itemId] : defaultValue;
  const newValue = !current;
  checklistOverrides = { ...checklistOverrides, [itemId]: newValue };
  emitChange();

  // Notifications are now handled server-side via DB triggers

  // Persist to database
  supabase.from('checklist_items').update({
    completed: newValue,
    completed_at: newValue ? new Date().toISOString() : null,
  }).eq('id', itemId).then();

  // Auto-update stage status based on checklist progress
  if (stage) {
    const progress = getStageProgressWithChecklist(stage);
    if (progress === 100 && stage.status !== 'completed') {
      updateStageStatus(stage.id, 'completed');
      supabase.from('stages').update({ status: 'completed' }).eq('id', stage.id).then();
    } else if (progress < 100 && stage.status === 'completed') {
      updateStageStatus(stage.id, 'in_progress');
      supabase.from('stages').update({ status: 'in_progress' }).eq('id', stage.id).then();
    }

    // Auto-update project status when all stages are completed (or revert)
    const projectStages = getProjectStages(stage.projectId);
    const allCompleted = projectStages.length > 0 && projectStages.every(
      (s) => s.id === stage.id ? progress === 100 : getStageProgressWithChecklist(s) === 100
    );
    if (allCompleted) {
      updateProject(stage.projectId, { status: 'completed' });
      supabase.from('projects').update({ status: 'completed' }).eq('id', stage.projectId).then();
    } else {
      // If project was completed but a stage reverted, set back to active
      const project = getStoreProjects().find((p) => p.id === stage.projectId);
      if (project && project.status === 'completed') {
        updateProject(stage.projectId, { status: 'active' });
        supabase.from('projects').update({ status: 'active' }).eq('id', stage.projectId).then();
      }
    }
  }
}

export function getChecklistItemState(itemId: string, defaultValue: boolean): boolean {
  return itemId in checklistOverrides ? checklistOverrides[itemId] : defaultValue;
}

export function useChecklistStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// Progress recalculation
export function getStageProgressWithChecklist(stage: Stage): number {
  if (!stage.checklist || stage.checklist.length === 0) {
    return stage.progress;
  }
  const completed = stage.checklist.filter(
    (item) => getChecklistItemState(item.id, item.completed)
  ).length;
  return Math.round((completed / stage.checklist.length) * 100);
}

export function getProjectProgressWithChecklist(projectId: string): number {
  const projectStages = getProjectStages(projectId);
  if (!projectStages.length) return 0;
  return Math.round(
    projectStages.reduce((sum, s) => sum + getStageProgressWithChecklist(s), 0) / projectStages.length
  );
}

export function clearChecklistStore() {
  checklistOverrides = {};
  emitChange();
}
