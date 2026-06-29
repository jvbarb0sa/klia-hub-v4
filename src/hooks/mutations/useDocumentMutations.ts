import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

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
