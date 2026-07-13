import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

function formatSupabaseError(scope: string, err: any) {
  const parts = [
    err?.message && `message: ${err.message}`,
    err?.code && `code: ${err.code}`,
    err?.status && `status: ${err.status}`,
    err?.statusCode && `statusCode: ${err.statusCode}`,
    err?.details && `details: ${err.details}`,
    err?.hint && `hint: ${err.hint}`,
  ].filter(Boolean);
  console.error(`[${scope}]`, err, parts.join(' | '));
  return parts.join(' • ') || 'Erro desconhecido';
}

export function useAddProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string; clientId: string; description: string; address: string;
      startDate: string; deadline: string; budget: number; status: Project['status'];
      cep?: string; city?: string; state?: string; neighborhood?: string;
      latitude?: number; longitude?: number;
    }) => {
      const id = crypto.randomUUID();
      const stageId = crypto.randomUUID();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const { error } = await supabase.from('projects').insert({
        id, name: data.name, client_id: data.clientId, status: data.status,
        current_stage_id: stageId, start_date: data.startDate, deadline: data.deadline,
        budget: data.budget, spent: 0, description: data.description, address: data.address,
        cep: data.cep || null, city: data.city || null, state: data.state || null,
        neighborhood: data.neighborhood || null,
        latitude: data.latitude ?? null, longitude: data.longitude ?? null,
      });
      if (error) throw error;

      const { error: stageErr } = await supabase.from('stages').insert({
        id: stageId, project_id: id, name: 'Planejamento', order: 1,
        status: 'in_progress', leader_id: user.id, member_ids: [],
        start_date: data.startDate, end_date: data.deadline, progress: 0,
      });
      if (stageErr) throw stageErr;
      return id;
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['projects'] });
      const previous = qc.getQueryData<Project[]>(['projects']);
      const tempProject: Project = {
        id: `temp-${Date.now()}`,
        name: vars.name,
        clientId: vars.clientId,
        description: vars.description,
        address: vars.address,
        startDate: vars.startDate,
        deadline: vars.deadline,
        budget: vars.budget,
        spent: 0,
        status: vars.status,
        currentStageId: null,
      };
      qc.setQueryData<Project[]>(['projects'], (old) => [...(old ?? []), tempProject]);
      return { previous };
    },
    onError: (err: any, _vars: any, ctx: any) => {
      if (ctx?.previous) qc.setQueryData(['projects'], ctx.previous);
      console.error('useAddProject error:', err);
      const msg = err?.message?.includes('foreign key')
        ? 'Cliente não encontrado. Crie a empresa antes do projeto.'
        : 'Erro ao criar projeto. Tente novamente.';
      toast.error(msg);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['stages'] });
    },
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Partial<{
      name: string; status: Project['status']; budget: number; spent: number;
      deadline: string; description: string; address: string; clientId: string;
      startDate: string; cep: string; city: string; state: string;
      neighborhood: string; latitude: number; longitude: number;
    }>) => {
      const mapped: Record<string, any> = {};
      if (data.name !== undefined) mapped.name = data.name;
      if (data.status !== undefined) mapped.status = data.status;
      if (data.budget !== undefined) mapped.budget = data.budget;
      if (data.spent !== undefined) mapped.spent = data.spent;
      if (data.deadline !== undefined) mapped.deadline = data.deadline;
      if (data.description !== undefined) mapped.description = data.description;
      if (data.address !== undefined) mapped.address = data.address;
      if (data.clientId !== undefined) mapped.client_id = data.clientId;
      if (data.startDate !== undefined) mapped.start_date = data.startDate;
      if (data.cep !== undefined) mapped.cep = data.cep || null;
      if (data.city !== undefined) mapped.city = data.city || null;
      if (data.state !== undefined) mapped.state = data.state || null;
      if (data.neighborhood !== undefined) mapped.neighborhood = data.neighborhood || null;
      if (data.latitude !== undefined) mapped.latitude = data.latitude ?? null;
      if (data.longitude !== undefined) mapped.longitude = data.longitude ?? null;
      const { error } = await supabase.from('projects').update(mapped as any).eq('id', id);
      if (error) throw error;
      return { id, ...data };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['projects'] });
      return optimistic<Project>(qc, ['projects'], (old) =>
        old.map((p) => p.id === vars.id ? { ...p, ...vars } : p)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['projects'], ctx);
      toast.error('Erro ao atualizar projeto');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['projects'] }),
    onSuccess: () => toast.success('Projeto atualizado'),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('costs').update({ deleted_at: new Date().toISOString() }).eq('project_id', id);
      await supabase.from('calls').update({ deleted_at: new Date().toISOString() }).eq('project_id', id);
      await supabase.from('documents').update({ deleted_at: new Date().toISOString() }).eq('project_id', id);
      const { data: projectUpdates } = await supabase.from('updates').select('id').eq('project_id', id);
      if (projectUpdates && projectUpdates.length > 0) {
        await supabase.from('comments').update({ deleted_at: new Date().toISOString() }).in('update_id', projectUpdates.map(u => u.id));
      }
      await supabase.from('updates').update({ deleted_at: new Date().toISOString() }).eq('project_id', id);
      await supabase.from('checklist_items').update({ deleted_at: new Date().toISOString() }).in('stage_id',
        (await supabase.from('stages').select('id').eq('project_id', id)).data?.map(s => s.id) || []
      );
      await supabase.from('stages').update({ deleted_at: new Date().toISOString() }).eq('project_id', id);
      const { error } = await supabase.from('projects').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      return id;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['projects'] });
      return optimistic<Project>(qc, ['projects'], (old) => old.filter((p) => p.id !== id));
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['projects'], ctx);
      toast.error('Erro ao excluir projeto');
    },
    onSettled: () => {
      for (const key of ['projects', 'stages', 'costs', 'calls', 'documents', 'updates', 'comments']) {
        qc.invalidateQueries({ queryKey: [key] });
      }
    },
    onSuccess: () => toast.success('Projeto excluído'),
  });
}

export function useAddStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      projectId: string; name: string; leaderId: string;
      startDate: string; endDate: string; order: number;
    }) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('stages').insert({
        id, project_id: data.projectId, name: data.name,
        order: data.order, status: 'pending', leader_id: data.leaderId,
        member_ids: [], start_date: data.startDate, end_date: data.endDate, progress: 0,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['stages'] });
      const newStage: Stage = {
        id: crypto.randomUUID(),
        projectId: vars.projectId,
        name: vars.name,
        order: vars.order,
        status: 'pending',
        leaderId: vars.leaderId,
        memberIds: [],
        startDate: vars.startDate,
        endDate: vars.endDate,
        progress: 0,
      };
      return optimistic<Stage>(qc, ['stages'], (old) => [...old, newStage]);
    },
    onError: (err: any, _vars: any, ctx: any) => {
      rollback(qc, ['stages'], ctx);
      console.error('useAddStage error:', err);
      const msg = err?.message?.includes('foreign key')
        ? 'Responsável não encontrado. Adicione o membro na página de Equipe primeiro.'
        : (err?.message || 'Erro ao criar etapa');
      toast.error(msg);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['stages'] }),
    onSuccess: () => toast.success('Etapa criada'),
  });
}

export function useUpdateStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: {
      id: string; name?: string; leaderId?: string;
      startDate?: string; endDate?: string; order?: number;
    }) => {
      const mapped: Record<string, any> = {};
      if (data.name !== undefined) mapped.name = data.name;
      if (data.leaderId !== undefined) mapped.leader_id = data.leaderId;
      if (data.startDate !== undefined) mapped.start_date = data.startDate;
      if (data.endDate !== undefined) mapped.end_date = data.endDate;
      if (data.order !== undefined) mapped.order = data.order;
      const { error } = await supabase.from('stages').update(mapped as any).eq('id', id);
      if (error) throw error;
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['stages'] });
      return optimistic<Stage>(qc, ['stages'], (old) =>
        old.map((s) => s.id === vars.id ? { ...s, ...vars } : s)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['stages'], ctx);
      toast.error('Erro ao atualizar etapa');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['stages'] }),
    onSuccess: () => toast.success('Etapa atualizada'),
  });
}

export function useDeleteStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('checklist_items').update({ deleted_at: new Date().toISOString() }).eq('stage_id', id);
      const { error } = await supabase.from('stages').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      return id;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['stages'] });
      return optimistic<Stage>(qc, ['stages'], (old) => old.filter((s) => s.id !== id));
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['stages'], ctx);
      toast.error('Erro ao excluir etapa');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['stages'] });
      qc.invalidateQueries({ queryKey: ['checklist_items'] });
    },
    onSuccess: () => toast.success('Etapa excluída'),
  });
}

export function useUpdateStageStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ stageId, status }: { stageId: string; status: Stage['status'] }) => {
      const { error } = await supabase.from('stages').update({ status }).eq('id', stageId);
      if (error) throw error;
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['stages'] });
      return optimistic<Stage>(qc, ['stages'], (old) =>
        old.map((s) => s.id === vars.stageId ? { ...s, status: vars.status } : s)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['stages'], ctx);
      toast.error('Erro ao atualizar etapa');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['stages'] }),
  });
}

export function useAddTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<TeamMember, 'id'>) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('team_members').insert({
        id, name: data.name, role: data.role, email: data.email, avatar: data.avatar || null,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team_members'] });
      toast.success('Membro adicionado');
    },
    onError: (err: any) => {
      const desc = formatSupabaseError('useAddTeamMember', err);
      toast.error('Erro ao adicionar membro', { description: desc });
    },
  });
}

export function useUpdateTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: TeamMember) => {
      const { error } = await supabase.from('team_members').update({
        name: data.name, role: data.role, email: data.email, avatar: data.avatar || null,
      }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team_members'] });
      toast.success('Membro atualizado');
    },
    onError: (err: any) => {
      const desc = formatSupabaseError('useUpdateTeamMember', err);
      toast.error('Erro ao atualizar membro', { description: desc });
    },
  });
}

export function useDeleteTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, successorId }: { id: string; successorId?: string }) => {
      // Offboarding inteligente: transfere etapas se houver sucessor
      if (successorId) {
        // Pega as etapas lideradas pelo ex-membro
        const { data: stages } = await supabase.from('stages').select('id').eq('leader_id', id);
        if (stages && stages.length > 0) {
          // Faz update do leader_id para o sucessor
          const { error: updateErr } = await supabase
            .from('stages')
            .update({ leader_id: successorId })
            .eq('leader_id', id);
          if (updateErr) throw updateErr;
        }
      }

      const { error, data } = await supabase
        .from('team_members')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Não foi possível remover: membro não encontrado ou sem permissão.');
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team_members'] });
      qc.invalidateQueries({ queryKey: ['stages'] });
      toast.success('Offboarding realizado e membro removido');
    },
    onError: (err: any) => {
      const desc = formatSupabaseError('useDeleteTeamMember', err);
      if (err?.message?.includes('foreign key') || err?.code === '23503') {
        toast.error('Não é possível remover. Reatribua as obras usando a seleção de sucessor.', { description: desc });
      } else {
        toast.error('Erro ao remover membro', { description: desc });
      }
    },
  });
}
