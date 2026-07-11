import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Installment {
  id: string;
  project_id: string;
  description: string;
  amount: number;
  due_date: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  order: number;
  blocks_production: boolean;
  blocks_delivery: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  installment_id: string;
  project_id: string;
  amount: number;
  date: string;
  proof_url?: string | null;
  receipt_url?: string | null;
  method?: string | null;
  notes: string | null;
  registered_by?: string | null;
  created_at: string;
  updated_at?: string;
}

export function useInstallments(projectId: string) {
  return useQuery({
    queryKey: ['installments', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('installments')
        .select('id, project_id, description, amount, due_date, status, order, blocks_production, blocks_delivery, notes, created_at, updated_at')
        .is('deleted_at', null)
        .eq('project_id', projectId)
        .order('order', { ascending: true });
      if (error) throw error;
      return (data || []) as Installment[];
    },
    enabled: !!projectId,
  });
}

export function usePayments(projectId: string) {
  return useQuery({
    queryKey: ['payments', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('id, installment_id, project_id, amount, date, method, notes, receipt_url, created_at, updated_at')
        .eq('project_id', projectId)
        .order('date', { ascending: false });
      if (error) throw error;
      return (data || []) as Payment[];
    },
    enabled: !!projectId,
  });
}

export function useAddInstallment() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: Omit<Installment, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase.from('installments').insert(data as any);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['installments', vars.project_id] });
      toast({ title: 'Parcela adicionada' });
    },
    onError: () => toast({ title: 'Erro ao adicionar parcela', variant: 'destructive' }),
  });
}

export function useUpdateInstallment() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, projectId, ...data }: { id: string; projectId: string; [key: string]: any }) => {
      const { error } = await supabase.from('installments').update(data as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['installments', vars.projectId] });
      toast({ title: 'Parcela atualizada' });
    },
    onError: () => toast({ title: 'Erro ao atualizar parcela', variant: 'destructive' }),
  });
}

export function useDeleteInstallment() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, projectId }: { id: string; projectId: string }) => {
      // Parcelas são soft-delete only: uma trigger de banco ("Batman Mode") bloqueia
      // qualquer DELETE físico nesta tabela, então não há fallback possível aqui.
      const { error, data } = await supabase
        .from('installments')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Não foi possível remover: registro não encontrado ou sem permissão.');
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['installments', vars.projectId] });
      toast({ title: 'Parcela removida' });
    },
    onError: (err: any) => {
      console.error('Erro detalhado ao remover parcela:', err);
      toast({ title: 'Erro ao remover parcela', description: err?.message, variant: 'destructive' });
    },
  });
}

export function useAddPayment() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: Omit<Payment, 'id' | 'created_at'>) => {
      const { error } = await supabase.from('payments').insert(data as any);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['payments', vars.project_id] });
      qc.invalidateQueries({ queryKey: ['installments', vars.project_id] });
      toast({ title: 'Pagamento registrado' });
    },
    onError: () => toast({ title: 'Erro ao registrar pagamento', variant: 'destructive' }),
  });
}
