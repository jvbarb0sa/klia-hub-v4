import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useProjectStore, getProjectStages } from '@/stores/projectStore';
import { useChatUnreadCount } from '@/hooks/useChatUnreadCount';
import {
  detectOperationalSignals,
  type OperationalSignal,
  type ApprovalLite,
} from '@/lib/operationalSignals';
import type { Stage } from '@/types';

export function useOperationalSignals(): OperationalSignal[] {
  const { projects, updates } = useProjectStore();
  const unreadMessages = useChatUnreadCount();

  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals', 'pending', 'signals'],
    queryFn: async (): Promise<ApprovalLite[]> => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, title, project_id, created_at')
        .eq('status', 'pending')
        .limit(100);
      if (error) throw error;
      return (data ?? []) as ApprovalLite[];
    },
    staleTime: 30_000,
  });

  return useMemo(() => {
    const now = new Date();
    const stagesByProject = new Map<string, Stage[]>();
    projects.forEach(p => stagesByProject.set(p.id, getProjectStages(p.id)));
    return detectOperationalSignals({
      now,
      projects,
      stagesByProject,
      updates,
      approvals,
      unreadMessages,
    });
  }, [projects, updates, approvals, unreadMessages]);
}