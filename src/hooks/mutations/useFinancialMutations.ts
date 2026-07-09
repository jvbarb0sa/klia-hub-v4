import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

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

export function useDeleteCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // Custos são soft-delete only: uma trigger de banco ("Batman Mode") bloqueia
      // qualquer DELETE físico nesta tabela, então não há fallback possível aqui.
      const { error, data } = await supabase
        .from('costs')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Não foi possível excluir: registro não encontrado ou sem permissão.');
      }
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['costs'] });
      return optimistic<Cost>(qc, ['costs'], (old) => old.filter((c) => c.id !== id));
    },
    onError: (err: any, _vars, ctx) => {
      console.error('Erro detalhado ao excluir custo:', err);
      rollback(qc, ['costs'], ctx);
      toast.error('Erro ao excluir custo', { description: err?.message });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['costs'] }),
    onSuccess: () => toast.success('Custo excluído'),
  });
}
