import { ChatConversation, formatMessageTime } from '@/hooks/useChatData';
import { UserAvatar } from '@/components/UserAvatar';
import { AtSign, HardHat, Hash, Pin } from 'lucide-react';

interface ConversationItemProps {
  conversation: ChatConversation;
  isActive: boolean;
  onClick: () => void;
  currentUserId: string;
  onlineUsers?: Set<string>;
}

function ConversationIcon({ conversation, currentUserId, onlineUsers }: { conversation: ChatConversation; currentUserId: string; onlineUsers?: Set<string> }) {
  if (conversation.type === 'channel') {
    return (
      <div className="h-9 w-9 rounded-[6px] flex items-center justify-center flex-shrink-0 bg-primary/10 text-primary">
        <Hash className="h-4 w-4" />
      </div>
    );
  }
  if (conversation.type === 'group') {
    return (
      <div className="h-9 w-9 rounded-[6px] flex items-center justify-center flex-shrink-0 bg-muted text-muted-foreground">
        <HardHat className="h-4 w-4" />
      </div>
    );
  }
  const other = conversation.members.find((m) => m.userId !== currentUserId);
  const isOnline = other ? onlineUsers?.has(other.userId) : false;
  return (
    <div className="relative">
      <UserAvatar avatarUrl={other?.avatarUrl} name={other?.profileName} className="h-9 w-9 rounded-[6px]" initialsClassName="text-[11px]" />
      {isOnline && (
        <div
          className="absolute -bottom-0.5 -right-0.5 h-[9px] w-[9px] rounded-full ring-2 ring-background"
          style={{ background: '#34c759' }}
        />
      )}
    </div>
  );
}

export function ConversationItem({ conversation, isActive, onClick, currentUserId, onlineUsers }: ConversationItemProps) {
  const lastTime = conversation.lastMessage
    ? formatMessageTime(conversation.lastMessage.timestamp)
    : '';

  const lastMsg = conversation.lastMessage;

  let preview = '';
  if (lastMsg) {
    const isMineMsg = lastMsg.senderId === currentUserId;
    const prefix = conversation.type !== 'direct'
      ? `${isMineMsg ? 'Você' : lastMsg.senderName}: `
      : isMineMsg ? 'Você: ' : '';
    if (lastMsg.type === 'image') preview = `${prefix}📷 Imagem`;
    else if (lastMsg.type === 'pdf') preview = `${prefix}📄 PDF`;
    else if (lastMsg.type === 'file') preview = `${prefix}📎 Arquivo`;
    else if (lastMsg.type === 'audio') preview = `${prefix}🎤 Áudio`;
    else preview = `${prefix}${lastMsg.content}`;
  }

  const hasUnread = conversation.unreadCount > 0;
  const mentionCount = conversation.mentionCount || 0;
  const hasMention = mentionCount > 0;

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 text-left transition-colors duration-100 mx-1.5 rounded-[6px] relative group ${
        isActive
          ? 'bg-muted'
          : 'hover:bg-muted/50'
      }`}
      style={{ padding: '7px 9px', width: 'calc(100% - 12px)' }}
    >
      {isActive && (
        <div className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r-sm bg-primary" />
      )}

      <ConversationIcon conversation={conversation} currentUserId={currentUserId} onlineUsers={onlineUsers} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <span
              className={`text-[13px] truncate ${hasUnread ? 'font-semibold text-foreground' : 'font-medium text-foreground/85'}`}
            >
              {conversation.name}
            </span>
            {conversation.isPinned && (
              <Pin className="h-2.5 w-2.5 text-muted-foreground/40 shrink-0 rotate-45" />
            )}
          </div>
          <span className={`font-mono-data text-[10.5px] flex-shrink-0 tabular-nums ${hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
            {lastTime}
          </span>
        </div>
        {lastMsg && (
          <div className="flex items-center gap-1.5 mt-px">
            <p className={`text-[12px] truncate flex-1 leading-snug ${hasUnread ? 'text-foreground/80' : 'text-muted-foreground'}`}>
              {preview}
            </p>
            {hasMention && (
              <span
                className="flex-shrink-0 inline-flex items-center gap-0.5 rounded-[4px] px-1 h-[15px] text-status-warning bg-status-warning/12 border border-status-warning/30"
                title={`${mentionCount} menção${mentionCount > 1 ? 'es' : ''} para você`}
              >
                <AtSign className="h-2.5 w-2.5" strokeWidth={2.75} />
                <span className="font-mono-data text-[10px] font-semibold leading-none">{mentionCount}</span>
              </span>
            )}
            {hasUnread && !hasMention && (
              <span className="flex-shrink-0 inline-flex items-center justify-center rounded-[4px] px-1 min-w-[15px] h-[15px] bg-destructive text-destructive-foreground">
                <span className="font-mono-data text-[10px] font-semibold leading-none">{conversation.unreadCount}</span>
              </span>
            )}
            {hasUnread && hasMention && conversation.unreadCount > mentionCount && (
              <span className="flex-shrink-0 inline-flex items-center justify-center rounded-[4px] px-1 min-w-[15px] h-[15px] bg-muted text-muted-foreground border border-border">
                <span className="font-mono-data text-[10px] font-semibold leading-none">{conversation.unreadCount}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  );
}
