import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type DevLogCategory = 'feature' | 'bugfix' | 'security' | 'refactor' | 'other';

export interface DevLog {
  id: string;
  created_at: string;
  date: string;
  author: string;
  title: string;
  description: string | null;
  changes: string[] | null;
  category: DevLogCategory;
}

export function useDevLogs() {
  const queryClient = useQueryClient();

  const { data: logs, isLoading, error } = useQuery({
    queryKey: ['dev_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dev_logs')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as DevLog[];
    },
  });

  const addLog = useMutation({
    mutationFn: async (newLog: Omit<DevLog, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('dev_logs')
        .insert(newLog)
        .select()
        .single();

      if (error) throw error;
      return data as DevLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dev_logs'] });
    },
  });

  return {
    logs,
    isLoading,
    error,
    addLog,
  };
}
