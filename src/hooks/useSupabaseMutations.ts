import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';

// --- helpers ---
type Ctx<T> = { previous: T | undefined };

function optimistic<T>(qc: ReturnType<typeof useQueryClient>, key: string[], updater: (old: T[]) => T[]) {
  const previous = qc.getQueryData<T[]>(key);
  qc.setQueryData<T[]>(key, (old) => updater(old ?? []));
  return { previous };
}

function rollback<T>(qc: ReturnType<typeof useQueryClient>, key: string[], ctx: Ctx<T[]> | undefined) {
  if (ctx?.previous) qc.setQueryData(key, ctx.previous);
}

// ─── useAddProject ───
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

// ─── useAddClient ───
export function useAddClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; company: string; cnpj?: string; email: string; phone?: string }) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('clients').insert({
        id, name: data.name, company: data.company,
        cnpj: data.cnpj || null, email: data.email, phone: data.phone || null,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      toast.success('Empresa criada com sucesso');
    },
    onError: (err: any) => {
      console.error('useAddClient error:', err);
      toast.error('Erro ao criar empresa. Tente novamente.');
    },
  });
}

// ─── useUpdateClient ───
export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; company?: string; cnpj?: string; email?: string; phone?: string; logo_url?: string | null }) => {
      const mapped: Record<string, any> = {};
      if (data.name !== undefined) mapped.name = data.name;
      if (data.company !== undefined) mapped.company = data.company;
      if (data.cnpj !== undefined) mapped.cnpj = data.cnpj || null;
      if (data.email !== undefined) mapped.email = data.email;
      if (data.phone !== undefined) mapped.phone = data.phone || null;
      if (data.logo_url !== undefined) mapped.logo_url = data.logo_url;
      const { error } = await supabase.from('clients').update(mapped as any).eq('id', id);
      if (error) throw error;
      return { id, ...data };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['clients'] });
      const { logo_url, ...rest } = vars;
      const mapped = { ...rest, ...(logo_url !== undefined ? { logoUrl: logo_url } : {}) };
      return optimistic<Client>(qc, ['clients'], (old) =>
        old.map((c) => c.id === vars.id ? { ...c, ...mapped } : c)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['clients'], ctx);
      toast.error('Erro ao atualizar empresa');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['clients'] }),
    onSuccess: () => toast.success('Empresa atualizada'),
  });
}

// ─── useDeleteClient ───
export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('clients').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      return id;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['clients'] });
      return optimistic<Client>(qc, ['clients'], (old) => old.filter((c) => c.id !== id));
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['clients'], ctx);
      toast.error('Erro ao excluir empresa');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['clients'] }),
    onSuccess: () => toast.success('Empresa excluída'),
  });
}

// ─── useUpdateProject ───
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

// ─── useDeleteProject ───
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

// ─── useAddCall ───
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

// ─── useAddComment ───
export function useAddComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { updateId: string; content: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
      const authorName = profile?.full_name || user.email || 'Usuário';

      const id = crypto.randomUUID();
      const { error } = await supabase.from('comments').insert({
        id, update_id: data.updateId, content: data.content,
        author_id: user.id, author_name: authorName,
      });
      if (error) throw error;
      return { id, authorId: user.id, authorName };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['comments'] });
      const optimisticComment: Comment = {
        id: `temp-${Date.now()}`,
        updateId: vars.updateId,
        content: vars.content,
        authorId: 'pending',
        authorName: 'Você',
        createdAt: new Date().toISOString(),
      };
      return optimistic<Comment>(qc, ['comments'], (old) => [...old, optimisticComment]);
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['comments'], ctx);
      toast.error('Erro ao adicionar comentário');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['comments'] }),
  });
}

// ─── useAddStage ───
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

// ─── useAddCost ───
export function useAddCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      projectId: string; description: string; amount: number;
      category: Cost['category']; date: string; status: Cost['status'];
      vendor?: string; stageId?: string;
    }) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('costs').insert({
        id, project_id: data.projectId, description: data.description,
        amount: data.amount, category: data.category, date: data.date,
        status: data.status, vendor: data.vendor || null, stage_id: data.stageId || null,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['costs'] });
      const newCost: Cost = {
        id: crypto.randomUUID(),
        projectId: vars.projectId,
        description: vars.description,
        amount: vars.amount,
        category: vars.category,
        date: vars.date,
        status: vars.status,
        vendor: vars.vendor,
        stageId: vars.stageId,
      };
      return optimistic<Cost>(qc, ['costs'], (old) => [...old, newCost]);
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['costs'], ctx);
      toast.error('Erro ao adicionar custo');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['costs'] }),
    onSuccess: () => toast.success('Custo adicionado'),
  });
}

// ─── useUpdateCostStatus ───
export function useUpdateCostStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ costId, status }: { costId: string; status: Cost['status'] }) => {
      const { error } = await supabase.from('costs').update({ status }).eq('id', costId);
      if (error) throw error;
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['costs'] });
      return optimistic<Cost>(qc, ['costs'], (old) =>
        old.map((c) => c.id === vars.costId ? { ...c, status: vars.status } : c)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['costs'], ctx);
      toast.error('Erro ao atualizar status do custo');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['costs'] }),
    onSuccess: () => toast.success('Status atualizado'),
  });
}

// ─── useUpdateCost ───
export function useUpdateCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: {
      id: string; description?: string; amount?: number; category?: Cost['category'];
      date?: string; status?: Cost['status']; vendor?: string;
    }) => {
      const mapped: Record<string, any> = {};
      if (data.description !== undefined) mapped.description = data.description;
      if (data.amount !== undefined) mapped.amount = data.amount;
      if (data.category !== undefined) mapped.category = data.category;
      if (data.date !== undefined) mapped.date = data.date;
      if (data.status !== undefined) mapped.status = data.status;
      if (data.vendor !== undefined) mapped.vendor = data.vendor || null;
      const { error } = await supabase.from('costs').update(mapped as any).eq('id', id);
      if (error) throw error;
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['costs'] });
      return optimistic<Cost>(qc, ['costs'], (old) =>
        old.map((c) => c.id === vars.id ? { ...c, ...vars } : c)
      );
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['costs'], ctx);
      toast.error('Erro ao atualizar custo');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['costs'] }),
    onSuccess: () => toast.success('Custo atualizado'),
  });
}

// ─── useDeleteCost ───
export function useDeleteCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('costs').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['costs'] });
      return optimistic<Cost>(qc, ['costs'], (old) => old.filter((c) => c.id !== id));
    },
    onError: (_err, _vars, ctx) => {
      rollback(qc, ['costs'], ctx);
      toast.error('Erro ao excluir custo');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['costs'] }),
    onSuccess: () => toast.success('Custo excluído'),
  });
}

// ─── useUpdateStage ───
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

// ─── useDeleteStage ───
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

// ─── useAddTeamMember ───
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
      console.error('useAddTeamMember error:', err);
      toast.error(err?.message || 'Erro ao adicionar membro');
    },
  });
}

// ─── useUpdateTeamMember ───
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
    onError: () => toast.error('Erro ao atualizar membro'),
  });
}

// ─── useDeleteTeamMember ───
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

      const { error } = await supabase.from('team_members').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team_members'] });
      qc.invalidateQueries({ queryKey: ['stages'] });
      toast.success('Offboarding realizado e membro removido');
    },
    onError: (err: any) => {
      console.error('useDeleteTeamMember error:', err);
      if (err?.message?.includes('foreign key') || err?.code === '23503') {
        toast.error('Não é possível remover. Reatribua as obras usando a seleção de sucessor.');
      } else {
        toast.error('Erro ao remover membro');
      }
    },
  });
}

// ─── useAddDocument ───
export function useAddDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      projectId: string; name: string; type: ProjectDocument['type']; file: File;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const id = crypto.randomUUID();
      const ext = data.file.name.split('.').pop() || 'bin';
      const storagePath = `${data.projectId}/${id}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('company-assets')
        .upload(storagePath, data.file, { upsert: true });
      if (uploadErr) throw uploadErr;

      // [SIGNED URLs] Usamos um prefixo 'private:' para sinalizar à interface que 
      // este documento precisa ter sua URL assinada dinamicamente (createSignedUrl)
      const privateUrlPath = `private:${storagePath}`;

      const size = data.file.size < 1024 * 1024
        ? `${(data.file.size / 1024).toFixed(0)} KB`
        : `${(data.file.size / (1024 * 1024)).toFixed(1)} MB`;

      const { error } = await supabase.from('documents').insert({
        id, project_id: data.projectId, name: data.name, type: data.type,
        url: privateUrlPath, size, uploaded_by: user.id,
        uploaded_at: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Documento enviado');
    },
    onError: () => toast.error('Erro ao enviar documento'),
  });
}

// ─── useDeleteDocument ───
export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (doc: { id: string; url: string; name?: string; type?: string; projectId?: string }) => {
      // Get current user for audit log
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      // [SOFT DELETE]: Arquivo não será mais excluído do Storage fisicamente pelo frontend para preservar lixeira (retenção de dados).
      // A lógica anterior de remover o arquivo físico (.remove([path])) foi desabilitada.

      // Insert audit log before soft-deleting the document
      try {
        await supabase.from('audit_logs').insert({
          user_id: user.id,
          action: 'SOFT_DELETE',
          table_name: 'documents',
          record_id: doc.id,
          old_value: {
            name: doc.name || 'Documento',
            type: doc.type || 'other',
            project_id: doc.projectId || null,
            url: doc.url,
          },
          new_value: { status: 'moved_to_trash' },
        });
      } catch (auditErr) {
        // Don't block deletion if audit log fails
        console.warn('Failed to create audit log:', auditErr);
      }

      // Realizamos um soft delete alterando a coluna deleted_at no banco
      const { error } = await supabase.from('documents').update({ deleted_at: new Date().toISOString() }).eq('id', doc.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Documento excluído');
    },
    onError: () => toast.error('Erro ao excluir documento'),
  });
}
