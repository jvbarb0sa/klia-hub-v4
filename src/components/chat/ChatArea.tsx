import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatConversation, ChatMessage, formatMessageDate } from '@/hooks/useChatData';
import { MessageBubble, MessageReaction } from './MessageBubble';
import { DateSeparator } from './DateSeparator';
import { ChatInput } from './ChatInput';
import { ChatEmptyState } from './ChatEmptyState';
import { ThreadPanel } from './ThreadPanel';
import { UserAvatar } from '@/components/UserAvatar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useThreadInfoMap } from '@/hooks/useThreadData';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AtSign, ChevronDown, ChevronRight, ChevronUp, HardHat, Search, Pin, Loader2, Users, X, Upload, Download } from 'lucide-react';
import { exportChatToPdf } from '@/lib/exportChatPdf';

interface ChatAreaProps {
  conversation: ChatConversation;
  messages: ChatMessage[];
  onToggleInfo: () => void;
  onSendMessage: (content: string, replyToId?: string) => void;
  onSendFile: (file: File, caption?: string) => void;
  onSendAudio?: (blob: Blob) => void;
  onCommand?: (command: 'resumo', signal: { setBusy: (v: boolean) => void }) => void | Promise<void>;
  currentUserId: string;
  currentUserName?: string;
  loading?: boolean;
}

export function ChatArea({ conversation, messages, onToggleInfo, onSendMessage, onSendFile, onSendAudio, onCommand, currentUserId, currentUserName, loading }: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [reactions, setReactions] = useState<Record<string, MessageReaction[]>>({});
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [threadMessage, setThreadMessage] = useState<ChatMessage | null>(null);
  const [readByProfiles, setReadByProfiles] = useState<Record<string, { name: string; avatar: string | null }>>({});
  const [dragActive, setDragActive] = useState(false);
  const messageIdsRef = useRef<string[]>([]);

  // Filter: only show top-level messages (no reply_to_id) in the main view
  const topLevelMessages = useMemo(() => messages.filter(m => !m.replyToId), [messages]);
  const threadInfoMap = useThreadInfoMap(messages);

  // Fetch profiles for readBy user IDs
  useEffect(() => {
    const allReaderIds = [...new Set(messages.flatMap(m => m.readBy).filter(id => id !== currentUserId && !readByProfiles[id]))];
    if (allReaderIds.length === 0) return;
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', allReaderIds).then(({ data }) => {
      if (!data) return;
      setReadByProfiles(prev => {
        const next = { ...prev };
        for (const p of data) next[p.id] = { name: p.full_name, avatar: p.avatar_url };
        return next;
      });
    });
  }, [messages, currentUserId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);
  useEffect(() => { messageIdsRef.current = messages.map((m) => m.id); }, [messages]);

  // Ctrl+F / Cmd+F shortcut to open search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
        setSearchIndex(0);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [searchOpen]);

  const searchResults = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return [];
    const q = searchQuery.toLowerCase();
    return messages.filter((m) => m.type === 'text' && m.content.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  useEffect(() => {
    if (searchResults.length === 0) return;
    const idx = Math.min(searchIndex, searchResults.length - 1);
    const msg = searchResults[idx];
    if (!msg) return;
    document.querySelector(`[data-message-id="${msg.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [searchIndex, searchResults]);

  const fetchReactions = useCallback(async (msgIds: string[]) => {
    if (msgIds.length === 0) return;
    const { data } = await supabase.from('message_reactions').select('message_id, emoji, user_id').in('message_id', msgIds);
    if (!data) return;
    const map: Record<string, MessageReaction[]> = {};
    for (const r of data) {
      if (!map[r.message_id]) map[r.message_id] = [];
      const existing = map[r.message_id].find((x) => x.emoji === r.emoji);
      if (existing) { existing.count++; if (r.user_id === currentUserId) existing.reacted = true; }
      else { map[r.message_id].push({ emoji: r.emoji, count: 1, reacted: r.user_id === currentUserId }); }
    }
    setReactions(map);
  }, [currentUserId]);

  useEffect(() => { if (messages.length > 0) fetchReactions(messages.map((m) => m.id)); }, [messages, fetchReactions]);

  useEffect(() => {
    if (!conversation.id) return;
    const channel = supabase.channel(`reactions-${conversation.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, () => fetchReactions(messageIdsRef.current))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [conversation.id, fetchReactions]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const viewport = container.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement | null;
    if (!viewport) return;
    const onScroll = () => { const { scrollTop, scrollHeight, clientHeight } = viewport; setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 120); };
    viewport.addEventListener('scroll', onScroll, { passive: true });
    return () => viewport.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToBottom = useCallback(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, []);

  useEffect(() => {
    if (!conversation.id) return;
    const channel = supabase.channel(`typing-${conversation.id}`);
    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (payload.userId === currentUserId) return;
      setTypingUsers((prev) => prev.includes(payload.name) ? prev : [...prev, payload.name]);
      setTimeout(() => { setTypingUsers((prev) => prev.filter((n) => n !== payload.name)); }, 3000);
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [conversation.id, currentUserId]);

  const handleReact = useCallback(async (messageId: string, emoji: string) => {
    const { data: existing } = await supabase.from('message_reactions').select('id').eq('message_id', messageId).eq('user_id', currentUserId).eq('emoji', emoji).maybeSingle();
    if (existing) await supabase.from('message_reactions').update({ deleted_at: new Date().toISOString() } as any).eq('id', existing.id);
    else await supabase.from('message_reactions').insert({ message_id: messageId, user_id: currentUserId, emoji });
  }, [currentUserId]);

  const handlePin = useCallback(async (messageId: string) => {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg) return;
    await supabase.from('messages').update({ is_pinned: !msg.isPinned }).eq('id', messageId);
  }, [messages]);

  const handleEdit = useCallback(async (messageId: string, newContent: string) => {
    const { error } = await supabase.from('messages').update({ content: newContent, updated_at: new Date().toISOString() }).eq('id', messageId).eq('sender_id', currentUserId);
    if (error) toast({ title: 'Erro ao editar', description: error.message, variant: 'destructive' });
  }, [currentUserId]);

  const handleDelete = useCallback(async (messageId: string) => { setDeleteTarget(messageId); }, []);
  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', deleteTarget).eq('sender_id', currentUserId);
    if (error) toast({ title: 'Erro ao apagar', description: error.message, variant: 'destructive' });
    setDeleteTarget(null);
  }, [deleteTarget, currentUserId]);

  const messageMap = new Map(messages.map((m) => [m.id, m]));
  const groupedMessages: { date: string; messages: ChatMessage[] }[] = [];
  let currentDate = '';
  for (const msg of topLevelMessages) {
    const msgDate = new Date(msg.createdAt).toDateString();
    if (msgDate !== currentDate) { currentDate = msgDate; groupedMessages.push({ date: msg.createdAt, messages: [msg] }); }
    else { groupedMessages[groupedMessages.length - 1].messages.push(msg); }
  }

  const pinnedMessages = messages.filter((m) => m.isPinned);
  const isGroup = conversation.type !== 'direct';
  const otherMember = !isGroup ? conversation.members.find((m) => m.userId !== currentUserId) : null;
  const subtitle = isGroup ? `${conversation.members.length} membros` : undefined;
  const mentionCount = conversation.mentionCount || 0;

  const scrollToFirstMention = useCallback(() => {
    if (!currentUserName) return;
    const target = topLevelMessages.find((m) =>
      m.type === 'text' && m.content.toLowerCase().includes(`@${currentUserName.toLowerCase()}`)
    );
    if (target) {
      document.querySelector(`[data-message-id="${target.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [topLevelMessages, currentUserName]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setDragActive(true);
    }
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (e.currentTarget === e.target) setDragActive(false);
  }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer?.files || []);
    for (const file of files) onSendFile(file);
  }, [onSendFile]);

  return (
    <div
      className="flex-1 flex min-w-0 h-full relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {dragActive && (
        <div className="absolute inset-0 z-modal flex items-center justify-center bg-background/85 border-2 border-dashed border-primary pointer-events-none">
          <div className="flex flex-col items-center gap-2 text-primary">
            <Upload className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8" strokeWidth={1.5} />
            <p className="text-[14px] font-semibold">Solte para enviar</p>
            <p className="text-[11px] text-muted-foreground">Imagens, PDFs e documentos</p>
          </div>
        </div>
      )}
      {/* Main chat column */}
      <div className={`flex-1 flex flex-col min-w-0 h-full ${threadMessage ? 'max-w-[calc(100%-340px)]' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 h-[60px] shrink-0 sticky top-0 z-sticky bg-card border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          {isGroup ? (
            <div className="h-9 w-9 rounded-[6px] bg-muted flex items-center justify-center flex-shrink-0">
              <HardHat className="h-4 w-4 text-foreground" />
            </div>
          ) : (
            <div className="relative">
              <UserAvatar avatarUrl={otherMember?.avatarUrl} name={otherMember?.profileName} className="h-9 w-9 rounded-full" initialsClassName="text-[11px]" />
              <div className="absolute -bottom-0.5 -right-0.5 h-[9px] w-[9px] rounded-full ring-2 ring-background bg-success" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold truncate text-foreground tracking-tight">{conversation.name}</h3>
            {subtitle ? (
              <p className="text-[11px] text-muted-foreground font-medium">{subtitle}</p>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                <p className="text-[11px] font-medium text-success">Online</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {pinnedMessages.length > 0 && (
            <button onClick={() => setPinnedOpen(!pinnedOpen)}
              className={`h-7 px-2 rounded-[6px] flex items-center gap-1.5 transition-colors text-status-warning ${
                pinnedOpen ? 'bg-status-warning/10' : 'hover:bg-status-warning/10'
              }`}>
              <Pin className="h-3.5 w-3.5" />
              <span className="font-mono-data text-[11px] font-semibold">{pinnedMessages.length}</span>
            </button>
          )}
          <button onClick={() => { setSearchOpen(!searchOpen); if (searchOpen) { setSearchQuery(''); setSearchIndex(0); } }}
            className={`h-10 w-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center transition-colors ${
              searchOpen ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}>
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              if (messages.length === 0) {
                toast({ title: 'Nada para exportar', description: 'Esta conversa ainda não possui mensagens.' });
                return;
              }
              try {
                exportChatToPdf({ conversationName: conversation.name, messages, currentUserName });
                toast({ title: 'Conversa exportada', description: 'O PDF foi baixado para o seu dispositivo.' });
              } catch (err: any) {
                toast({ title: 'Erro ao exportar', description: err?.message ?? 'Falha desconhecida', variant: 'destructive' });
              }
            }}
            title="Exportar conversa em PDF"
            className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground">
            <Download className="h-4 w-4" />
          </button>
          <button onClick={onToggleInfo}
            className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground">
            <Users className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search bar */}
      {searchOpen && (
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-background">
          <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          <input type="text" placeholder="Buscar nesta conversa..." value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setSearchIndex(0); }}
            className="flex-1 bg-transparent border-none outline-none text-[14px] text-foreground placeholder:text-muted-foreground" autoFocus />
          {searchResults.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="font-mono-data text-[11px] font-medium text-muted-foreground">{searchIndex + 1}/{searchResults.length}</span>
              <button onClick={() => setSearchIndex((i) => Math.max(0, i - 1))} className="h-5 w-5 rounded-[6px] flex items-center justify-center hover:bg-muted"><ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /></button>
              <button onClick={() => setSearchIndex((i) => Math.min(searchResults.length - 1, i + 1))} className="h-5 w-5 rounded-[6px] flex items-center justify-center hover:bg-muted"><ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /></button>
            </div>
          )}
          {searchQuery && searchResults.length === 0 && <span className="text-[11px] text-muted-foreground">Sem resultados</span>}
          <button onClick={() => { setSearchOpen(false); setSearchQuery(''); setSearchIndex(0); }}><X className="h-4 w-4 text-muted-foreground" /></button>
        </div>
      )}

      {/* Pinned messages panel */}
      {pinnedOpen && pinnedMessages.length > 0 && (
        <div className="px-4 py-2 space-y-1 bg-status-warning/5 border-b border-status-warning/20">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-status-warning">Mensagens fixadas (<span className="font-mono-data">{pinnedMessages.length}</span>)</span>
            <button onClick={() => setPinnedOpen(false)}><X className="h-3.5 w-3.5 text-status-warning" /></button>
          </div>
          {pinnedMessages.slice(0, 3).map((pm) => (
            <div key={pm.id} className="flex items-center gap-2 p-2.5 rounded-[6px] bg-card border border-border border-l-2 border-l-status-warning">
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-foreground">{pm.senderName}:</p>
                <p className="text-[13px] truncate text-muted-foreground">
                  {pm.type !== 'text' ? (pm.type === 'image' ? '📷 Imagem' : '📎 Arquivo') : pm.content}
                </p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
            </div>
          ))}
        </div>
      )}

      {/* Mention alert banner */}
      {mentionCount > 0 && (
        <button
          type="button"
          onClick={scrollToFirstMention}
          className="flex items-center justify-between gap-3 px-4 py-2 border-b border-status-warning/20 bg-status-warning/5 hover:bg-status-warning/10 transition-colors text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AtSign className="h-3.5 w-3.5 text-status-warning flex-shrink-0" strokeWidth={2.5} />
            <span className="text-[12px] font-semibold text-status-warning">
              <span className="font-mono-data">{mentionCount}</span> {mentionCount === 1 ? 'menção a você' : 'menções a você'}
            </span>
            <span className="text-[11px] text-muted-foreground truncate">— toque para ver</span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-status-warning flex-shrink-0" />
        </button>
      )}

      {/* Messages area */}
      <div className="relative flex-1 min-h-0">
        <ScrollArea ref={scrollContainerRef} className="h-full bg-background">
          <div className="px-[18px] py-4 min-h-full">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : topLevelMessages.length === 0 ? (
              <ChatEmptyState type="no-messages" conversationName={otherMember?.profileName || conversation.name || undefined} />
            ) : (
              groupedMessages.map((group) => (
                <div key={group.date}>
                  <DateSeparator label={formatMessageDate(group.date)} />
                  {group.messages.map((msg, idx) => {
                    const prev = idx > 0 ? group.messages[idx - 1] : null;
                    const isConsecutive = prev?.senderId === msg.senderId && prev?.type !== 'system' && msg.type !== 'system';
                    const replyMsg = msg.replyToId ? messageMap.get(msg.replyToId) || null : null;
                    return (
                      <MessageBubble
                        key={msg.id} message={msg} showSender={isGroup} isConsecutive={isConsecutive}
                        currentUserId={currentUserId} replyMessage={replyMsg} reactions={reactions[msg.id]}
                        highlightQuery={searchQuery.length >= 2 ? searchQuery : undefined}
                        onReply={setReplyingTo} onPin={handlePin} onReact={handleReact} onEdit={handleEdit} onDelete={handleDelete}
                        threadInfo={threadInfoMap[msg.id] || null}
                        onOpenThread={setThreadMessage}
                        readByProfiles={readByProfiles}
                        totalRecipients={Math.max(0, conversation.members.length - 1)}
                      />
                    );
                  })}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <button onClick={scrollToBottom}
          className={`absolute bottom-4 right-4 h-9 w-9 rounded-[6px] flex items-center justify-center transition-opacity duration-200 bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted ${showScrollBtn ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-5 py-2 flex items-center gap-2.5 bg-background border-t border-border">
          <div className="flex items-center gap-[3px]">
            <span className="h-[5px] w-[5px] rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms', animationDuration: '1s' }} />
            <span className="h-[5px] w-[5px] rounded-full bg-primary animate-bounce" style={{ animationDelay: '200ms', animationDuration: '1s' }} />
            <span className="h-[5px] w-[5px] rounded-full bg-primary animate-bounce" style={{ animationDelay: '400ms', animationDuration: '1s' }} />
          </div>
          <span className="text-[12px] font-medium text-muted-foreground">
            {typingUsers.length === 1 ? `${typingUsers[0]} está digitando...` : `${typingUsers.join(', ')} estão digitando...`}
          </span>
        </div>
      )}

      <ChatInput onSend={onSendMessage} onSendFile={onSendFile} onSendAudio={onSendAudio} onCommand={onCommand}
        replyingTo={replyingTo} onCancelReply={() => setReplyingTo(null)}
        conversationId={conversation.id} currentUserId={currentUserId} currentUserName={currentUserName}
        members={conversation.members.map(m => ({ id: m.userId, name: m.profileName, avatar: m.avatarUrl, title: m.profileTitle }))} />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar mensagem?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. A mensagem será removida da conversa.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>

      {/* Thread Panel */}
      {threadMessage && (
        <div className="w-[340px] flex-shrink-0 h-full">
          <ThreadPanel
            parentMessage={threadMessage}
            conversationId={conversation.id}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            onClose={() => setThreadMessage(null)}
            onSendFile={onSendFile}
            onSendAudio={onSendAudio}
          />
        </div>
      )}
    </div>
  );
}
