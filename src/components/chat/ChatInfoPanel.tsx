import { useState, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserAvatar } from '@/components/UserAvatar';
import { ChatConversation, ChatMessage, formatMessageTime } from '@/hooks/useChatData';
import { supabase } from '@/integrations/supabase/client';
import {
  CheckSquare, Download, FileText, HardHat, Hash,
  Image as ImageIcon, Pin, LogOut, UserPlus, X, Shield,
  BellOff, Search, FolderOpen, Users, Plus, ExternalLink,
} from 'lucide-react';

type Tab = 'summary' | 'pinned' | 'files' | 'tasks';

interface FileMessage {
  id: string;
  type: string;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: string | null;
  senderName: string;
  createdAt: string;
}

interface ChatInfoPanelProps {
  conversation: ChatConversation;
  onClose: () => void;
  currentUserId: string;
  pinnedMessages?: ChatMessage[];
}

export function ChatInfoPanel({ conversation, onClose, currentUserId, pinnedMessages = [] }: ChatInfoPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>('summary');
  const isGroup = conversation.type !== 'direct';
  const otherMember = !isGroup ? conversation.members.find((m) => m.userId !== currentUserId) : null;

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'summary', label: 'Resumo' },
    { key: 'pinned', label: 'Fixados', count: pinnedMessages.length || undefined },
    { key: 'files', label: 'Arquivos' },
    { key: 'tasks', label: 'Tarefas' },
  ];

  return (
    <div className="w-full md:w-[320px] flex flex-col h-full border-l border-border overflow-hidden bg-card">
      {/* Header */}
      <div className="shrink-0 border-b border-border">
        <div className="flex items-center justify-between px-4 h-[60px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Contexto da conversa
          </p>
          <button
            onClick={onClose}
            className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs — segmented */}
        <div className="flex items-center gap-px border-t border-border">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 h-9 px-2 text-[11.5px] font-semibold transition-colors flex items-center justify-center gap-1 border-b-2 ${
                  active
                    ? 'border-foreground text-foreground bg-muted/40'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count ? (
                  <span className="font-mono-data tabular-nums text-[10px] text-muted-foreground/70">{tab.count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <ScrollArea className="flex-1">
        {activeTab === 'summary' && (
          isGroup
            ? <GroupSummary conversation={conversation} />
            : <DirectSummary otherMember={otherMember} />
        )}
        {activeTab === 'pinned' && <PinnedTab pinnedMessages={pinnedMessages} />}
        {activeTab === 'files' && <FilesTab conversationId={conversation.id} />}
        {activeTab === 'tasks' && <TasksTab />}
      </ScrollArea>
    </div>
  );
}

/* ── Files Tab ── */
function FilesTab({ conversationId }: { conversationId: string }) {
  const [files, setFiles] = useState<FileMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFiles() {
      setLoading(true);
      const { data } = await supabase
        .from('messages')
        .select('id, type, file_url, file_name, file_size, created_at, sender_id')
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .in('type', ['image', 'pdf', 'file'])
        .order('created_at', { ascending: false });

      if (!data || data.length === 0) {
        setFiles([]);
        setLoading(false);
        return;
      }

      const senderIds = [...new Set(data.map((d) => d.sender_id).filter(Boolean))] as string[];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', senderIds);

      const profileMap = new Map((profiles || []).map((p) => [p.id, p.full_name]));

      setFiles(data.map((d) => ({
        id: d.id,
        type: d.type,
        fileUrl: d.file_url,
        fileName: d.file_name,
        fileSize: d.file_size,
        senderName: profileMap.get(d.sender_id || '') || 'Desconhecido',
        createdAt: d.created_at,
      })));
      setLoading(false);
    }
    fetchFiles();
  }, [conversationId]);

  if (loading) {
    return (
      <div className="px-4 py-10 text-center">
        <p className="text-[11px] text-muted-foreground">Carregando arquivos…</p>
      </div>
    );
  }

  if (files.length === 0) {
    return <EmptyTab icon={<FolderOpen className="h-4 w-4" />} title="Nenhum arquivo nesta conversa" subtitle="Imagens e documentos enviados aparecem aqui, agrupados por tipo." />;
  }

  const images = files.filter((f) => f.type === 'image');
  const docs = files.filter((f) => f.type !== 'image');

  return (
    <div className="p-4 space-y-5">
      {images.length > 0 && (
        <div>
          <SectionHeader title="Imagens" count={images.length} />
          <div className="grid grid-cols-3 gap-1 mt-1.5">
            {images.map((img) => (
              <a
                key={img.id}
                href={img.fileUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="aspect-square rounded-[4px] overflow-hidden block bg-muted border border-border hover:border-foreground/30 transition-colors"
              >
                <img src={img.fileUrl || ''} alt={img.fileName || ''} className="w-full h-full object-cover" />
              </a>
            ))}
          </div>
        </div>
      )}

      {docs.length > 0 && (
        <div>
          <SectionHeader title="Documentos" count={docs.length} />
          <div className="space-y-px mt-1.5">
            {docs.map((doc) => {
              const ext = doc.fileName?.split('.').pop()?.toUpperCase() || 'FILE';
              const date = new Date(doc.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
              return (
                <a
                  key={doc.id}
                  href={doc.fileUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 p-2 rounded-[4px] transition-colors hover:bg-muted/60 group"
                >
                  <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[4px] flex items-center justify-center flex-shrink-0 bg-muted text-muted-foreground border border-border">
                    <FileText className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium truncate text-foreground">{doc.fileName}</p>
                    <p className="text-[10.5px] text-muted-foreground font-mono-data">
                      {ext} · {doc.fileSize} · {doc.senderName} · {date}
                    </p>
                  </div>
                  <Download className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground/50 group-hover:text-foreground transition-colors" />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Pinned Tab (decisões/referências) ── */
function PinnedTab({ pinnedMessages }: { pinnedMessages: ChatMessage[] }) {
  if (pinnedMessages.length === 0) {
    return (
      <EmptyTab
        icon={<Pin className="h-4 w-4" />}
        title="Nenhuma decisão fixada"
        subtitle="Fixe mensagens importantes para registrar decisões, referências e instruções da conversa."
      />
    );
  }
  return (
    <div className="p-4 space-y-1.5">
      {pinnedMessages.map((pm) => (
        <div
          key={pm.id}
          className="p-2.5 rounded-[6px] bg-muted/40 border border-border hover:bg-muted/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11.5px] font-semibold text-foreground truncate">{pm.senderName}</p>
            <span className="text-[10px] font-mono-data text-muted-foreground">{formatMessageTime(pm.createdAt)}</span>
          </div>
          <p className="text-[12.5px] text-muted-foreground leading-snug line-clamp-2">
            {pm.type !== 'text' ? '📎 Arquivo fixado' : pm.content}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ── Tasks Tab ── */
function TasksTab() {
  return (
    <div className="p-4">
      <div className="flex flex-col items-start py-6">
        <div className="h-9 w-9 rounded-[6px] bg-muted border border-border flex items-center justify-center mb-3 text-muted-foreground">
          <CheckSquare className="h-4 w-4" />
        </div>
        <p className="text-[13px] font-semibold text-foreground mb-1">Nenhuma tarefa nesta conversa</p>
        <p className="text-[11.5px] text-muted-foreground leading-relaxed mb-4">
          Transforme uma mensagem em tarefa para acompanhar responsável, prazo e status sem sair do chat.
        </p>
        <button
          className="inline-flex items-center gap-1.5 h-10 sm:h-8 px-3 rounded-[6px] text-[12px] font-semibold bg-foreground text-background hover:bg-foreground/90 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Criar tarefa
        </button>
      </div>
    </div>
  );
}

/* ── Group summary ── */
function GroupSummary({ conversation }: { conversation: ChatConversation }) {
  return (
    <div className="p-4 space-y-5">
      {/* Identity strip */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-[6px] flex items-center justify-center flex-shrink-0 bg-muted text-foreground border border-border">
          {conversation.type === 'channel' ? <Hash className="h-4 w-4" /> : <HardHat className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-[14px] font-semibold text-foreground truncate">{conversation.name}</h4>
          <p className="text-[11px] text-muted-foreground mt-0.5 font-mono-data">
            {conversation.type === 'channel' ? 'Canal' : 'Grupo'} · <span className="tabular-nums">{conversation.members.length}</span> membros
          </p>
          {conversation.description && (
            <p className="text-[12px] text-muted-foreground mt-2 leading-relaxed">{conversation.description}</p>
          )}
        </div>
      </div>

      {/* Operational context (placeholder vinculação) */}
      <div className="rounded-[6px] border border-border bg-muted/30 p-3">
        <SectionHeader title="Contexto vinculado" />
        <p className="text-[12px] text-muted-foreground mt-2">Sem obra ou projeto vinculado a esta conversa.</p>
        <button className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground hover:underline">
          <Plus className="h-3 w-3" /> Vincular projeto/obra
        </button>
      </div>

      {/* Quick actions — operational, not social */}
      <div>
        <SectionHeader title="Ações" />
        <div className="grid grid-cols-2 gap-1 mt-1.5">
          <QuickAction icon={<Search className="h-3.5 w-3.5" />} label="Buscar conversa" />
          <QuickAction icon={<BellOff className="h-3.5 w-3.5" />} label="Silenciar" />
        </div>
      </div>

      {/* Members */}
      <div>
        <SectionHeader title="Membros" count={conversation.members.length} />
        <div className="mt-1.5 space-y-px">
          {conversation.members.map((member) => (
            <div
              key={member.userId}
              className="flex items-center gap-2.5 py-1.5 px-2 rounded-[4px] hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <UserAvatar avatarUrl={member.avatarUrl} name={member.profileName} className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px]" initialsClassName="text-[9px]" />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium truncate text-foreground">{member.profileName}</p>
                <p className="text-[10.5px] truncate text-muted-foreground">{member.profileTitle || '—'}</p>
              </div>
              {member.role === 'admin' && (
                <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 h-[15px] rounded-[3px] flex items-center gap-1 bg-muted text-muted-foreground border border-border">
                  <Shield className="h-2.5 w-2.5" /> Admin
                </span>
              )}
            </div>
          ))}
        </div>
        <button className="w-full mt-2 h-10 sm:h-8 rounded-[6px] text-[11.5px] font-semibold transition-colors flex items-center justify-center gap-1.5 border border-border text-foreground hover:bg-muted">
          <UserPlus className="h-3.5 w-3.5" /> Adicionar membro
        </button>
      </div>

      {/* Leave */}
      <div className="pt-1">
        <button className="w-full h-10 sm:h-8 rounded-[6px] text-[11.5px] font-medium transition-colors flex items-center justify-center gap-1.5 text-destructive hover:bg-destructive/10">
          <LogOut className="h-3.5 w-3.5" /> Sair do grupo
        </button>
      </div>
    </div>
  );
}

/* ── Direct summary ── */
function DirectSummary({ otherMember }: { otherMember: ChatConversation['members'][0] | null | undefined }) {
  return (
    <div className="p-4 space-y-5">
      {/* Identity strip — sem banner social */}
      <div className="flex items-start gap-3">
        <UserAvatar
          avatarUrl={otherMember?.avatarUrl}
          name={otherMember?.profileName}
          className="h-10 w-10 rounded-[6px] flex-shrink-0"
          initialsClassName="text-[12px]"
        />
        <div className="min-w-0 flex-1">
          <h4 className="text-[14px] font-semibold text-foreground truncate">{otherMember?.profileName}</h4>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{otherMember?.profileTitle || '—'}</p>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
            <span className="text-[10.5px] font-medium text-status-success">Online</span>
          </div>
        </div>
      </div>

      {/* Operational context */}
      <div className="rounded-[6px] border border-border bg-muted/30 p-3">
        <SectionHeader title="Contexto vinculado" />
        <p className="text-[12px] text-muted-foreground mt-2">Sem obra ou projeto vinculado a esta conversa.</p>
        <button className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground hover:underline">
          <Plus className="h-3 w-3" /> Vincular projeto/obra
        </button>
      </div>

      {/* Actions */}
      <div>
        <SectionHeader title="Ações" />
        <div className="grid grid-cols-2 gap-1 mt-1.5">
          <QuickAction icon={<Search className="h-3.5 w-3.5" />} label="Buscar conversa" />
          <QuickAction icon={<BellOff className="h-3.5 w-3.5" />} label="Silenciar" />
        </div>
      </div>

      {/* Profile data */}
      <div>
        <SectionHeader title="Dados" />
        <div className="mt-1.5 rounded-[6px] border border-border divide-y divide-border">
          <InfoRow label="Cargo" value={otherMember?.profileTitle || '—'} />
        </div>
        <button className="w-full mt-2 inline-flex items-center justify-center gap-1.5 h-10 sm:h-8 rounded-[6px] text-[11.5px] font-semibold border border-border text-foreground hover:bg-muted transition-colors">
          <ExternalLink className="h-3 w-3" /> Abrir perfil
        </button>
      </div>
    </div>
  );
}

/* ── Shared sub-components ── */

function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
      {count !== undefined && (
        <span className="text-[10px] font-mono-data tabular-nums text-muted-foreground/70">{count}</span>
      )}
    </div>
  );
}

function QuickAction({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="flex items-center gap-2 py-2 px-2.5 rounded-[6px] border border-border bg-card hover:bg-muted transition-colors text-left">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-[11.5px] font-medium text-foreground">{label}</span>
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-2">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[12px] font-medium text-foreground">{value}</span>
    </div>
  );
}

function EmptyTab({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="p-4">
      <div className="flex flex-col items-start py-6">
        <div className="h-9 w-9 rounded-[6px] flex items-center justify-center mb-3 text-muted-foreground bg-muted border border-border">
          {icon}
        </div>
        <p className="text-[13px] font-semibold text-foreground mb-1">{title}</p>
        {subtitle && <p className="text-[11.5px] text-muted-foreground leading-relaxed">{subtitle}</p>}
      </div>
    </div>
  );
}
