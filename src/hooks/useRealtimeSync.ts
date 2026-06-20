import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/**
 * Subscribes to Realtime changes on key tables.
 * On any INSERT/UPDATE/DELETE, invalidates the corresponding React Query cache
 * so the UI refreshes automatically.
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleSyncToast = (payload: any, entityName: string) => {
      // Only notify on INSERT or UPDATE to avoid noise on DELETE
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        toast.info(`${entityName} atualizado(a)`, {
          description: 'Sincronizado em tempo real via HUB.',
          duration: 3000,
        });
      }
    };

    const channel = supabase
      .channel('realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['projects'] });
          handleSyncToast(payload, 'Projeto');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stages' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['stages'] });
          handleSyncToast(payload, 'Etapa');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clients' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['clients'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'costs' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['costs'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'updates' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['updates'] });
          if (payload.eventType === 'INSERT') {
            toast.success('Nova atualização na linha do tempo!', { duration: 4000 });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'comments' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['comments'] });
          if (payload.eventType === 'INSERT') {
            toast.message('Novo comentário adicionado', { description: 'Sincronizado em tempo real.' });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'approvals' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['approvals'] });
          queryClient.invalidateQueries({ queryKey: ['approvals-pending-count'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'installments' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['installments'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payments' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['payments'] });
          queryClient.invalidateQueries({ queryKey: ['installments'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['messages'] });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          queryClient.invalidateQueries({ queryKey: ['chat-unread'] });
          if (payload.eventType === 'INSERT') {
            toast.info('Nova mensagem recebida');
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'project_photos' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['project-photos'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
