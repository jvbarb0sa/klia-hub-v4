import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

export function useAddCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { projectId: string; title: string; date: string; notes?: string; attendees?: string[] }) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('calls').insert({
        id, project_id: data.projectId, title: data.title,
        date: data.date, status: 'scheduled', attendees: data.attendees ?? [], notes: data.notes || null,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['calls'] });
      const newCall: Call = {
        id: crypto.randomUUID(),
        projectId: vars.projectId,
        title: vars.title,
        date: vars.date,
        status: 'scheduled',
        attendees: vars.attendees ?? [],
        notes: vars.notes,
      };
      return optimistic<Call>(qc, ['calls'], (old) => [...old, newCall]);
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['calls'], ctx);
      toast.error('Erro ao agendar chamada');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['calls'] }),
    onSuccess: () => toast.success('Chamada agendada'),
  });
}
