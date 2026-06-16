import { ChatMessage, formatMessageTime } from '@/hooks/useChatData';
import { UserAvatar } from '@/components/UserAvatar';
import { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { EmojiPicker } from './EmojiPicker';
import { QuickReactionBar } from './QuickReactionBar';
import { LinkPreview, extractUrls } from './LinkPreview';
import { SwipeableMessage } from './SwipeableMessage';
import { ThreadInfo } from '@/hooks/useThreadData';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Reply, Check, CheckCheck, MoreHorizontal, Download, FileText, MessageSquare, Pause, Pencil, Play, Pin, Smile, Loader2, Trash2, Copy, Forward, Link2 } from 'lucide-react';

export interface MessageReaction {
  emoji: string;
  count: number;
  reacted: boolean;
}

interface MessageBubbleProps {
  message: ChatMessage;
  showSender: boolean;
  isConsecutive: boolean;
  currentUserId: string;
  replyMessage?: ChatMessage | null;
  reactions?: MessageReaction[];
  highlightQuery?: string;
  onReply?: (message: ChatMessage) => void;
  onPin?: (messageId: string) => void;
  onReact?: (messageId: string, emoji: string) => void;
  onEdit?: (messageId: string, newContent: string) => void;
  onDelete?: (messageId: string) => void;
  threadInfo?: ThreadInfo | null;
  onOpenThread?: (message: ChatMessage) => void;
  readByProfiles?: Record<string, { name: string; avatar: string | null }>;
  totalRecipients?: number;
}

function getFileIcon(fileName: string | null) {
  if (!fileName) return { icon: FileText, color: '#3b82f6' };
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf': return { icon: FileText, color: '#dc2626' };
    case 'dwg': case 'dxf': return { icon: FileText, color: '#3b82f6' };
    case 'xlsx': case 'xls': return { icon: FileText, color: '#16a34a' };
    case 'docx': return { icon: FileText, color: '#2563eb' };
    case 'pptx': return { icon: FileText, color: '#ea580c' };
    case 'zip': case 'rar': case '7z': return { icon: FileText, color: '#f59e0b' };
    default: return { icon: FileText, color: '#8b5cf6' };
  }
}

function generateWaveform(seed: string, count: number): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  return Array.from({ length: count }, (_, i) => {
    const x = Math.sin(hash * (i + 1) * 0.0137) * 10000;
    const normalized = (x - Math.floor(x));
    return 4 + normalized * 18;
  });
}

function HighlightedText({ text, query }: { text: string; query?: string }) {
  // First split by @mentions
  const mentionRegex = /@([\p{L}\p{N}][\p{L}\p{N} ]{0,30}?)(?=\s|$|[.,!?;:])/gu;
  const parts: { type: 'text' | 'mention'; value: string }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = mentionRegex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    parts.push({ type: 'mention', value: match[0] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push({ type: 'text', value: text.slice(lastIndex) });

  const renderText = (t: string, key?: number) => {
    if (!query || query.length < 2) return t;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const subParts = t.split(regex);
    return subParts.map((part, i) =>
      regex.test(part)
        ? <mark key={`${key}-${i}`} className="rounded-sm px-0.5" style={{ background: '#fde68a', color: '#0d0d0f' }}>{part}</mark>
        : part
    );
  };

  return (
    <>
      {parts.map((part, i) =>
        part.type === 'mention' ? (
          <span key={i} className="font-semibold cursor-pointer" style={{ color: '#64b5f6' }}>{part.value}</span>
        ) : (
          <span key={i}>{renderText(part.value, i)}</span>
        )
      )}
    </>
  );
}

function isEmojiOnly(text: string): boolean {
  const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u;
  return emojiRegex.test(text) && text.trim().length <= 6;
}

/* ── Audio Player ── */
function AudioPlayer({ src, isMine, transcription }: { src: string; isMine: boolean; transcription?: string }) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const progressRef = useRef(0);
  const [, forceRender] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const BAR_COUNT = 48;
  const bars = useRef(generateWaveform(src, BAR_COUNT)).current;

  useEffect(() => {
    if (!playing) return;
    const tick = () => {
      const a = audioRef.current;
      if (a && a.duration) {
        progressRef.current = a.currentTime / a.duration;
        forceRender(n => n + 1);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else {
      setLoading(true);
      audioRef.current.play()
        ?.then(() => { setPlaying(true); setLoading(false); })
        .catch(() => setLoading(false));
    }
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !waveRef.current) return;
    const rect = waveRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = ratio * audioRef.current.duration;
    progressRef.current = ratio;
  };

  const formatDur = (s: number) => {
    if (!s || !isFinite(s) || isNaN(s)) return '0:00';
    return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
  };

  const progress = progressRef.current;
  const currentTime = audioRef.current?.currentTime || 0;

  // isMine bubble = navy (white tints). Received bubble = muted (foreground tints).
  const filledColor = isMine ? '#ffffff' : 'hsl(var(--foreground))';
  const unfilledColor = isMine ? 'rgba(255,255,255,0.25)' : 'hsl(var(--muted-foreground) / 0.3)';
  const btnBg = isMine ? 'rgba(255,255,255,0.15)' : 'hsl(var(--background))';
  const btnIcon = isMine ? '#ffffff' : 'hsl(var(--foreground))';
  const timerColor = isMine ? 'rgba(255,255,255,0.7)' : 'hsl(var(--muted-foreground))';
  const speedBg = isMine ? 'rgba(255,255,255,0.12)' : 'hsl(var(--background))';
  const speedColor = isMine ? 'rgba(255,255,255,0.8)' : 'hsl(var(--muted-foreground))';

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
  const itemVariants = { hidden: { opacity: 0, scale: 0.85, y: 4 }, visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 22 } } };
  const barVariants = { hidden: { scaleY: 0, opacity: 0 }, visible: (i: number) => ({ scaleY: 1, opacity: 1, transition: { delay: 0.1 + i * 0.008, type: 'spring', stiffness: 500, damping: 25 } }) };

  return (
    <div>
    <motion.div className="flex items-center gap-3 py-1.5 min-w-[240px]" variants={containerVariants} initial="hidden" animate="visible">
      <audio ref={audioRef} src={src} preload="auto"
        onLoadedMetadata={() => { setDuration(audioRef.current?.duration || 0); if (audioRef.current) audioRef.current.playbackRate = playbackRate; }}
        onEnded={() => { setPlaying(false); progressRef.current = 0; }}
      />
      <motion.button variants={itemVariants} onClick={toggle}
        className="h-9 w-9 rounded-full flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform"
        style={{ background: btnBg, color: btnIcon }}>
        {loading ? <Loader2 className="h-[14px] w-[14px] animate-spin" />
          : playing ? <Pause className="h-[14px] w-[14px]" fill="currentColor" />
          : <Play className="h-[14px] w-[14px] ml-0.5" fill="currentColor" />}
      </motion.button>
      <div ref={waveRef} onClick={seek} className="flex-1 flex items-end gap-[2px] h-[28px] cursor-pointer">
        {bars.map((h, i) => {
          const barStart = i / BAR_COUNT;
          const barEnd = (i + 1) / BAR_COUNT;
          const fill = progress >= barEnd ? 1 : progress <= barStart ? 0 : (progress - barStart) / (barEnd - barStart);
          return (
            <motion.div key={i} custom={i} variants={barVariants} className="flex-1 origin-bottom" style={{
              height: `${h}px`, minWidth: '2px', maxWidth: '3px', borderRadius: '1px',
              background: fill >= 0.5 ? filledColor : unfilledColor,
              opacity: fill > 0 && fill < 1 ? 0.5 + fill * 0.5 : 1,
            }} />
          );
        })}
      </div>
      <motion.button variants={itemVariants} onClick={cycleSpeed}
        className="flex-shrink-0 px-2 py-0.5 rounded-[10px] text-[11px] font-semibold active:scale-95 transition-transform select-none"
        style={{ background: speedBg, color: speedColor }}>
        {playbackRate}x
      </motion.button>
      <motion.span variants={itemVariants} className="text-[11px] font-mono tabular-nums min-w-[30px] select-none" style={{ color: timerColor }}>
        {formatDur(playing ? currentTime : duration)}
      </motion.span>
    </motion.div>
    {transcription && (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        transition={{ delay: 0.2, duration: 0.25 }}
        className="mt-1.5 pt-1.5"
        style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}
      >
        <p className="text-[12px] italic leading-relaxed" style={{ color: 'rgba(255,255,255,0.8)' }}>
          "{transcription}"
        </p>
      </motion.div>
    )}
    </div>
  );
}

/* ── Bubble Animation Variants ── */
const sentBubbleVariants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.15, ease: [0.34, 1.56, 0.64, 1] } },
};
const receivedBubbleVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.14, ease: 'easeOut' } },
};
const toolbarVariants = {
  hidden: { opacity: 0, y: 4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.12, ease: 'easeOut' } },
};

/* ── Read Receipt Indicator with Popover ── */
function ReadReceiptIndicator({ readBy, currentUserId, profiles, totalRecipients, onBubble }: {
  readBy: string[];
  currentUserId: string;
  profiles?: Record<string, { name: string; avatar: string | null }>;
  totalRecipients?: number;
  onBubble?: boolean;
}) {
  const readers = readBy.filter((id) => id !== currentUserId);
  const readCount = readers.length;
  const allRead = totalRecipients !== undefined && totalRecipients > 0 && readCount >= totalRecipients;

  // Status tokens: muted = sent, info = delivered/partial, success = read by all
  const status: 'sent' | 'partial' | 'all' =
    readCount === 0 ? 'sent' : allRead ? 'all' : 'partial';

  // On colored bubbles we override muted (which would vanish) with a translucent foreground
  const tokenClass =
    status === 'all'
      ? 'text-status-success'
      : status === 'partial'
      ? 'text-status-info'
      : onBubble
      ? 'text-primary-foreground/70'
      : 'text-muted-foreground';

  const label =
    status === 'sent'
      ? 'Enviada'
      : status === 'all'
      ? `Lida por todos (${readCount})`
      : `Lida por ${readCount}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={`inline-flex items-center cursor-pointer hover:opacity-80 transition-opacity ${tokenClass}`}
        >
          {status === 'sent' ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <CheckCheck className="h-3.5 w-3.5" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-auto min-w-[180px] max-w-[260px] p-3 rounded-[6px]" sideOffset={4}>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Status de leitura
          </p>
          <span className={`text-[10px] font-semibold uppercase tracking-wider ${tokenClass}`}>
            {status === 'sent' ? 'enviada' : status === 'all' ? 'lida' : 'parcial'}
          </span>
        </div>
        {readCount > 0 ? (
          <div className="space-y-1.5">
            {readers.map((id) => {
              const prof = profiles?.[id];
              return (
                <div key={id} className="flex items-center gap-2">
                  <UserAvatar avatarUrl={prof?.avatar} name={prof?.name || 'Usuário'} className="h-6 w-6 rounded-full" initialsClassName="text-[8px]" />
                  <span className="text-[13px] font-medium text-foreground truncate flex-1">{prof?.name || 'Usuário'}</span>
                  <CheckCheck className="h-3 w-3 text-status-success flex-shrink-0" />
                </div>
              );
            })}
            {totalRecipients !== undefined && readCount < totalRecipients && (
              <p className="text-[11px] text-muted-foreground pt-1.5 border-t border-border mt-1.5">
                <span className="font-mono-data">{totalRecipients - readCount}</span> ainda não leram
              </p>
            )}
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground">Aguardando leitura</p>
        )}
      </PopoverContent>
    </Popover>
  );
}


export function MessageBubble({ message, showSender, isConsecutive, currentUserId, replyMessage, reactions, highlightQuery, onReply, onPin, onReact, onEdit, onDelete, threadInfo, onOpenThread, readByProfiles, totalRecipients }: MessageBubbleProps) {
  const [lightbox, setLightbox] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [quickReaction, setQuickReaction] = useState(false);
  const editRef = useRef<HTMLTextAreaElement>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout>>();
  const isMine = message.senderId === currentUserId;
  const time = formatMessageTime(message.createdAt);
  const isEdited = !!message.updatedAt;
  const isPinned = (message as any).isPinned;
  const linkUrls = message.type === 'text' ? extractUrls(message.content) : [];

  const startEdit = useCallback(() => { setEditText(message.content); setEditing(true); setTimeout(() => editRef.current?.focus(), 50); }, [message.content]);
  const saveEdit = useCallback(() => { const t = editText.trim(); if (t && t !== message.content) onEdit?.(message.id, t); setEditing(false); }, [editText, message.content, message.id, onEdit]);
  const cancelEdit = useCallback(() => setEditing(false), []);

  const handleDoubleClick = useCallback(() => { setQuickReaction(true); }, []);
  const handleTouchStart = useCallback(() => { longPressTimer.current = setTimeout(() => setQuickReaction(true), 500); }, []);
  const handleTouchEnd = useCallback(() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }, []);
  const handleTouchMove = useCallback(() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }, []);

  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-3">
        <span className="text-[12px] font-medium px-4 py-1.5 rounded-full text-muted-foreground" style={{ background: 'hsl(var(--foreground) / 0.07)' }}>
          {message.content}
        </span>
      </div>
    );
  }

  const fileInfo = getFileIcon(message.fileName);
  const canEdit = isMine && message.type === 'text';
  const canDelete = isMine;
  const emojiOnly = message.type === 'text' && isEmojiOnly(message.content);

  const getBorderRadius = () => {
    if (isMine) return isConsecutive ? '6px 2px 2px 6px' : '6px 6px 2px 6px';
    return isConsecutive ? '2px 6px 6px 2px' : '6px 6px 6px 2px';
  };

  return (
    <>
      <SwipeableMessage onSwipeReply={() => onReply?.(message)} enabled={!isMine}>
      <motion.div
        variants={isMine ? sentBubbleVariants : receivedBubbleVariants}
        initial="hidden"
        animate="visible"
        className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${isConsecutive ? 'mt-[3px]' : 'mt-4'} group relative`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { setHovered(false); setQuickReaction(false); }}
        onDoubleClick={handleDoubleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        data-message-id={message.id}
      >
        <div className={`flex gap-1.5 max-w-[65%] ${isMine ? 'flex-row-reverse' : ''}`}>
          {/* Avatar */}
          {showSender && !isMine && !isConsecutive ? (
            <UserAvatar avatarUrl={message.senderAvatar} name={message.senderName} className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full mt-0.5 flex-shrink-0" initialsClassName="text-[9px]" />
          ) : showSender && !isMine ? (
            <div className="w-7 flex-shrink-0" />
          ) : null}

          <div className="min-w-[80px] relative">
            {showSender && !isMine && !isConsecutive && (
              <p className="text-[12px] font-semibold mb-1 ml-1 text-muted-foreground">{message.senderName}</p>
            )}

            {/* Pinned banner */}
            {isPinned && (
              <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-r-[10px]" style={{ background: 'rgba(255,159,10,0.12)', borderLeft: '3px solid #e08a00' }}>
                <Pin className="h-3.5 w-3.5 flex-shrink-0" style={{ color: '#e08a00' }} />
                <span className="text-[11px] font-semibold" style={{ color: '#e08a00' }}>Mensagem fixada</span>
              </div>
            )}

            {/* Emoji-only message */}
            {emojiOnly ? (
              <div>
                <span className="text-[36px] leading-none">{message.content}</span>
                <div className="flex items-center justify-end gap-1 mt-1">
                  <span className="text-[11px] text-muted-foreground">{time}</span>
                  {isMine && (
                    <ReadReceiptIndicator
                      readBy={message.readBy}
                      currentUserId={currentUserId}
                      profiles={readByProfiles}
                      totalRecipients={totalRecipients}
                    />
                  )}
                </div>
              </div>
            ) : (
              /* Regular Bubble, brand colors preserved */
              <div
              className="relative px-3 py-2"
              style={isMine
                ? { background: 'hsl(var(--navy))', borderRadius: getBorderRadius(), color: '#ffffff' }
                : { background: 'hsl(var(--primary))', borderRadius: getBorderRadius(), color: 'hsl(var(--primary-foreground))' }
              }
              >
                {/* ArrowBendUpLeft */}
                {replyMessage && (
                  <div className="mb-2 px-2.5 py-1.5 rounded-[4px] cursor-pointer"
                    style={isMine
                      ? { background: 'rgba(255,255,255,0.12)', borderLeft: '2px solid rgba(255,255,255,0.4)' }
                      : { background: 'hsl(var(--background))', borderLeft: '2px solid hsl(var(--primary))' }
                    }>
                    <p className="text-[11px] font-semibold truncate" style={{ color: isMine ? 'rgba(255,255,255,0.85)' : 'hsl(var(--foreground))' }}>{replyMessage.senderName}</p>
                    <p className="text-[12px] truncate" style={{ color: isMine ? 'rgba(255,255,255,0.75)' : 'hsl(var(--muted-foreground))' }}>
                      {replyMessage.type !== 'text' ? (replyMessage.type === 'image' ? '📷 Imagem' : replyMessage.type === 'audio' ? '🎤 Áudio' : '📎 ' + (replyMessage.fileName || 'Arquivo')) : replyMessage.content}
                    </p>
                  </div>
                )}

                {/* Image */}
                {message.type === 'image' && message.fileUrl && (
                  <div className="mb-1.5 -mx-1 -mt-0.5">
                    <div className="rounded-[10px] overflow-hidden cursor-pointer" onClick={() => setLightbox(true)}>
                      <img src={message.fileUrl} alt={message.fileName || 'Imagem'} className="max-w-[280px] w-full" />
                    </div>
                  </div>
                )}

                {/* Audio */}
                {message.type === 'audio' && message.fileUrl && (
                  <AudioPlayer src={message.fileUrl} isMine={isMine} transcription={message.content || undefined} />
                )}

                {/* File */}
                {(message.type === 'pdf' || message.type === 'file') && (
                  <div className="space-y-1.5 mb-1.5">
                    {message.type === 'pdf' && message.fileUrl && (
                      <div
                        className="rounded-[6px] overflow-hidden bg-background/95 cursor-pointer relative group/pdf"
                        style={{ height: 220, maxWidth: 320 }}
                        onClick={() => message.fileUrl && window.open(message.fileUrl, '_blank', 'noopener,noreferrer')}
                        title="Abrir PDF"
                      >
                        <iframe
                          src={`${message.fileUrl}#toolbar=0&navpanes=0&view=FitH`}
                          className="w-full h-full pointer-events-none"
                          title={message.fileName || 'PDF'}
                        />
                        <div className="absolute inset-0 bg-foreground/0 group-hover/pdf:bg-foreground/10 transition-colors" />
                      </div>
                    )}
                    <div className="flex items-center gap-3 p-2.5 rounded-[6px]" style={{ background: isMine ? 'rgba(255,255,255,0.10)' : 'hsl(var(--background))', border: isMine ? 'none' : '1px solid hsl(var(--border))' }}>
                    <div className="h-9 w-9 rounded-[6px] flex items-center justify-center flex-shrink-0" style={{ background: isMine ? 'rgba(255,255,255,0.12)' : `color-mix(in srgb, ${fileInfo.color} 12%, transparent)` }}>
                      <fileInfo.icon className="h-[18px] w-[18px]" style={{ color: isMine ? '#ffffff' : fileInfo.color }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold truncate" style={{ color: isMine ? '#ffffff' : 'hsl(var(--foreground))' }}>{message.fileName}</p>
                      <p className="text-[11px]" style={{ color: isMine ? 'rgba(255,255,255,0.7)' : 'hsl(var(--muted-foreground))' }}>{message.fileSize}</p>
                    </div>
                    {message.fileUrl && (
                      <a href={message.fileUrl} target="_blank" rel="noopener noreferrer"
                        className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center transition-colors"
                        style={isMine ? { background: 'rgba(255,255,255,0.15)', color: '#ffffff' } : { background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))' }}>
                        <Download className="h-[14px] w-[14px]" />
                      </a>
                    )}
                    </div>
                  </div>
                )}

                {/* Text / Edit */}
                {editing ? (
                  <div className="space-y-2">
                    <textarea ref={editRef} value={editText} onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(); } if (e.key === 'Escape') cancelEdit(); }}
                      className="w-full bg-transparent border rounded-[6px] px-2 py-1.5 text-[14px] outline-none resize-none"
                      style={{ borderColor: isMine ? 'rgba(255,255,255,0.3)' : 'hsl(var(--border))', color: isMine ? '#ffffff' : 'hsl(var(--foreground))' }}
                      rows={2} />
                    <div className="flex items-center gap-1.5 justify-end">
                      <button onClick={cancelEdit} className="text-[11px] font-medium px-2 py-1 rounded-[6px]" style={{ color: isMine ? 'rgba(255,255,255,0.7)' : 'hsl(var(--muted-foreground))' }}>Cancelar</button>
                      <button onClick={saveEdit} className="text-[11px] font-semibold px-2.5 py-1 rounded-[6px]" style={{ background: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}>Salvar</button>
                    </div>
                  </div>
                ) : message.content && message.type !== 'audio' ? (
                  <p className="text-[13.5px] whitespace-pre-wrap break-words" style={{ lineHeight: '1.5' }}>
                    <HighlightedText text={message.content} query={highlightQuery} />
                  </p>
                ) : null}

                {/* Link Previews */}
                {linkUrls.length > 0 && linkUrls.slice(0, 2).map((url) => (
                  <LinkPreview key={url} url={url} isMine={isMine} />
                ))}

                {/* Footer */}
                <div className="flex items-center justify-end gap-[3px] mt-1">
                  {isEdited && (
                   <span className="text-[10px] italic" style={{ color: isMine ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.75)' }}>editado</span>
                  )}
                  <span className="text-[10.5px] font-mono-data tabular-nums" style={{ color: isMine ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.85)' }}>{time}</span>
                  {isMine && (
                    <ReadReceiptIndicator
                      readBy={message.readBy}
                      currentUserId={currentUserId}
                      profiles={readByProfiles}
                      totalRecipients={totalRecipients}
                      onBubble
                    />
                  )}
                </div>
              </div>
            )}

            {/* Reactions */}
            {reactions && reactions.length > 0 && (
              <div className={`flex items-center gap-1 -mt-1.5 flex-wrap ${isMine ? 'justify-end' : 'justify-start'}`}>
                {reactions.map((r) => (
                  <button
                    key={r.emoji}
                    onClick={() => onReact?.(message.id, r.emoji)}
                    className="flex items-center gap-1 px-2 py-[3px] text-[13px] transition-colors bg-card border border-border hover:bg-muted"
                    style={{
                      borderColor: r.reacted ? '#007aff' : undefined,
                      borderRadius: '12px',
                      boxShadow: '0 1px 4px hsl(var(--foreground) / 0.08)',
                    }}
                  >
                    <span>{r.emoji}</span>
                    <span className="text-[12px] font-semibold" style={{ color: r.reacted ? '#007aff' : 'hsl(var(--foreground))' }}>{r.count}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Thread indicator */}
            {threadInfo && threadInfo.replyCount > 0 && (
              <button
                onClick={() => onOpenThread?.(message)}
                className={`flex items-center gap-2 mt-1 px-2 py-1.5 rounded-lg transition-colors hover:bg-muted/60 ${isMine ? 'ml-auto' : ''}`}
              >
                <div className="flex -space-x-1.5">
                  {threadInfo.participants.slice(0, 3).map((p) => (
                    <UserAvatar key={p.id} avatarUrl={p.avatar} name={p.name} className="h-5 w-5 rounded-full ring-2 ring-background" initialsClassName="text-[7px]" />
                  ))}
                </div>
                <span className="text-[12px] font-semibold" style={{ color: '#007aff' }}>
                  {threadInfo.replyCount} {threadInfo.replyCount === 1 ? 'resposta' : 'respostas'}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {new Date(threadInfo.lastReplyAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </button>
            )}

            <QuickReactionBar
              visible={quickReaction}
              onSelect={(emoji) => onReact?.(message.id, emoji)}
              onClose={() => setQuickReaction(false)}
              isMine={isMine}
            />

            {/* Hover toolbar */}
            {(hovered || menuOpen) && (
              <motion.div
                variants={toolbarVariants}
                initial="hidden"
                animate="visible"
                className={`absolute -top-3.5 ${isMine ? 'left-0' : 'right-0'} flex items-center gap-0.5 px-1.5 py-1 rounded-full z-dropdown bg-card border border-border`}
                style={{ boxShadow: '0 4px 16px hsl(var(--foreground) / 0.1)' }}
              >
                <EmojiPicker onSelect={(emoji) => onReact?.(message.id, emoji)}>
                  <button className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Smile className="h-3.5 w-3.5" />
                  </button>
                </EmojiPicker>
                <button onClick={() => onReply?.(message)} className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground" title="Responder">
                  <Reply className="h-3.5 w-3.5" />
                </button>
                {onOpenThread && (
                  <button onClick={() => onOpenThread(message)} className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground" title="Abrir thread">
                    <MessageSquare className="h-3.5 w-3.5" />
                  </button>
                )}
                <button onClick={() => onPin?.(message.id)} className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-colors hover:bg-muted"
                  style={{ color: isPinned ? '#ff9f0a' : 'hsl(var(--muted-foreground))' }}>
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <button className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground" title="Mais ações">
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align={isMine ? 'start' : 'end'} className="min-w-[180px] rounded-[6px] p-1">
                    <DropdownMenuItem
                      onClick={() => { if (message.content) navigator.clipboard?.writeText(message.content); }}
                      className="gap-2 text-[13px] rounded-[4px]"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copiar texto
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onReply?.(message)} className="gap-2 text-[13px] rounded-[4px]">
                      <Reply className="h-3.5 w-3.5" /> Responder
                    </DropdownMenuItem>
                    {onOpenThread && (
                      <DropdownMenuItem onClick={() => onOpenThread(message)} className="gap-2 text-[13px] rounded-[4px]">
                        <MessageSquare className="h-3.5 w-3.5" /> Abrir thread
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => onPin?.(message.id)} className="gap-2 text-[13px] rounded-[4px]">
                      <Pin className="h-3.5 w-3.5" /> {isPinned ? 'Desafixar' : 'Fixar como decisão'}
                    </DropdownMenuItem>
                    {message.fileUrl && (
                      <DropdownMenuItem
                        onClick={() => message.fileUrl && navigator.clipboard?.writeText(message.fileUrl)}
                        className="gap-2 text-[13px] rounded-[4px]"
                      >
                        <Link2 className="h-3.5 w-3.5" /> Copiar link do arquivo
                      </DropdownMenuItem>
                    )}
                    {canEdit && (
                      <DropdownMenuItem onClick={startEdit} className="gap-2 text-[13px] rounded-[4px]">
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem onClick={() => onDelete?.(message.id)} className="gap-2 text-[13px] rounded-[4px] text-destructive focus:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" /> Apagar
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
      </SwipeableMessage>

      {/* Lightbox */}
      {lightbox && message.fileUrl && (
        <div className="fixed inset-0 z-tour flex items-center justify-center cursor-pointer" style={{ background: 'rgba(0,0,0,0.92)' }} onClick={() => setLightbox(false)}>
          <img src={message.fileUrl} alt="" className="max-w-[90vw] max-h-[90vh] object-contain" />
          <button className="absolute top-4 right-4 h-10 w-10 rounded-full flex items-center justify-center text-white/70 hover:text-white bg-white/10 hover:bg-white/20 transition-colors"
            onClick={(e) => { e.stopPropagation(); setLightbox(false); }}>✕</button>
        </div>
      )}
    </>
  );
}
