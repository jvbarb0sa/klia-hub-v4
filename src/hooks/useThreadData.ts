import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage, formatMessageTime, formatMessageDate } from '@/hooks/useChatData';
import { useAuth } from '@/components/AuthProvider';

export interface ThreadInfo {
  parentId: string;
  replyCount: number;
  lastReplyAt: string;
  participants: { id: string; name: string; avatar: string | null }[];
}

export function useThreadReplies(parentMessageId: string | null) {
  const { user } = useAuth();
  const [replies, setReplies] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const profileCache = useRef<Record<string, { name: string; avatar: string | null }>>({});

  const fetchReplies = useCallback(async () => {
    if (!parentMessageId) { setReplies([]); return; }
    setLoading(true);

    const { data, error } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, type, content, file_url, file_name, file_size, reply_to_id, is_pinned, updated_at, created_at')
      .eq('reply_to_id', parentMessageId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true });

    if (error || !data) { setReplies([]); setLoading(false); return; }

    const senderIds = [...new Set(data.map(m => m.sender_id).filter(Boolean))] as string[];
    await Promise.all(
      senderIds
        .filter(sid => !profileCache.current[sid])
        .map(async sid => {
          const { data: p } = await supabase.from('profiles').select('full_name, avatar_url').eq('id', sid).maybeSingle();
          profileCache.current[sid] = { name: p?.full_name || 'Usuário', avatar: p?.avatar_url || null };
        })
    );

    const msgIds = data.map(m => m.id);
    const { data: reads } = msgIds.length > 0
      ? await supabase.from('message_reads').select('message_id, user_id').in('message_id', msgIds)
      : { data: [] };

    const readMap: Record<string, string[]> = {};
    for (const r of reads || []) {
      if (!readMap[r.message_id]) readMap[r.message_id] = [];
      readMap[r.message_id].push(r.user_id);
    }

    setReplies(data.map(m => {
      const profile = m.sender_id ? profileCache.current[m.sender_id] : null;
      return {
        id: m.id, conversationId: m.conversation_id, senderId: m.sender_id,
        senderName: profile?.name || 'Sistema', senderAvatar: profile?.avatar || null,
        type: m.type, content: m.content, fileUrl: m.file_url, fileName: m.file_name,
        fileSize: m.file_size, createdAt: m.created_at, readBy: readMap[m.id] || (m.sender_id ? [m.sender_id] : []),
        replyToId: m.reply_to_id || null, isPinned: m.is_pinned || false, updatedAt: m.updated_at || null,
      };
    }));
    setLoading(false);
  }, [parentMessageId]);

  useEffect(() => { fetchReplies(); }, [fetchReplies]);

  // Realtime for thread replies
  useEffect(() => {
    if (!parentMessageId) return;
    const channel = supabase
      .channel(`thread-${parentMessageId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `reply_to_id=eq.${parentMessageId}` }, () => fetchReplies())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [parentMessageId, fetchReplies]);

  return { replies, loading, refetch: fetchReplies };
}

export function useThreadInfoMap(messages: ChatMessage[]) {
  const [threadInfos, setThreadInfos] = useState<Record<string, ThreadInfo>>({});

  const topLevelIds = useMemo(() => messages.filter(m => !m.replyToId && m.type !== 'system').map(m => m.id), [messages]);

  useEffect(() => {
    if (topLevelIds.length === 0) { setThreadInfos({}); return; }

    (async () => {
      // Get all replies for top-level messages
      const { data } = await supabase
        .from('messages')
        .select('id, reply_to_id, sender_id, created_at')
        .in('reply_to_id', topLevelIds)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });

      if (!data || data.length === 0) { setThreadInfos({}); return; }

      // Collect unique sender IDs for participant info
      const senderIds = [...new Set(data.map(d => d.sender_id).filter(Boolean))] as string[];
      const profiles: Record<string, { name: string; avatar: string | null }> = {};
      if (senderIds.length > 0) {
        const { data: pData } = await supabase.from('profiles').select('id, full_name, avatar_url').in('id', senderIds);
        for (const p of pData || []) {
          profiles[p.id] = { name: p.full_name, avatar: p.avatar_url };
        }
      }

      const map: Record<string, ThreadInfo> = {};
      for (const reply of data) {
        const pid = reply.reply_to_id!;
        if (!map[pid]) {
          map[pid] = { parentId: pid, replyCount: 0, lastReplyAt: reply.created_at, participants: [] };
        }
        map[pid].replyCount++;
        if (reply.created_at > map[pid].lastReplyAt) map[pid].lastReplyAt = reply.created_at;
        if (reply.sender_id && !map[pid].participants.find(p => p.id === reply.sender_id)) {
          const prof = profiles[reply.sender_id];
          map[pid].participants.push({ id: reply.sender_id, name: prof?.name || 'Usuário', avatar: prof?.avatar || null });
        }
      }

      setThreadInfos(map);
    })();
  }, [topLevelIds, messages]);

  return threadInfos;
}
