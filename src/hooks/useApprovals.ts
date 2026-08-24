import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Approval {
  id: string;
  projectId: string;
  stageId: string | null;
  title: string;
  description: string;
  photoUrls: string[];
  status: 'pending' | 'approved' | 'rejected';
  requestedBy: string;
  respondedBy: string | null;
  responseNote: string | null;
  createdAt: string;
  respondedAt: string | null;
}

function mapApproval(a: any): Approval {
  return {
    id: a.id,
    projectId: a.project_id,
    stageId: a.stage_id,
    title: a.title,
    description: a.description,
    photoUrls: a.photo_urls || [],
    status: a.status,
    requestedBy: a.requested_by,
    respondedBy: a.responded_by,
    responseNote: a.response_note,
    createdAt: a.created_at,
    respondedAt: a.responded_at,
  };
}

export function useApprovals(projectId: string) {
  return useQuery({
    queryKey: ['approvals', projectId],
    queryFn: async (): Promise<Approval[]> => {
      const { data, error } = await supabase
        .from('approvals')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapApproval);
    },
    enabled: !!projectId,
  });
}

export function useCreateApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      projectId: string; stageId?: string; title: string;
      description: string; photoUrls?: string[];
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');
      const { error } = await supabase.from('approvals').insert({
        project_id: data.projectId,
        stage_id: data.stageId || null,
        title: data.title,
        description: data.description,
        photo_urls: data.photoUrls || [],
        requested_by: user.id,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['approvals', vars.projectId] });
    },
  });
}

export function useRespondApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      approvalId: string; projectId: string;
      status: 'approved' | 'rejected'; responseNote?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');
      const { error } = await supabase.from('approvals').update({
        status: data.status,
        responded_by: user.id,
        response_note: data.responseNote || null,
        responded_at: new Date().toISOString(),
      }).eq('id', data.approvalId);
      if (error) throw error;
    },
    onMutate: async (newResponse) => {
      await qc.cancelQueries({ queryKey: ['approvals', newResponse.projectId] });
      const previousApprovals = qc.getQueryData<Approval[]>(['approvals', newResponse.projectId]);
      if (previousApprovals) {
        qc.setQueryData<Approval[]>(['approvals', newResponse.projectId], (old) =>
          (old || []).map((a) =>
            a.id === newResponse.approvalId
              ? { ...a, status: newResponse.status, responseNote: newResponse.responseNote || null }
              : a
          )
        );
      }
      toast.success(
        newResponse.status === 'approved' ? 'Aprovação concedida' : 'Solicitação recusada',
        { description: 'Atualização otimista efetuada com sucesso.' }
      );
      return { previousApprovals };
    },
    onError: (err, newResponse, context) => {
      if (context?.previousApprovals) {
        qc.setQueryData(['approvals', newResponse.projectId], context.previousApprovals);
      }
      toast.error('Falha na resposta. Alteração revertida automaticamente.');
    },
    onSettled: (_d, _e, vars) => {
      qc.invalidateQueries({ queryKey: ['approvals', vars.projectId] });
    },
  });
}
