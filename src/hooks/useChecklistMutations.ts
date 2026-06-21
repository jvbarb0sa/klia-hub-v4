import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function useAddChecklistItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { stageId: string; label: string; order: number }) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from('checklist_items').insert({
        id, stage_id: data.stageId, label: data.label, order: data.order, completed: false,
      });
      if (error) throw error;
      return { id, ...data };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stages'] });
      toast.success('Item adicionado');
    },
    onError: () => toast.error('Erro ao adicionar item'),
  });
}

export function useDeleteChecklistItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('checklist_items').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stages'] });
      toast.success('Item removido');
    },
    onError: () => toast.error('Erro ao remover item'),
  });
}
