import { useMemo } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useChecklistStore } from '@/stores/checklistStore';
import { computeProjectProgress, type ProgressInfo } from '@/lib/projectProgress';
import { computeDeadline, type DeadlineInfo } from '@/lib/projectDeadline';
import { computeProjectStatus, type StatusInfo } from '@/lib/projectStatus';
import type { Project } from '@/types';

export interface ProjectVitals {
  progress: ProgressInfo;
  deadline: DeadlineInfo;
  status: StatusInfo;
}

/**
 * Hook agregador: progresso + prazo + status para um projeto.
 * Reativo a projectStore e checklistStore.
 * Aceita `now` opcional (testes / valores memoizados).
 */
export function useProjectVitals(project: Project, now?: Date): ProjectVitals {
  // Assina os stores para re-renderizar quando mudarem.
  useProjectStore();
  useChecklistStore();

  const nowKey = now ? now.getTime() : Math.floor(Date.now() / 60000);

  return useMemo(() => {
    const status = computeProjectStatus(project.status);
    const isCompleted = project.status === 'completed';
    return {
      progress: computeProjectProgress(project.id),
      deadline: computeDeadline({
        deadline: project.deadline,
        isCompleted,
        now,
      }),
      status,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, project.status, project.deadline, nowKey]);
}