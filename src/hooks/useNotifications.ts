import { useEffect, useCallback, useRef } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { playNotificationSound } from '@/lib/notificationSound';

export interface DbNotification {
  id: string;
  user_id: string;
  type: string;
  priority: string;
  title: string;
  body: string;
  deep_link: string | null;
  project_id: string | null;
  read: boolean;
  created_at: string;
  metadata: Record<string, unknown>;
}

export function useNotifications(userId: string | null) {
  const queryClient = useQueryClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const subscribedRef = useRef(false);

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['db-notifications', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('notifications')
        .select('id, user_id, type, priority, title, body, deep_link, project_id, read, created_at, metadata')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []) as unknown as DbNotification[];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

  // Realtime subscription for new notifications
  useEffect(() => {
    if (!userId) return;

    // Cleanup any existing channel first
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
      subscribedRef.current = false;
    }

    const channelName = `notif-${userId}-${Math.random().toString(36).slice(2, 8)}`;

    const handleInsert = (payload: any) => {
      const newNotif = payload.new as unknown as DbNotification;
      queryClient.setQueryData<DbNotification[]>(
        ['db-notifications', userId],
        (old = []) => [newNotif, ...old].slice(0, 50)
      );
      if (newNotif.priority === 'high' || newNotif.priority === 'critical') {
        playNotificationSound();
      }
    };

    const handleUpdate = (payload: any) => {
      const updated = payload.new as unknown as DbNotification;
      queryClient.setQueryData<DbNotification[]>(
        ['db-notifications', userId],
        (old = []) => old.map((n) => (n.id === updated.id ? updated : n))
      );
    };

    const channel = supabase.channel(channelName);

    channel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, handleInsert)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, handleUpdate)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          subscribedRef.current = true;
        }
      });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
        subscribedRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const markReadMutation = useMutation({
    mutationFn: async (notifId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true } as any)
        .eq('id', notifId);
      if (error) throw error;
    },
    onMutate: async (notifId) => {
      queryClient.setQueryData<DbNotification[]>(
        ['db-notifications', userId],
        (old = []) => old.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      const { error } = await supabase
        .from('notifications')
        .update({ read: true } as any)
        .eq('user_id', userId)
        .eq('read', false);
      if (error) throw error;
    },
    onMutate: async () => {
      queryClient.setQueryData<DbNotification[]>(
        ['db-notifications', userId],
        (old = []) => old.map((n) => ({ ...n, read: true }))
      );
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead: useCallback((id: string) => markReadMutation.mutate(id), [markReadMutation]),
    markAllAsRead: useCallback(() => markAllReadMutation.mutate(), [markAllReadMutation]),
  };
}
