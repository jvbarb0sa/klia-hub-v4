import { useState, useRef, useEffect, useCallback, KeyboardEvent } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ReplyPreview } from './ReplyPreview';
import { AudioRecorder } from './AudioRecorder';
import { EmojiPicker } from './EmojiPicker';
import { ChatMessage } from '@/hooks/useChatData';
import { supabase } from '@/integrations/supabase/client';
import { Archive, ArrowUp, Camera, CheckSquare, Eye, FileText, Mic, Paperclip, Phone, Pin, Slash, Smile, X } from 'lucide-react';

export interface MentionableMember {
  id: string;
  name: string;
  avatar: string | null;
  title?: string;
}

interface ChatInputProps {
  onSend: (content: string, replyToId?: string) => void;
  onSendFile: (file: File, caption?: string) => void;
  onSendAudio?: (blob: Blob) => void;
  disabled?: boolean;
  replyingTo?: ChatMessage | null;
  onCancelReply?: () => void;
  conversationId?: string;
  currentUserId?: string;
  currentUserName?: string;
  members?: MentionableMember[];
  onCommand?: (command: 'resumo', signal: { setBusy: (v: boolean) => void }) => void | Promise<void>;
}

const MAX_CHARS = 1000;
const ACCEPTED_IMAGE = 'image/jpeg,image/png,image/webp';
const ACCEPTED_DOC = '.pdf,.dwg,.dxf,.xlsx,.xls,.docx,.pptx,.png,.jpg,.zip,.rar,.7z,.md,.txt,.csv,.json,.xml,.html,.svg';

export function ChatInput({ onSend, onSendFile, onSendAudio, disabled, replyingTo, onCancelReply, conversationId, currentUserId, currentUserName, members = [], onCommand }: ChatInputProps) {
  const [text, setText] = useState('');
  const [pendingFiles, setPendingFiles] = useState<{ file: File; preview: string | null }[]>([]);
  const [recording, setRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileType, setFileType] = useState<'image' | 'doc'>('image');
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  // Mention autocomplete state
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStart, setMentionStart] = useState(-1);
  const [mentionIndex, setMentionIndex] = useState(0);

  // Slash command palette
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);

  const SLASH_COMMANDS: { key: string; label: string; hint: string; icon: any; template: string }[] = [
    { key: 'tarefa',  label: '/tarefa',  hint: 'Criar tarefa a partir da mensagem',     icon: CheckSquare, template: 'Tarefa: ' },
    { key: 'revisao', label: '/revisao', hint: 'Solicitar revisão técnica',             icon: Eye,         template: 'Revisão solicitada: ' },
    { key: 'arquivo', label: '/arquivo', hint: 'Anexar evidência (foto/documento)',     icon: Paperclip,   template: '' },
    { key: 'chamada', label: '/chamada', hint: 'Propor chamada rápida',                 icon: Phone,       template: 'Chamada: ' },
    { key: 'resumo',  label: '/resumo',  hint: 'Fixar resumo / decisão da conversa',    icon: Pin,         template: 'Decisão: ' },
  ];
  const filteredCommands = SLASH_COMMANDS.filter(c =>
    c.key.startsWith(slashQuery.toLowerCase())
  );

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ).slice(0, 6);

  // Broadcast typing indicator (debounced)
  const broadcastTyping = useCallback(() => {
    if (!conversationId || !currentUserId) return;
    if (typingTimeoutRef.current) return; // Already sent recently
    supabase.channel(`typing-${conversationId}`).send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: currentUserId, name: currentUserName || 'Alguém' },
    });
    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = undefined;
    }, 2000);
  }, [conversationId, currentUserId]);

  const charCount = text.length;
  const showCounter = charCount >= 900;
  const isActive = text.trim().length > 0 || pendingFiles.length > 0;

  const handleSend = () => {
    if (pendingFiles.length > 0) {
      for (const pf of pendingFiles) {
        onSendFile(pf.file, pendingFiles.length === 1 ? text.trim() || undefined : undefined);
        if (pf.preview) URL.revokeObjectURL(pf.preview);
      }
      setPendingFiles([]);
      setText('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed, replyingTo?.id);
    setText('');
    onCancelReply?.();
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Mention navigation
    if (mentionOpen && filteredMembers.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setMentionIndex(i => (i + 1) % filteredMembers.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setMentionIndex(i => (i - 1 + filteredMembers.length) % filteredMembers.length); return; }
      if (e.key === 'Enter') { e.preventDefault(); insertMention(filteredMembers[mentionIndex]); return; }
      if (e.key === 'Escape') { setMentionOpen(false); return; }
    }
    if (slashOpen && filteredCommands.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSlashIndex(i => (i + 1) % filteredCommands.length); return; }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setSlashIndex(i => (i - 1 + filteredCommands.length) % filteredCommands.length); return; }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); applyCommand(filteredCommands[slashIndex].key); return; }
      if (e.key === 'Escape') { setSlashOpen(false); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (value: string) => {
    if (value.length > MAX_CHARS) return;
    setText(value);
    broadcastTyping();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 140) + 'px';

      // Detect @mention trigger
      const cursor = textareaRef.current.selectionStart ?? value.length;
      const textBefore = value.slice(0, cursor);
      const atIndex = textBefore.lastIndexOf('@');
      if (atIndex >= 0 && (atIndex === 0 || /\s/.test(value[atIndex - 1]))) {
        const afterAt = textBefore.slice(atIndex + 1);
        if (afterAt.length <= 25 && !/\n/.test(afterAt)) {
          setMentionStart(atIndex);
          setMentionQuery(afterAt);
          setMentionOpen(true);
          setMentionIndex(0);
          return;
        }
      }
      setMentionOpen(false);

      // Detect /command at start of input
      if (value.startsWith('/') && !/\s/.test(value)) {
        setSlashQuery(value.slice(1));
        setSlashOpen(true);
        setSlashIndex(0);
      } else {
        setSlashOpen(false);
      }
    }
  };

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageItems = items.filter(item => item.type.startsWith('image/'));
    if (imageItems.length > 0) {
      e.preventDefault();
      const newPending = imageItems.map(item => {
        const file = item.getAsFile()!;
        return { file, preview: URL.createObjectURL(file) };
      });
      setPendingFiles(prev => [...prev, ...newPending]);
    }
    // Text paste is handled natively by the textarea
  }, []);

  const insertMention = useCallback((member: MentionableMember) => {
    const before = text.slice(0, mentionStart);
    const after = text.slice(mentionStart + 1 + mentionQuery.length);
    const newText = `${before}@${member.name} ${after}`;
    setText(newText);
    setMentionOpen(false);
    setTimeout(() => {
      const pos = mentionStart + member.name.length + 2;
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(pos, pos);
    }, 0);
  }, [text, mentionStart, mentionQuery]);

  const applyCommand = (key: string) => {
    const cmd = SLASH_COMMANDS.find(c => c.key === key);
    if (!cmd) return;
    setSlashOpen(false);
    if (key === 'arquivo') {
      setText('');
      triggerFileInput('doc');
      return;
    }
    if (key === 'resumo' && onCommand) {
      setText('');
      onCommand('resumo', { setBusy: () => {} });
      return;
    }
    setText(cmd.template);
    setTimeout(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      const pos = cmd.template.length;
      ta.setSelectionRange(pos, pos);
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
    }, 0);
  };

  const triggerFileInput = (type: 'image' | 'doc') => {
    setFileType(type);
    setTimeout(() => fileInputRef.current?.click(), 50);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newPending = files.map((file) => ({
      file,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));
    setPendingFiles((prev) => [...prev, ...newPending]);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setPendingFiles((prev) => {
      const item = prev[index];
      if (item.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleAudioRecorded = (blob: Blob) => {
    setRecording(false);
    onSendAudio?.(blob);
  };

  const insertEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      handleInput(text + emoji);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newText = text.slice(0, start) + emoji + text.slice(end);
    handleInput(newText);
    setTimeout(() => {
      ta.selectionStart = ta.selectionEnd = start + emoji.length;
      ta.focus();
    }, 0);
  };

  if (recording) {
    return <AudioRecorder onRecorded={handleAudioRecorded} onCancel={() => setRecording(false)} />;
  }

  const TOOL_BTN = 'h-10 w-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors';

  return (
    <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 shrink-0">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={fileType === 'image' ? ACCEPTED_IMAGE : ACCEPTED_DOC}
        onChange={handleFileChange}
        multiple
      />

      {/* Card container */}
      <div className="rounded-[6px] border border-border bg-card overflow-hidden">
        {/* Reply preview */}
        {replyingTo && (
          <div className="px-4 pt-3">
            <ReplyPreview message={replyingTo} onCancel={() => onCancelReply?.()} />
          </div>
        )}

        {/* File previews */}
        {pendingFiles.length > 0 && (
          <div className="px-4 pt-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {pendingFiles.map((pf, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 rounded-lg flex-shrink-0 min-w-[140px] max-w-[200px] bg-muted/50">
                  {pf.preview ? (
                    <img src={pf.preview} alt="" className="h-10 w-10 rounded-[6px] object-cover flex-shrink-0" />
                  ) : pf.file.type === 'application/pdf' ? (
                    <div className="h-10 w-10 rounded-[6px] flex items-center justify-center flex-shrink-0 bg-destructive/10">
                      <FileText className="h-5 w-5 text-destructive" />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-[6px] flex items-center justify-center flex-shrink-0 bg-accent/50">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="text-[12px] font-medium truncate block text-foreground">{pf.file.name}</span>
                    <span className="text-[10px] text-muted-foreground">{(pf.file.size / 1024).toFixed(0)} KB</span>
                  </div>
                  <button onClick={() => removeFile(idx)} className="p-0.5 rounded-full flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Slash command palette */}
        {slashOpen && filteredCommands.length > 0 && (
          <div className="mx-3 mt-2 rounded-[6px] border border-border bg-popover overflow-hidden max-h-[260px] overflow-y-auto">
            <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-border/60">
              <Slash className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Ações rápidas</span>
            </div>
            {filteredCommands.map((cmd, i) => (
              <button
                key={cmd.key}
                type="button"
                onMouseDown={(e) => { e.preventDefault(); applyCommand(cmd.key); }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                  i === slashIndex ? 'bg-accent text-accent-foreground' : 'text-popover-foreground hover:bg-accent/50'
                }`}
              >
                <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] bg-muted flex items-center justify-center flex-shrink-0">
                  <cmd.icon className="h-3.5 w-3.5 text-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-mono-data font-semibold">{cmd.label}</p>
                  <p className="text-[11.5px] text-muted-foreground truncate">{cmd.hint}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Mention autocomplete */}
        {mentionOpen && filteredMembers.length > 0 && (
          <div className="mx-3 mt-2 rounded-[6px] border border-border bg-popover shadow-lg overflow-hidden max-h-[200px] overflow-y-auto">
            {filteredMembers.map((member, i) => (
              <button
                key={member.id}
                type="button"
                onMouseDown={(e) => { e.preventDefault(); insertMention(member); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors ${
                  i === mentionIndex ? 'bg-accent text-accent-foreground' : 'text-popover-foreground hover:bg-accent/50'
                }`}
              >
                <div className="flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium shrink-0">
                  {member.avatar ? (
                    <img src={member.avatar} alt="" className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-full object-cover" />
                  ) : (
                    member.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{member.name}</p>
                  {member.title && <p className="text-xs text-muted-foreground truncate">{member.title}</p>}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Textarea */}
        <div className="relative px-3 pt-3 pb-1">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => handleInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={pendingFiles.length > 0 ? 'Legenda (opcional)...' : 'Mensagem, @menção ou / para ações…'}
            rows={1}
            disabled={disabled}
            className="w-full resize-none bg-transparent px-1 py-1.5 text-[14px] leading-[22px] outline-none text-foreground placeholder:text-muted-foreground/70"
            style={{ minHeight: '36px', maxHeight: '140px' }}
          />
          {showCounter && (
            <span className={`absolute right-4 bottom-2 text-[11px] ${charCount >= 980 ? 'text-destructive' : 'text-muted-foreground/40'}`}>
              {charCount}/{MAX_CHARS}
            </span>
          )}
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-0.5">
          {/* Left: Attach + Emoji */}
          <div className="flex items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="inline-flex items-center gap-1.5 rounded-[6px] border border-border px-2.5 py-1 text-[12.5px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <Paperclip className="h-3.5 w-3.5" />
                  Anexar
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 rounded-[6px] p-1">
                <DropdownMenuItem onClick={() => triggerFileInput('image')} className="rounded-[4px] py-2 px-2.5 text-[13px]">
                  <Camera className="h-4 w-4 mr-2.5 text-muted-foreground" /> Foto da obra
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => triggerFileInput('doc')} className="rounded-[4px] py-2 px-2.5 text-[13px]">
                  <FileText className="h-4 w-4 mr-2.5 text-muted-foreground" /> Documento técnico
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => triggerFileInput('doc')} className="rounded-[4px] py-2 px-2.5 text-[13px]">
                  <Archive className="h-4 w-4 mr-2.5 text-muted-foreground" /> Planilha ou arquivo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <EmojiPicker onSelect={insertEmoji}>
              <button className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors">
                <Smile className="h-[18px] w-[18px]" />
              </button>
            </EmojiPicker>

            <div className="h-4 w-px bg-border mx-0.5" />

            {/* Operational quick actions */}
            <button
              type="button"
              onClick={() => applyCommand('tarefa')}
              title="Criar tarefa (/tarefa)"
              className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              <CheckSquare className="h-[16px] w-[16px]" />
            </button>
            <button
              type="button"
              onClick={() => applyCommand('revisao')}
              title="Solicitar revisão (/revisao)"
              className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              <Eye className="h-[16px] w-[16px]" />
            </button>
            <button
              type="button"
              onClick={() => applyCommand('resumo')}
              title="Fixar como decisão (/resumo)"
              className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              <Pin className="h-[16px] w-[16px]" />
            </button>
          </div>

          {/* Right: Microphone + Send */}
          <div className="flex items-center gap-1.5">
            {/* Microphone */}
            <button
              onClick={() => setRecording(true)}
              className={`h-9 w-9 rounded-[6px] flex items-center justify-center transition-all duration-300 ease-out ${
                isActive
                  ? 'opacity-0 scale-75 pointer-events-none absolute'
                  : 'opacity-100 scale-100 text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <Mic className="h-[18px] w-[18px]" />
            </button>

            {/* Send */}
            <button
              onClick={handleSend}
              disabled={disabled || !isActive}
              className={`h-9 w-9 rounded-[6px] flex items-center justify-center text-primary-foreground transition-all duration-300 ease-out ${
                isActive
                  ? 'opacity-100 scale-100'
                  : 'opacity-0 scale-75 pointer-events-none absolute'
              }`}
              style={{
                background: isActive ? 'hsl(var(--navy))' : undefined,
              }}
            >
              <ArrowUp className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
