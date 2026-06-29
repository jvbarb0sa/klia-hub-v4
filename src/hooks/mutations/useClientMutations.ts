import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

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
