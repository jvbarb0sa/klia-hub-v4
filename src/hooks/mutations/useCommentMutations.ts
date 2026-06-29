import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, Project, Call, Comment, Cost, Stage, ProjectDocument, TeamMember } from '@/types';
import { toast } from 'sonner';
import { optimistic, rollback } from './helpers';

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
