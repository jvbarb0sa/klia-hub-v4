import { useRef, useEffect, useCallback, useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatMessage, formatMessageDate, formatMessageTime } from '@/hooks/useChatData';
import { useThreadReplies } from '@/hooks/useThreadData';
import { MessageBubble, MessageReaction } from './MessageBubble';
import { DateSeparator } from './DateSeparator';
import { ChatInput } from './ChatInput';
import { UserAvatar } from '@/components/UserAvatar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Loader2, MessageSquare, X } from 'lucide-react';

interface ThreadPanelProps {
  parentMessage: ChatMessage;
  conversationId: string;
  currentUserId: string;
  currentUserName?: string;
  onClose: () => void;
  onSendFile: (file: File, caption?: string) => void;
  onSendAudio?: (blob: Blob) => void;
}

export function ThreadPanel({ parentMessage, conversationId, currentUserId, currentUserName, onClose, onSendFile, onSendAudio }: ThreadPanelProps) {
  const { replies, loading } = useThreadReplies(parentMessage.id);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [reactions, setReactions] = useState<Record<string, MessageReaction[]>>({});

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [replies.length]);

  // Fetch reactions for thread messages
  useEffect(() => {
    const allIds = [parentMessage.id, ...replies.map(r => r.id)];
    if (allIds.length === 0) return;
    (async () => {
      const { data } = await supabase.from('message_reactions').select('message_id, emoji, user_id').in('message_id', allIds);
      if (!data) return;
      const map: Record<string, MessageReaction[]> = {};
      for (const r of data) {
        if (!map[r.message_id]) map[r.message_id] = [];
        const existing = map[r.message_id].find(x => x.emoji === r.emoji);
        if (existing) { existing.count++; if (r.user_id === currentUserId) existing.reacted = true; }
        else map[r.message_id].push({ emoji: r.emoji, count: 1, reacted: r.user_id === currentUserId });
      }
      setReactions(map);
    })();
  }, [parentMessage.id, replies, currentUserId]);

  const handleReact = useCallback(async (messageId: string, emoji: string) => {
    const { data: existing } = await supabase.from('message_reactions').select('id').eq('message_id', messageId).eq('user_id', currentUserId).eq('emoji', emoji).maybeSingle();
    if (existing) await supabase.from('message_reactions').update({ deleted_at: new Date().toISOString() } as any).eq('id', existing.id);
    else await supabase.from('message_reactions').insert({ message_id: messageId, user_id: currentUserId, emoji });
  }, [currentUserId]);

  const handleSendReply = useCallback(async (content: string) => {
    if (!content.trim()) return;
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: currentUserId,
      type: 'text',
      content: content.trim(),
      reply_to_id: parentMessage.id,
    });
    if (error) toast({ title: 'Erro ao responder', description: error.message, variant: 'destructive' });
  }, [conversationId, currentUserId, parentMessage.id]);

  const handleEdit = useCallback(async (messageId: string, newContent: string) => {
    await supabase.from('messages').update({ content: newContent, updated_at: new Date().toISOString() }).eq('id', messageId).eq('sender_id', currentUserId);
  }, [currentUserId]);

  const handleDelete = useCallback(async (messageId: string) => {
    await supabase.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', messageId).eq('sender_id', currentUserId);
  }, [currentUserId]);

  const parentTime = formatMessageTime(parentMessage.createdAt);

  // Group replies by date
  const groupedReplies: { date: string; messages: ChatMessage[] }[] = [];
  let currentDate = '';
  for (const msg of replies) {
    const msgDate = new Date(msg.createdAt).toDateString();
    if (msgDate !== currentDate) { currentDate = msgDate; groupedReplies.push({ date: msg.createdAt, messages: [msg] }); }
    else { groupedReplies[groupedReplies.length - 1].messages.push(msg); }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="flex flex-col h-full border-l border-border bg-background"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 shrink-0 border-b border-border"
          style={{ height: '56px', background: 'hsl(var(--background) / 0.95)', backdropFilter: 'blur(12px)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #122044, #1c3366)' }}>
              <MessageSquare className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-foreground">Thread</h3>
              <p className="text-[11px] text-muted-foreground">
                {replies.length} {replies.length === 1 ? 'resposta' : 'respostas'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages area */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-4 py-4">
            {/* Parent message (always shown at top) */}
            <div className="pb-3 mb-3" style={{ borderBottom: '1px solid hsl(var(--border))' }}>
              <div className="flex items-start gap-2.5">
                <UserAvatar
                  avatarUrl={parentMessage.senderAvatar}
                  name={parentMessage.senderName}
                  className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full flex-shrink-0 mt-0.5"
                  initialsClassName="text-[10px]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[13px] font-semibold text-foreground">{parentMessage.senderName}</span>
                    <span className="text-[11px] text-muted-foreground">{parentTime}</span>
                  </div>
                  {parentMessage.type === 'text' && (
                    <p className="text-[14px] text-foreground mt-0.5 whitespace-pre-wrap break-words" style={{ lineHeight: '1.5' }}>
                      {parentMessage.content}
                    </p>
                  )}
                  {parentMessage.type === 'image' && parentMessage.fileUrl && (
                    <img src={parentMessage.fileUrl} alt="" className="mt-1.5 rounded-lg max-w-[200px]" />
                  )}
                  {(parentMessage.type === 'pdf' || parentMessage.type === 'file') && (
                    <p className="text-[13px] text-muted-foreground mt-0.5">📎 {parentMessage.fileName}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 ml-10">
                <span className="text-[12px] font-semibold" style={{ color: '#007aff' }}>
                  {replies.length} {replies.length === 1 ? 'resposta' : 'respostas'}
                </span>
              </div>
            </div>

            {/* Replies */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              groupedReplies.map(group => (
                <div key={group.date}>
                  <DateSeparator label={formatMessageDate(group.date)} />
                  {group.messages.map((msg, idx) => {
                    const prev = idx > 0 ? group.messages[idx - 1] : null;
                    const isConsecutive = prev?.senderId === msg.senderId;
                    return (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        showSender={true}
                        isConsecutive={isConsecutive}
                        currentUserId={currentUserId}
                        reactions={reactions[msg.id]}
                        onReact={handleReact}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    );
                  })}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <ChatInput
          onSend={handleSendReply}
          onSendFile={onSendFile}
          onSendAudio={onSendAudio}
          conversationId={conversationId}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
        />
      </motion.div>
    </AnimatePresence>
  );
}
