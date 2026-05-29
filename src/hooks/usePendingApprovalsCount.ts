import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { useProjectStore, getStoreProjects } from '@/stores/projectStore';

/**
 * Returns the total count of pending approvals across all projects
 * accessible to the current user, scoped to the active client when in client portal.
 */
export function usePendingApprovalsCount(): number {
  const { activePortal, activeClientId } = useAuth();
  useProjectStore();
  const scopedProjectIds = activePortal === 'client' && activeClientId
    ? getStoreProjects().map(p => p.id)
    : null;

  const { data } = useQuery({
    queryKey: ['approvals-pending-count', activePortal, activeClientId, scopedProjectIds?.join('|') ?? 'all'],
    queryFn: async () => {
      let q = supabase
        .from('approvals')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (scopedProjectIds) {
        if (scopedProjectIds.length === 0) return 0;
        q = q.in('project_id', scopedProjectIds);
      }
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
    staleTime: 30_000,
  });
  return data ?? 0;
}
