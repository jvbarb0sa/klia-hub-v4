import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock3,
  BriefcaseBusiness,
  Camera,
  ExternalLink,
  FileText,
  Link,
  LockKeyhole,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Mail,
  RefreshCw,
  Plus,
  PlaySquare,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  ThumbsUp,
  Timer,
  Upload,
  UserRound,
  XCircle,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { canAccessSocialHub, normalizeEmail, SOCIAL_HUB_ALLOWED_EMAILS } from '@/lib/socialHubAccess';
import { Sparkline } from '@/components/dashboard/Sparkline';
import { TrendingUp, TrendingDown, Minus, Rocket, Building2, Image as ImageIcon, FolderOpen, History, ListChecks, Trash2 } from 'lucide-react';
import { useGsapContext, useScrollReveal } from '@/hooks/useGsap';
import { gsap } from '@/lib/gsapSetup';

type SocialStatus = 'briefing' | 'production' | 'waiting_approval' | 'approved' | 'ready' | 'posted';
type SocialChannel = 'instagram' | 'linkedin' | 'both';
type CreativePriority = 'high' | 'medium' | 'low';
type ApprovalStatus = 'pending' | 'approved' | 'rejected';
type CalendarView = 'month' | 'week';
type SocialHubTab = 'pipeline' | 'calendar' | 'library' | 'assets';

type SocialCreative = {
  id: string;
  title: string;
  campaign: string;
  channel: SocialChannel;
  format: string;
  owner: 'João' | 'Lucas';
  status: SocialStatus;
  priority: CreativePriority;
  plannedDate: string;
  postedDate?: string;
  caption: string;
  notes: string;
  postUrl?: string;
  coverUrl?: string;
  approvalStatus: ApprovalStatus;
  approvalNote: string;
  approvedAt?: string;
  checklist: { label: string; done: boolean }[];
  customChecklist?: { label: string; done: boolean }[];
  previewTone: 'primary' | 'info' | 'success' | 'warning' | 'neutral';
};

type SocialComment = {
  id: string;
  creativeId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
};

type SocialAsset = {
  id: string;
  creativeId: string;
  type: 'file' | 'reference';
  name: string;
  filePath?: string;
  externalUrl?: string;
  description: string;
  createdAt: string;
};

type CreativeForm = {
  title: string;
  campaign: string;
  channel: SocialChannel;
  format: string;
  owner: 'João' | 'Lucas';
  status: SocialStatus;
  priority: CreativePriority;
  plannedDate: string;
  caption: string;
  notes: string;
  coverUrl: string;
  customChecklist: { label: string; done: boolean }[] | null;
};

const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/klengenhariaeletrica',
  linkedin: 'https://www.linkedin.com/company/kl-engenharia-eletrica',
};

const statusMeta: Record<SocialStatus, { label: string; icon: LucideIcon; tone: string; dot: string }> = {
  briefing: {
    label: 'Briefing',
    icon: CircleDot,
    tone: 'bg-[hsl(var(--chart-1)/0.12)] text-foreground border-[hsl(var(--chart-1)/0.35)]',
    dot: 'bg-[hsl(var(--chart-1))]',
  },
  production: {
    label: 'Em produção',
    icon: Zap,
    tone: 'bg-[hsl(var(--status-warning)/0.14)] text-foreground border-[hsl(var(--status-warning)/0.4)]',
    dot: 'bg-[hsl(var(--status-warning))]',
  },
  waiting_approval: {
    label: 'Em aprovação',
    icon: Timer,
    tone: 'bg-[hsl(var(--status-info)/0.12)] text-foreground border-[hsl(var(--status-info)/0.35)]',
    dot: 'bg-[hsl(var(--status-info))]',
  },
  approved: {
    label: 'Aprovado · pronto',
    icon: BadgeCheck,
    tone: 'bg-[hsl(var(--status-success)/0.12)] text-foreground border-[hsl(var(--status-success)/0.35)]',
    dot: 'bg-[hsl(var(--status-success))]',
  },
  ready: {
    label: 'Aprovado · pronto',
    icon: BadgeCheck,
    tone: 'bg-[hsl(var(--status-success)/0.12)] text-foreground border-[hsl(var(--status-success)/0.35)]',
    dot: 'bg-[hsl(var(--status-success))]',
  },
  posted: {
    label: 'Postado',
    icon: Send,
    tone: 'bg-card text-foreground border-border',
    dot: 'bg-foreground',
  },
};

// Pipeline visual fundido: 'approved' e 'ready' viram uma única coluna "Aprovado · pronto".
// Itens com status 'ready' continuam suportados no schema mas são exibidos junto de 'approved'.
const pipeline: SocialStatus[] = ['briefing', 'production', 'waiting_approval', 'approved', 'posted'];

const initialCreatives: SocialCreative[] = [];

const emptyCreativeForm: CreativeForm = {
  title: '',
  campaign: '',
  channel: 'instagram',
  format: 'Post',
  owner: 'João',
  status: 'briefing',
  priority: 'medium',
  plannedDate: new Date().toISOString().slice(0, 10),
  caption: '',
  notes: '',
  coverUrl: '',
  customChecklist: null,
};

const channelOptions: { value: SocialChannel; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'instagram', label: 'Instagram', description: 'Post para o perfil oficial', icon: Camera },
  { value: 'linkedin', label: 'LinkedIn', description: 'Conteúdo institucional', icon: BriefcaseBusiness },
  { value: 'both', label: 'Ambos', description: 'Publicar nas duas redes', icon: Megaphone },
];

const priorityOptions: { value: CreativePriority; label: string; description: string }[] = [
  { value: 'high', label: 'Alta', description: 'Precisa avançar primeiro' },
  { value: 'medium', label: 'Média', description: 'Prioridade padrão' },
  { value: 'low', label: 'Baixa', description: 'Pode aguardar' },
];

const SOCIAL_HUB_ONBOARDING_KEY = 'kl-social-hub-onboarding-seen';

function normalizeText(value?: string | null) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

type CreativeTemplate = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  form: Partial<CreativeForm>;
};

const CREATIVE_TEMPLATES: CreativeTemplate[] = [
  {
    id: 'institucional',
    label: 'Post institucional',
    description: 'Comunicação de marca, valores e autoridade técnica.',
    icon: Building2,
    form: {
      title: 'Post institucional KL',
      campaign: 'Autoridade técnica',
      channel: 'both',
      format: 'Post',
      caption: 'KL Engenharia Elétrica: soluções técnicas com segurança, prazo e excelência.',
      notes: 'Reforçar tom institucional. Usar paleta da marca e foto profissional.',
    },
  },
  {
    id: 'case-obra',
    label: 'Case de obra',
    description: 'Antes/depois ou destaque técnico de uma obra entregue.',
    icon: Rocket,
    form: {
      title: 'Case: [nome da obra]',
      campaign: 'Cases de obra',
      channel: 'instagram',
      format: 'Carrossel',
      caption: 'Mais uma obra entregue pela KL. Contexto, desafio técnico e resultado em 3 cards.',
      notes: 'Levantar fotos de antes/depois e dados técnicos com o time de obra.',
    },
  },
  {
    id: 'bastidores',
    label: 'Bastidores',
    description: 'Equipe em campo, rotina técnica e cultura KL.',
    icon: ImageIcon,
    form: {
      title: 'Bastidores da equipe',
      campaign: 'Cultura KL',
      channel: 'instagram',
      format: 'Reels',
      caption: 'Quem faz a KL acontecer todos os dias. Bastidores reais do time em obra.',
      notes: 'Capturar curtos clipes verticais. Áudio em alta, sem trilhas com direitos autorais.',
    },
  },
];

type SocialCreativeRow = {
  id: string;
  title: string;
  campaign: string;
  channel: SocialChannel;
  format: string;
  owner: 'João' | 'Lucas';
  status: SocialStatus;
  priority: CreativePriority;
  planned_date: string;
  posted_date: string | null;
  caption: string;
  notes: string;
  post_url: string | null;
  cover_url?: string | null;
  approval_status?: ApprovalStatus;
  approval_note?: string;
  approved_at?: string | null;
  custom_checklist?: unknown;
};

type SocialCommentRow = {
  id: string;
  creative_id: string;
  author_id: string;
  content: string;
  created_at: string;
};

type SocialAssetRow = {
  id: string;
  creative_id: string;
  asset_type: 'file' | 'reference';
  name: string;
  file_path: string | null;
  external_url: string | null;
  description: string;
  created_at: string;
};

type SocialCreativeVersion = {
  id: string;
  creativeId: string;
  caption: string;
  coverUrl?: string;
  approvalNote: string;
  changeReason: string;
  requestedBy?: string;
  createdAt: string;
};

type SocialCreativeVersionRow = {
  id: string;
  creative_id: string;
  caption: string;
  cover_url: string | null;
  approval_note: string;
  change_reason: string;
  requested_by: string | null;
  created_at: string;
};

function channelLabel(channel: SocialChannel) {
  if (channel === 'instagram') return 'Instagram';
  if (channel === 'linkedin') return 'LinkedIn';
  return 'Instagram + LinkedIn';
}

function channelIcon(channel: SocialChannel) {
  if (channel === 'instagram') return Camera;
  if (channel === 'linkedin') return BriefcaseBusiness;
  return Megaphone;
}

function priorityLabel(priority: CreativePriority) {
  if (priority === 'high') return 'Alta';
  if (priority === 'medium') return 'Média';
  return 'Baixa';
}

function formatDate(date: string) {
  if (!date) return 'Sem data';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${date}T12:00:00`));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

function createChecklist(status: SocialStatus) {
  return [
    { label: 'Briefing definido', done: true },
    { label: 'Criativo produzido', done: ['production', 'waiting_approval', 'approved', 'ready', 'posted'].includes(status) },
    { label: 'Aprovação concluída', done: ['approved', 'ready', 'posted'].includes(status) },
    { label: 'Publicado', done: status === 'posted' },
  ];
}

// Templates de checklist por formato (item 10)
// Cada formato tem etapas próprias. Reels exige roteiro/captura/edição;
// Carrossel exige cards e ordenação; Story é mais leve; Post é o default.
function defaultChecklistForFormat(format: string, status: SocialStatus): { label: string; done: boolean }[] {
  const f = (format || '').toLowerCase();
  const produced = ['production', 'waiting_approval', 'approved', 'ready', 'posted'].includes(status);
  const approved = ['approved', 'ready', 'posted'].includes(status);
  const posted = status === 'posted';

  if (f.includes('reel')) {
    return [
      { label: 'Roteiro definido', done: true },
      { label: 'Captura de vídeo concluída', done: produced },
      { label: 'Edição e legendas no vídeo', done: produced },
      { label: 'Trilha sem direitos autorais', done: produced },
      { label: 'Aprovação concluída', done: approved },
      { label: 'Publicado', done: posted },
    ];
  }
  if (f.includes('carrossel') || f.includes('carousel')) {
    return [
      { label: 'Estrutura de cards definida', done: true },
      { label: 'Capa do carrossel produzida', done: produced },
      { label: 'Demais cards finalizados', done: produced },
      { label: 'Ordem dos cards revisada', done: produced },
      { label: 'Aprovação concluída', done: approved },
      { label: 'Publicado', done: posted },
    ];
  }
  if (f.includes('story') || f.includes('stories')) {
    return [
      { label: 'Ideia/quadro definido', done: true },
      { label: 'Arte ou clipe produzido', done: produced },
      { label: 'Stickers e CTA revisados', done: produced },
      { label: 'Aprovação concluída', done: approved },
      { label: 'Publicado', done: posted },
    ];
  }
  // Post (default)
  return createChecklist(status);
}

function buildChecklist(status: SocialStatus, format: string, custom?: { label: string; done: boolean }[] | null) {
  if (custom && Array.isArray(custom) && custom.length > 0) {
    // Re-aplica regra de "done" das etapas terminais conforme status atual
    return custom.map((item) => {
      const lower = (item.label || '').toLowerCase();
      if (lower.includes('publicad') || lower.includes('postad')) return { ...item, done: status === 'posted' };
      if (lower.includes('aprovaç') || lower.includes('aprovac')) return { ...item, done: ['approved', 'ready', 'posted'].includes(status) };
      return item;
    });
  }
  return defaultChecklistForFormat(format, status);
}

function parseCustomChecklist(raw: unknown): { label: string; done: boolean }[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items = raw
    .filter((x: any) => x && typeof x.label === 'string' && x.label.trim())
    .map((x: any) => ({ label: String(x.label).trim(), done: Boolean(x.done) }));
  return items.length > 0 ? items : undefined;
}

function previewToneFromStatus(status: SocialStatus): SocialCreative['previewTone'] {
  if (status === 'approved' || status === 'posted') return 'success';
  if (status === 'ready') return 'primary';
  if (status === 'waiting_approval') return 'warning';
  if (status === 'production') return 'info';
  return 'neutral';
}

function creativeFromRow(row: SocialCreativeRow): SocialCreative {
  const custom = parseCustomChecklist(row.custom_checklist);
  return {
    id: row.id,
    title: row.title,
    campaign: row.campaign,
    channel: row.channel,
    format: row.format,
    owner: row.owner,
    status: row.status,
    priority: row.priority,
    plannedDate: row.planned_date,
    postedDate: row.posted_date ?? undefined,
    caption: row.caption || 'Copy ainda não definida.',
    notes: row.notes || 'Sem observações internas.',
    postUrl: row.post_url ?? undefined,
    coverUrl: row.cover_url ?? undefined,
    approvalStatus: row.approval_status ?? 'pending',
    approvalNote: row.approval_note ?? '',
    approvedAt: row.approved_at ?? undefined,
    customChecklist: custom,
    checklist: buildChecklist(row.status, row.format, custom),
    previewTone: previewToneFromStatus(row.status),
  };
}

function approvalLabel(status: ApprovalStatus) {
  if (status === 'approved') return 'Aprovado';
  if (status === 'rejected') return 'Ajustes pedidos';
  return 'Pendente';
}

function getSmartState(creative: SocialCreative) {
  const today = new Date().toISOString().slice(0, 10);
  const planned = creative.plannedDate;
  if (creative.status !== 'posted' && planned < today) return { label: 'Atrasado', tone: 'border-destructive/35 bg-destructive/10 text-destructive' };
  if (creative.status !== 'posted' && planned === today) return { label: 'Planejado para hoje', tone: 'border-[hsl(var(--status-info)/0.35)] bg-[hsl(var(--status-info)/0.12)] text-foreground' };
  if (creative.status === 'waiting_approval') return { label: 'Aguardando decisão', tone: 'border-[hsl(var(--status-warning)/0.4)] bg-[hsl(var(--status-warning)/0.14)] text-foreground' };
  if (creative.approvalStatus === 'rejected') return { label: 'Com ajustes pedidos', tone: 'border-[hsl(var(--status-warning)/0.4)] bg-[hsl(var(--status-warning)/0.14)] text-foreground' };
  if (creative.status === 'ready') return { label: 'Pronto para publicar', tone: 'border-[hsl(var(--status-success)/0.35)] bg-[hsl(var(--status-success)/0.12)] text-[hsl(var(--status-success))]' };
  return { label: 'Dentro do fluxo', tone: 'border-border bg-card text-muted-foreground' };
}

function SmartStateBadge({ creative }: { creative: SocialCreative }) {
  const state = getSmartState(creative);
  return <span className={cn('inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-1 text-[11px] font-bold', state.tone)}><AlertCircle className="h-3.5 w-3.5" />{state.label}</span>;
}

function getCalendarMarker(items: SocialCreative[], dayKey: string) {
  const today = new Date().toISOString().slice(0, 10);
  if (dayKey === today) return { label: 'Hoje', tone: 'border-primary bg-primary/10 text-foreground', cell: 'ring-2 ring-primary/45 bg-primary/10' };
  if (items.some((item) => item.status !== 'posted' && item.plannedDate < today)) return { label: 'Atrasado', tone: 'border-status-error/40 bg-status-error/10 text-status-error', cell: 'bg-status-error/10' };
  if (items.some((item) => item.status === 'waiting_approval' || item.approvalStatus === 'pending')) return { label: 'Aprovação', tone: 'border-status-warning/40 bg-status-warning/15 text-foreground', cell: 'bg-status-warning/10' };
  return null;
}

function formFromCreative(creative: SocialCreative): CreativeForm {
  return {
    title: creative.title,
    campaign: creative.campaign,
    channel: creative.channel,
    format: creative.format,
    owner: creative.owner,
    status: creative.status,
    priority: creative.priority,
    plannedDate: creative.plannedDate,
    caption: creative.caption,
    notes: creative.notes,
    coverUrl: creative.coverUrl ?? '',
    customChecklist: creative.customChecklist ?? null,
  };
}

function StatusBadge({ status }: { status: SocialStatus }) {
  const meta = statusMeta[status];
  const Icon = meta.icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-1 text-[11px] font-semibold', meta.tone)}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

function ChannelBadge({ channel }: { channel: SocialChannel }) {
  const Icon = channelIcon(channel);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-semibold text-foreground">
      <Icon className="h-3.5 w-3.5 text-primary" />
      {channelLabel(channel)}
    </span>
  );
}

/**
 * Preview visual-first inspirado em grids de Figma/Dribbble.
 * - `compact`: thumb pequena (96x80) usada na biblioteca / lista.
 * - `variant="kanban"`: aspect 4/5 (estilo Instagram) para dominar o card visualmente.
 * - default: 16/10, usado em diálogos.
 */
function CreativePreview({
  creative,
  compact = false,
  variant = 'default',
}: {
  creative: SocialCreative;
  compact?: boolean;
  variant?: 'default' | 'kanban';
}) {
  const Icon = channelIcon(creative.channel);
  const hasCover = !!creative.coverUrl?.trim();
  const aspect = compact ? 'h-20 w-24 shrink-0' : variant === 'kanban' ? 'aspect-[4/5] w-full' : 'aspect-[16/10] w-full';
  return (
    <div className={cn('group/preview relative overflow-hidden rounded-[6px] border border-border bg-muted', aspect)}>
      {hasCover ? (
        <>
          <img
            src={creative.coverUrl}
            alt={`Prévia: ${creative.title}`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/preview:scale-[1.03]"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(var(--card))_0%,hsl(var(--muted))_50%,hsl(var(--background))_100%)]" />
          {/* Glifo discreto para preview vazio — evita "vazio chapado" */}
          <Icon className="absolute right-3 bottom-3 h-10 w-10 text-muted-foreground/25" />
        </>
      )}
      {/* Régua neutra: hierarquia preservada, status fica no badge dedicado */}
      <div className="absolute inset-x-0 top-0 h-[3px] bg-border/70" />
      <div className="absolute inset-0 flex flex-col justify-between p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn(
            'rounded-[6px] border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide backdrop-blur-sm',
            hasCover ? 'border-white/30 bg-black/40 text-white' : 'border-border bg-card text-foreground',
          )}>
            {creative.format}
          </span>
          <span className={cn(
            'inline-flex h-6 w-6 items-center justify-center rounded-[6px] backdrop-blur-sm',
            hasCover ? 'bg-black/45' : 'bg-card/80 border border-border',
          )}>
            <Icon className={cn('h-3.5 w-3.5', hasCover ? 'text-white' : 'text-primary')} />
          </span>
        </div>
        {!compact && variant !== 'kanban' && (
          <div>
            <p className={cn('line-clamp-2 text-[13px] font-bold leading-tight', hasCover ? 'text-white drop-shadow' : 'text-foreground')}>{creative.title}</p>
            <p className={cn('mt-1 text-[11px] font-medium', hasCover ? 'text-white/80 drop-shadow' : 'text-muted-foreground')}>{creative.campaign}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  description,
  context,
  icon: Icon,
  tone,
  delta,
  sparkData,
  sparkColor,
}: {
  title: string;
  value: number;
  description: string;
  context: string;
  icon: LucideIcon;
  tone: string;
  delta?: { value: number; label: string };
  sparkData?: number[];
  sparkColor?: string;
}) {
  const direction: 'up' | 'down' | 'flat' = !delta || delta.value === 0 ? 'flat' : delta.value > 0 ? 'up' : 'down';
  const DeltaIcon = direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus;
  const deltaTone =
    direction === 'up'
      ? 'text-[hsl(var(--status-success))]'
      : direction === 'down'
        ? 'text-destructive'
        : 'text-muted-foreground';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[6px] border border-border bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="font-mono text-3xl font-bold leading-none text-foreground">{value}</p>
            {delta && (
              <span className={cn('inline-flex items-center gap-0.5 text-[11px] font-bold', deltaTone)}>
                <DeltaIcon className="h-3 w-3" />
                {delta.value > 0 ? '+' : ''}{delta.value} {delta.label}
              </span>
            )}
          </div>
        </div>
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-[6px] border', tone)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {sparkData && sparkData.length >= 2 && (
        <div className="mt-3">
          <Sparkline data={sparkData} width={140} height={28} color={sparkColor ?? 'hsl(var(--primary))'} />
        </div>
      )}
      <p className="mt-3 text-[12px] font-medium leading-relaxed text-muted-foreground">{description}</p>
      <p className="mt-3 rounded-[6px] border border-border bg-background px-2 py-1.5 text-[11px] font-semibold text-muted-foreground">{context}</p>
    </motion.div>
  );
}

function RestrictedSocialHub({ currentEmail }: { currentEmail?: string | null }) {
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const normalizedCurrentEmail = normalizeEmail(user?.email ?? currentEmail);

  useEffect(() => {
    // Fire-and-forget audit log: best-effort, ignore failures so the UI stays clean
    void supabase
      .from('social_hub_access_attempts')
      .insert({
        user_id: user?.id ?? null,
        attempted_email: normalizedCurrentEmail,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        path: typeof window !== 'undefined' ? window.location.pathname : null,
      })
      .then(({ error }) => {
        if (error) console.warn('[social-hub] failed to log access attempt', error.message);
      });
    // We only want one log per mount of the restricted view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRetry = async () => {
    setRefreshing(true);
    try {
      await supabase.auth.refreshSession();
      // O AuthProvider escuta onAuthStateChange e reavalia perfil/permissões automaticamente.
      // Sem reload: a UI re-renderiza assim que a nova sessão chega.
    } catch (err) {
      console.warn('[social-hub] refreshSession failed', err);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-52px)] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[6px] border border-border bg-card p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] border border-border bg-muted">
          <LockKeyhole className="h-6 w-6 text-primary" />
        </div>
        <h1 className="mt-5 font-display text-xl font-semibold text-foreground">Acesso restrito</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          O Social HUB é uma área reservada para gestão estratégica de marketing da KL.
          Apenas as contas autorizadas abaixo podem visualizar este conteúdo.
        </p>

        <div className="mt-5 rounded-[6px] border border-border bg-muted/40 p-3 text-left">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            E-mails autorizados
          </p>
          <ul className="mt-2 space-y-1.5">
            {SOCIAL_HUB_ALLOWED_EMAILS.map((email) => (
              <li
                key={email}
                className="flex items-center gap-2 rounded-[6px] bg-background px-2 py-1.5 font-mono text-[12px] text-foreground"
              >
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {email}
              </li>
            ))}
          </ul>
        </div>

        {normalizedCurrentEmail && (
          <p className="mt-4 text-[12px] text-muted-foreground">
            Você está conectado como{' '}
            <span className="font-semibold text-foreground">{normalizedCurrentEmail}</span>.
          </p>
        )}

        <div className="mt-5 rounded-[6px] border border-dashed border-border bg-background p-3 text-left text-[12px] leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Como obter acesso</p>
          <p className="mt-1">
            Faça login com uma das contas autorizadas. Se acabou de trocar de conta, atualize a sessão para
            sincronizar suas permissões.
          </p>
        </div>

        <Button
          onClick={handleRetry}
          disabled={refreshing}
          className="mt-5 w-full gap-2"
          variant="default"
        >
          <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
          {refreshing ? 'Atualizando sessão…' : 'Atualizar sessão e tentar novamente'}
        </Button>
      </div>
    </div>
  );
}

export default function InternalSocialHub() {
  const { profile, user } = useAuth();
  const { toast } = useToast();
  const hasAccess = canAccessSocialHub(normalizeEmail(user?.email));
  const pageRef = useRef<HTMLDivElement>(null);
  const kpiGridRef = useRef<HTMLElement>(null);
  const [creatives, setCreatives] = useState<SocialCreative[]>(initialCreatives);
  const [selected, setSelected] = useState<SocialCreative | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingCreatives, setLoadingCreatives] = useState(true);
  const [savingCreative, setSavingCreative] = useState(false);
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [assets, setAssets] = useState<SocialAsset[]>([]);
  const [versions, setVersions] = useState<SocialCreativeVersion[]>([]);
  const [assetQuery, setAssetQuery] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [referenceName, setReferenceName] = useState('');
  const [approvalNote, setApprovalNote] = useState('');
  const [savingComment, setSavingComment] = useState(false);
  const [savingAsset, setSavingAsset] = useState(false);
  const [savingApproval, setSavingApproval] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [form, setForm] = useState<CreativeForm>(emptyCreativeForm);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SocialStatus | 'all'>('all');
  const [channelFilter, setChannelFilter] = useState<SocialChannel | 'all'>('all');
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [showOnlyOverdue, setShowOnlyOverdue] = useState(false);
  const [activeTab, setActiveTab] = useState<SocialHubTab>('pipeline');
  const [quickApprovingId, setQuickApprovingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!hasAccess) return;
    const seen = window.localStorage.getItem(SOCIAL_HUB_ONBOARDING_KEY);
    if (!seen) setIsOnboardingOpen(true);
  }, [hasAccess]);

  useEffect(() => {
    if (!hasAccess) {
      setLoadingCreatives(false);
      return;
    }

    let active = true;
    const loadCreatives = async () => {
      setLoadingCreatives(true);
      const { data, error } = await supabase
        .from('social_creatives')
        .select('id,title,campaign,channel,format,owner,status,priority,planned_date,posted_date,caption,notes,post_url,cover_url,approval_status,approval_note,approved_at,custom_checklist')
        .order('planned_date', { ascending: true });

      if (!active) return;
      if (error) {
        toast({ title: 'Erro ao carregar criativos', description: error.message, variant: 'destructive' });
      } else {
        setCreatives(((data ?? []) as SocialCreativeRow[]).map(creativeFromRow));
      }
      setLoadingCreatives(false);
    };

    const loadComments = async () => {
      const { data, error } = await (supabase as any)
        .from('social_creative_comments')
        .select('id,creative_id,author_id,content,created_at')
        .order('created_at', { ascending: false });

      if (!active) return;
      if (error) {
        toast({ title: 'Erro ao carregar comentários', description: error.message, variant: 'destructive' });
      } else {
        setComments(((data ?? []) as SocialCommentRow[]).map((row) => ({
          id: row.id,
          creativeId: row.creative_id,
          authorId: row.author_id,
          authorName: row.author_id === user?.id ? (profile?.full_name || 'Você') : 'Equipe KL',
          content: row.content,
          createdAt: row.created_at,
        })));
      }
    };

    const loadAssets = async () => {
      const { data, error } = await (supabase as any)
        .from('social_creative_assets')
        .select('id,creative_id,asset_type,name,file_path,external_url,description,created_at')
        .order('created_at', { ascending: false });

      if (!active) return;
      if (error) {
        toast({ title: 'Erro ao carregar anexos', description: error.message, variant: 'destructive' });
      } else {
        setAssets(((data ?? []) as SocialAssetRow[]).map((row) => ({
          id: row.id,
          creativeId: row.creative_id,
          type: row.asset_type,
          name: row.name,
          filePath: row.file_path ?? undefined,
          externalUrl: row.external_url ?? undefined,
          description: row.description,
          createdAt: row.created_at,
        })));
      }
    };

    loadCreatives();
    loadComments();
    loadAssets();
    void (async () => {
      const { data, error } = await (supabase as any)
        .from('social_creative_versions')
        .select('id,creative_id,caption,cover_url,approval_note,change_reason,requested_by,created_at')
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        // Tabela ainda pode n�o existir em ambientes antigos — fail-soft
        console.warn('[social-hub] versions load failed:', error.message);
        return;
      }
      setVersions(((data ?? []) as SocialCreativeVersionRow[]).map((row) => ({
        id: row.id,
        creativeId: row.creative_id,
        caption: row.caption,
        coverUrl: row.cover_url ?? undefined,
        approvalNote: row.approval_note,
        changeReason: row.change_reason,
        requestedBy: row.requested_by ?? undefined,
        createdAt: row.created_at,
      })));
    })();

    return () => {
      active = false;
    };
  }, [hasAccess, profile?.full_name, toast, user?.id]);

  const metrics = useMemo(() => ({
    posted: creatives.filter((item) => item.status === 'posted').length,
    ready: creatives.filter((item) => item.status === 'ready').length,
    approved: creatives.filter((item) => item.status === 'approved').length,
    waiting: creatives.filter((item) => item.status === 'waiting_approval').length,
  }), [creatives]);

  const weeklyTrends = useMemo(() => {
    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    const sevenAgo = new Date(today); sevenAgo.setDate(today.getDate() - 6);
    const fourteenAgo = new Date(today); fourteenAgo.setDate(today.getDate() - 13);
    const sevenAgoKey = sevenAgo.toISOString().slice(0, 10);
    const fourteenAgoKey = fourteenAgo.toISOString().slice(0, 10);

    // Postados: usa posted_date
    const postedThisWeek = creatives.filter((c) => c.status === 'posted' && c.postedDate && c.postedDate >= sevenAgoKey && c.postedDate <= todayKey).length;
    const postedPrevWeek = creatives.filter((c) => c.status === 'posted' && c.postedDate && c.postedDate >= fourteenAgoKey && c.postedDate < sevenAgoKey).length;

    // Aprovados: usa approvedAt
    const approvedThisWeek = creatives.filter((c) => c.approvedAt && c.approvedAt.slice(0, 10) >= sevenAgoKey && c.approvedAt.slice(0, 10) <= todayKey).length;
    const approvedPrevWeek = creatives.filter((c) => c.approvedAt && c.approvedAt.slice(0, 10) >= fourteenAgoKey && c.approvedAt.slice(0, 10) < sevenAgoKey).length;

    // Sparklines: últimos 7 dias
    const buildSpark = (predicate: (c: SocialCreative, dayKey: string) => boolean) => {
      return Array.from({ length: 7 }, (_, idx) => {
        const d = new Date(today); d.setDate(today.getDate() - (6 - idx));
        const key = d.toISOString().slice(0, 10);
        return creatives.filter((c) => predicate(c, key)).length;
      });
    };
    const postedSpark = buildSpark((c, key) => c.status === 'posted' && c.postedDate === key);
    const approvedSpark = buildSpark((c, key) => !!c.approvedAt && c.approvedAt.slice(0, 10) === key);
    // Para "prontos" e "em aprovação" usamos planned_date como proxy de carga ao longo da semana
    const readySpark = buildSpark((c, key) => c.status === 'ready' && c.plannedDate === key);
    const waitingSpark = buildSpark((c, key) => c.status === 'waiting_approval' && c.plannedDate === key);

    return {
      postedDelta: postedThisWeek - postedPrevWeek,
      approvedDelta: approvedThisWeek - approvedPrevWeek,
      postedSpark,
      approvedSpark,
      readySpark,
      waitingSpark,
    };
  }, [creatives]);

  const channelSplit = useMemo(() => ({
    instagram: creatives.filter((item) => item.channel === 'instagram' || item.channel === 'both').length,
    linkedin: creatives.filter((item) => item.channel === 'linkedin' || item.channel === 'both').length,
  }), [creatives]);

  const channelTotal = channelSplit.instagram + channelSplit.linkedin;
  const instagramPercent = channelTotal ? Math.round((channelSplit.instagram / channelTotal) * 100) : 0;
  const linkedinPercent = channelTotal ? 100 - instagramPercent : 0;

  const onboardingSteps = useMemo(() => [
    { icon: Sparkles, title: 'Comece pelo briefing', text: 'O botão Novo criativo abre o cadastro com canal, formato, responsável, prioridade, data, copy e observações.', signal: 'Entrada do fluxo' },
    { icon: AlertCircle, title: 'Leia os alertas primeiro', text: 'Estados inteligentes apontam atrasos, posts para hoje, aprovações pendentes e ajustes pedidos sem varredura manual.', signal: 'Alertas automáticos' },
    { icon: Timer, title: 'Use o pipeline para conduzir', text: 'As colunas mostram o estágio de cada peça, do briefing ao postado, com cards clicáveis para abrir a ficha completa.', signal: `${creatives.length} criativo(s) no fluxo` },
    { icon: CalendarCheck, title: 'Planeje no calendário', text: 'A visão mensal mostra a concentração de publicações por dia e ajuda a evitar buracos ou excesso no cronograma.', signal: 'Agenda mensal' },
    { icon: MessageCircle, title: 'Feche decisão no detalhe', text: 'Na ficha do criativo ficam aprovação, comentários, anexos privados, links de referência e ações de avanço.', signal: 'Aprovação + referências' },
  ], [creatives.length]);

  const overdueCount = useMemo(
    () => creatives.filter((c) => getSmartState(c).label === 'Atrasado').length,
    [creatives],
  );

  const filteredCreatives = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    return creatives
      .filter((item) => !showOnlyOverdue || getSmartState(item).label === 'Atrasado')
      .filter((item) => {
        if (statusFilter === 'all') return true;
        // 'approved' agora abrange também o status legado 'ready' (visualmente fundidos).
        if (statusFilter === 'approved') return item.status === 'approved' || item.status === 'ready';
        return item.status === statusFilter;
      })
      .filter((item) => channelFilter === 'all' || item.channel === channelFilter || item.channel === 'both')
      .filter((item) => {
        if (!normalizedQuery) return true;
        return normalizeText(`${item.title} ${item.campaign} ${item.owner} ${item.format}`).includes(normalizedQuery);
      })
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [channelFilter, creatives, query, showOnlyOverdue, statusFilter]);

  const upcoming = useMemo(() => creatives
    .filter((item) => item.status !== 'posted')
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
    .slice(0, 4), [creatives]);

  const selectedComments = useMemo(() => comments.filter((comment) => comment.creativeId === selected?.id), [comments, selected?.id]);
  const selectedAssets = useMemo(() => assets.filter((asset) => asset.creativeId === selected?.id), [assets, selected?.id]);
  const urgentStates = useMemo(() => creatives.filter((creative) => ['Atrasado', 'Planejado para hoje', 'Aguardando decisão', 'Com ajustes pedidos'].includes(getSmartState(creative).label)).slice(0, 4), [creatives]);

  const calendarDays = useMemo(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    return Array.from({ length: 35 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      const key = day.toISOString().slice(0, 10);
      return { day, key, items: creatives.filter((item) => item.plannedDate === key) };
    });
  }, [creatives]);

  const weekDays = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      const key = day.toISOString().slice(0, 10);
      return { day, key, items: creatives.filter((item) => item.plannedDate === key) };
    });
  }, [creatives]);

  const visibleCalendarDays = calendarView === 'month' ? calendarDays : weekDays;

  const moveSelectedTo = async (status: SocialStatus) => {
    if (!selected) return;
    const postedDate = status === 'posted' ? new Date().toISOString().slice(0, 10) : selected.postedDate;
    const updated = { ...selected, status, checklist: buildChecklist(status, selected.format, selected.customChecklist), postedDate, previewTone: previewToneFromStatus(status) };
    setCreatives((current) => current.map((item) => (item.id === selected.id ? updated : item)));
    setSelected(updated);
    const { error } = await supabase
      .from('social_creatives')
      .update({ status, posted_date: postedDate ?? null, updated_by: user?.id ?? null })
      .eq('id', selected.id);

    if (error) {
      toast({ title: 'Erro ao atualizar status', description: error.message, variant: 'destructive' });
    }
  };

  // Helper: registra um snapshot leve da vers�o atual quando algu�m pede ajustes (item 12)
  const recordVersionSnapshot = async (creative: SocialCreative, note: string) => {
    if (!user?.id) return;
    const payload = {
      creative_id: creative.id,
      caption: creative.caption,
      cover_url: creative.coverUrl ?? null,
      approval_note: note,
      change_reason: 'adjustments_requested',
      requested_by: user.id,
    };
    const { data, error } = await (supabase as any)
      .from('social_creative_versions')
      .insert(payload)
      .select('id,creative_id,caption,cover_url,approval_note,change_reason,requested_by,created_at')
      .single();
    if (error) {
      console.warn('[social-hub] failed to record version snapshot:', error.message);
      return;
    }
    const row = data as SocialCreativeVersionRow;
    setVersions((current) => [{
      id: row.id,
      creativeId: row.creative_id,
      caption: row.caption,
      coverUrl: row.cover_url ?? undefined,
      approvalNote: row.approval_note,
      changeReason: row.change_reason,
      requestedBy: row.requested_by ?? undefined,
      createdAt: row.created_at,
    }, ...current]);
  };

  const submitApproval = async (approvalStatus: ApprovalStatus) => {
    if (!selected) return;
    setSavingApproval(true);
    const nextStatus: SocialStatus = approvalStatus === 'approved' ? 'approved' : 'waiting_approval';
    const approvedAt = approvalStatus === 'approved' ? new Date().toISOString() : undefined;
    const updated = {
      ...selected,
      status: nextStatus,
      approvalStatus,
      approvalNote: approvalNote.trim(),
      approvedAt,
      checklist: buildChecklist(nextStatus, selected.format, selected.customChecklist),
      previewTone: previewToneFromStatus(nextStatus),
    };

    const { error } = await supabase
      .from('social_creatives')
      .update({
        status: nextStatus,
        approval_status: approvalStatus,
        approval_note: approvalNote.trim(),
        approved_at: approvedAt ?? null,
        approved_by: approvalStatus === 'approved' ? user?.id ?? null : null,
        updated_by: user?.id ?? null,
      } as any)
      .eq('id', selected.id);

    setSavingApproval(false);
    if (error) {
      toast({ title: 'Erro ao registrar aprovação', description: error.message, variant: 'destructive' });
      return;
    }
    setCreatives((current) => current.map((item) => (item.id === selected.id ? updated : item)));
    setSelected(updated);
    // Item 12: registra snapshot da vers�o anterior quando ajustes s�o pedidos
    if (approvalStatus === 'rejected') {
      await recordVersionSnapshot(selected, approvalNote.trim());
    }
    setApprovalNote('');
    toast({ title: approvalStatus === 'approved' ? 'Criativo aprovado' : 'Ajustes registrados', description: 'A decisão foi sincronizada no Social Hub.' });
  };

  // Aprovação inline (1 clique) — sem abrir o dialog. Sem nota.
  const quickApprove = async (creative: SocialCreative, decision: ApprovalStatus) => {
    setQuickApprovingId(creative.id);
    const nextStatus: SocialStatus = decision === 'approved' ? 'approved' : 'waiting_approval';
    const approvedAt = decision === 'approved' ? new Date().toISOString() : undefined;
    const updated: SocialCreative = {
      ...creative,
      status: nextStatus,
      approvalStatus: decision,
      approvalNote: '',
      approvedAt,
      checklist: buildChecklist(nextStatus, creative.format, creative.customChecklist),
      previewTone: previewToneFromStatus(nextStatus),
    };
    // Otimista
    setCreatives((current) => current.map((item) => (item.id === creative.id ? updated : item)));
    if (selected?.id === creative.id) setSelected(updated);

    const { error } = await supabase
      .from('social_creatives')
      .update({
        status: nextStatus,
        approval_status: decision,
        approval_note: '',
        approved_at: approvedAt ?? null,
        approved_by: decision === 'approved' ? user?.id ?? null : null,
        updated_by: user?.id ?? null,
      } as any)
      .eq('id', creative.id);

    setQuickApprovingId(null);
    if (error) {
      // Rollback
      setCreatives((current) => current.map((item) => (item.id === creative.id ? creative : item)));
      if (selected?.id === creative.id) setSelected(creative);
      toast({ title: 'Erro ao registrar decisão', description: error.message, variant: 'destructive' });
      return;
    }
    if (decision === 'rejected') {
      await recordVersionSnapshot(creative, '');
    }
    toast({
      title: decision === 'approved' ? 'Criativo aprovado' : 'Ajustes solicitados',
      description: decision === 'approved' ? 'Movido para Aprovado.' : 'Mantido em Em aprovação para revisão.',
    });
  };

  const addComment = async () => {
    if (!selected || !commentDraft.trim() || !user?.id) return;
    setSavingComment(true);
    const { data, error } = await (supabase as any)
      .from('social_creative_comments')
      .insert({ creative_id: selected.id, author_id: user.id, content: commentDraft.trim() })
      .select('id,creative_id,author_id,content,created_at')
      .single();

    setSavingComment(false);
    if (error) {
      toast({ title: 'Erro ao comentar', description: error.message, variant: 'destructive' });
      return;
    }
    const row = data as SocialCommentRow;
    setComments((current) => [{ id: row.id, creativeId: row.creative_id, authorId: row.author_id, authorName: profile?.full_name || 'Você', content: row.content, createdAt: row.created_at }, ...current]);
    setCommentDraft('');
  };

  const addReference = async () => {
    if (!selected || !referenceUrl.trim() || !user?.id) return;
    setSavingAsset(true);
    const { data, error } = await (supabase as any)
      .from('social_creative_assets')
      .insert({ creative_id: selected.id, asset_type: 'reference', name: referenceName.trim() || referenceUrl.trim(), external_url: referenceUrl.trim(), description: '', created_by: user.id })
      .select('id,creative_id,asset_type,name,file_path,external_url,description,created_at')
      .single();

    setSavingAsset(false);
    if (error) {
      toast({ title: 'Erro ao adicionar referência', description: error.message, variant: 'destructive' });
      return;
    }
    const row = data as SocialAssetRow;
    setAssets((current) => [{ id: row.id, creativeId: row.creative_id, type: row.asset_type, name: row.name, filePath: row.file_path ?? undefined, externalUrl: row.external_url ?? undefined, description: row.description, createdAt: row.created_at }, ...current]);
    setReferenceName('');
    setReferenceUrl('');
  };

  const uploadAsset = async (file: File) => {
    if (!selected || !user?.id) return;
    setSavingAsset(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const filePath = `${selected.id}/${Date.now()}-${safeName}`;
    const upload = await supabase.storage.from('social-hub-assets').upload(filePath, file);
    if (upload.error) {
      setSavingAsset(false);
      toast({ title: 'Erro ao enviar anexo', description: upload.error.message, variant: 'destructive' });
      return;
    }
    const { data, error } = await (supabase as any)
      .from('social_creative_assets')
      .insert({ creative_id: selected.id, asset_type: 'file', name: file.name, file_path: filePath, description: file.type || 'Arquivo', created_by: user.id })
      .select('id,creative_id,asset_type,name,file_path,external_url,description,created_at')
      .single();
    setSavingAsset(false);
    if (error) {
      toast({ title: 'Arquivo enviado, mas não registrado', description: error.message, variant: 'destructive' });
      return;
    }
    const row = data as SocialAssetRow;
    setAssets((current) => [{ id: row.id, creativeId: row.creative_id, type: row.asset_type, name: row.name, filePath: row.file_path ?? undefined, externalUrl: row.external_url ?? undefined, description: row.description, createdAt: row.created_at }, ...current]);
  };

  const openAsset = async (asset: SocialAsset) => {
    if (asset.externalUrl) {
      window.open(asset.externalUrl, '_blank');
      return;
    }
    if (!asset.filePath) return;
    const { data, error } = await supabase.storage.from('social-hub-assets').createSignedUrl(asset.filePath, 60);
    if (error) {
      toast({ title: 'Erro ao abrir anexo', description: error.message, variant: 'destructive' });
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  const finishOnboarding = () => {
    window.localStorage.setItem(SOCIAL_HUB_ONBOARDING_KEY, 'true');
    setIsOnboardingOpen(false);
  };

  const restartOnboarding = () => {
    setOnboardingStep(0);
    setIsOnboardingOpen(true);
  };

  const openCreateDialog = (status: SocialStatus = 'briefing', preset?: Partial<CreativeForm>) => {
    setEditingId(null);
    setForm({
      ...emptyCreativeForm,
      status,
      plannedDate: new Date().toISOString().slice(0, 10),
      ...(preset ?? {}),
    });
    setFormError('');
    setIsCreateOpen(true);
  };

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<SocialStatus | null>(null);

  const handleDropOnColumn = async (targetStatus: SocialStatus) => {
    setDragOverStatus(null);
    const id = draggingId;
    setDraggingId(null);
    if (!id) return;
    const creative = creatives.find((c) => c.id === id);
    if (!creative || creative.status === targetStatus) return;
    const postedDate = targetStatus === 'posted' ? new Date().toISOString().slice(0, 10) : creative.postedDate;
    const updated: SocialCreative = {
      ...creative,
      status: targetStatus,
      checklist: buildChecklist(targetStatus, creative.format, creative.customChecklist),
      postedDate,
      previewTone: previewToneFromStatus(targetStatus),
    };
    setCreatives((current) => current.map((item) => (item.id === id ? updated : item)));
    if (selected?.id === id) setSelected(updated);
    const { error } = await supabase
      .from('social_creatives')
      .update({ status: targetStatus, posted_date: postedDate ?? null, updated_by: user?.id ?? null })
      .eq('id', id);
    if (error) {
      toast({ title: 'Erro ao mover criativo', description: error.message, variant: 'destructive' });
      // rollback
      setCreatives((current) => current.map((item) => (item.id === id ? creative : item)));
      if (selected?.id === id) setSelected(creative);
    }
  };

  const openEditDialog = (creative: SocialCreative) => {
    setEditingId(creative.id);
    setForm(formFromCreative(creative));
    setFormError('');
    setSelected(null);
    setIsCreateOpen(true);
  };

  const createCreative = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setFormError('Informe um título para criar o criativo.');
      return;
    }

    setSavingCreative(true);
    const payload = {
      title: form.title.trim(),
      campaign: form.campaign.trim() || 'Campanha Social HUB',
      channel: form.channel,
      format: form.format.trim() || 'Post',
      owner: form.owner,
      status: form.status,
      priority: form.priority,
      planned_date: form.plannedDate,
      caption: form.caption.trim(),
      notes: form.notes.trim(),
      posted_date: form.status === 'posted' ? new Date().toISOString().slice(0, 10) : null,
      post_url: form.status === 'posted' ? (form.channel === 'linkedin' ? SOCIAL_LINKS.linkedin : SOCIAL_LINKS.instagram) : null,
      cover_url: form.coverUrl.trim() || null,
      custom_checklist: form.customChecklist && form.customChecklist.length > 0 ? form.customChecklist : null,
      updated_by: user?.id ?? null,
    } as any;

    const query = editingId
      ? supabase.from('social_creatives').update(payload).eq('id', editingId).select('id,title,campaign,channel,format,owner,status,priority,planned_date,posted_date,caption,notes,post_url,cover_url,approval_status,approval_note,approved_at,custom_checklist').single()
      : supabase.from('social_creatives').insert({ ...payload, created_by: user?.id ?? null }).select('id,title,campaign,channel,format,owner,status,priority,planned_date,posted_date,caption,notes,post_url,cover_url,approval_status,approval_note,approved_at,custom_checklist').single();

    const { data, error } = await query;
    setSavingCreative(false);

    if (error) {
      toast({ title: editingId ? 'Erro ao editar criativo' : 'Erro ao criar criativo', description: error.message, variant: 'destructive' });
      return;
    }

    const savedCreative = creativeFromRow(data as SocialCreativeRow);
    setCreatives((current) => editingId ? current.map((item) => (item.id === savedCreative.id ? savedCreative : item)) : [savedCreative, ...current]);
    setForm({ ...emptyCreativeForm, plannedDate: new Date().toISOString().slice(0, 10) });
    setFormError('');
    setEditingId(null);
    setIsCreateOpen(false);
    setSelected(savedCreative);
    toast({ title: editingId ? 'Criativo atualizado' : 'Criativo criado', description: 'O Social Hub foi sincronizado.' });
  };

  // GSAP: hero intro + scroll-reveal nas seções abaixo do fold.
  useGsapContext(() => {
    const hero = pageRef.current?.querySelector<HTMLElement>('[data-gsap="hub-hero"]');
    if (hero) {
      gsap.from(hero, { opacity: 0, y: 16, duration: 0.55, clearProps: 'opacity,transform' });
    }
  }, pageRef, [hasAccess]);

  useScrollReveal(pageRef, {
    selector: '[data-gsap-reveal]',
    y: 24,
    stagger: 0.1,
    duration: 0.55,
  }, [hasAccess]);

  if (!hasAccess) return <RestrictedSocialHub currentEmail={user?.email} />;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div ref={pageRef} className="flex-1 overflow-y-auto min-h-0 space-y-5 p-5 md:p-8">
        {/* Dense single-line header (edge-to-edge, no hero/badges) */}
        <header data-gsap="hub-hero" className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-baseline gap-4 flex-wrap">
          <h1 className="text-foreground" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em' }}>
            Social Hub
          </h1>
          <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
            <span><span className="font-mono-data text-foreground">{creatives.length}</span> no fluxo</span>
            <span className="text-border">·</span>
            <span><span className="font-mono-data text-foreground">{upcoming.length}</span> no radar</span>
            {overdueCount > 0 && (
              <>
                <span className="text-border">·</span>
                <span><span className="font-mono-data text-destructive">{overdueCount}</span> atrasados</span>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => window.open(SOCIAL_LINKS.instagram, '_blank')} className="inline-flex h-10 sm:h-8 items-center gap-1.5 rounded-[6px] border border-border bg-transparent px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30">
            <Camera className="h-3.5 w-3.5" />
            Instagram
          </button>
          <button type="button" onClick={() => window.open(SOCIAL_LINKS.linkedin, '_blank')} className="inline-flex h-10 sm:h-8 items-center gap-1.5 rounded-[6px] border border-border bg-transparent px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30">
            <BriefcaseBusiness className="h-3.5 w-3.5" />
            LinkedIn
          </button>
          <button type="button" onClick={restartOnboarding} className="inline-flex h-10 sm:h-8 items-center gap-1.5 rounded-[6px] border border-border bg-transparent px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30">
            <Sparkles className="h-3.5 w-3.5" />
            Tour
          </button>
          <Button onClick={() => openCreateDialog()} size="sm" className="h-10 sm:h-8 gap-1.5 rounded-[6px]">
            <Plus className="h-3.5 w-3.5" />
            Novo criativo
          </Button>
        </div>
      </header>

      {loadingCreatives && (
        <section className="rounded-[6px] border border-border bg-card p-4 text-[13px] font-semibold text-muted-foreground">
          Sincronizando criativos do Social Hub...
        </section>
      )}

      {urgentStates.length > 0 && (
        <section data-gsap-reveal className="rounded-[6px] border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">Estados inteligentes</h2>
              <p className="mt-1 text-[12px] font-medium text-muted-foreground">Alertas derivados automaticamente do prazo, aprovação e status.</p>
            </div>
            <AlertCircle className="h-5 w-5 text-primary" />
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-4">
            {urgentStates.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelected(item)} className="rounded-[6px] border border-border bg-background p-3 text-left hover:border-primary/40">
                <SmartStateBadge creative={item} />
                <p className="mt-3 line-clamp-2 text-[13px] font-bold text-foreground">{item.title}</p>
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">{formatDate(item.plannedDate)} · {item.owner}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <section ref={kpiGridRef} data-gsap-reveal className="grid gap-3 md:grid-cols-3">
        <KpiCard
          title="Postados"
          value={metrics.posted}
          description="Criativos já publicados nos canais oficiais."
          context={`${weeklyTrends.postedDelta >= 0 ? '+' : ''}${weeklyTrends.postedDelta} vs semana passada`}
          icon={Send}
          tone="border-border bg-foreground text-background"
          delta={{ value: weeklyTrends.postedDelta, label: 'vs semana passada' }}
          sparkData={weeklyTrends.postedSpark}
          sparkColor="hsl(var(--foreground))"
        />
        <KpiCard
          title="Aprovados · prontos"
          value={metrics.approved + metrics.ready}
          description="Conteúdos liberados, prontos para publicar."
          context={`${weeklyTrends.approvedDelta >= 0 ? '+' : ''}${weeklyTrends.approvedDelta} aprovados nesta semana`}
          icon={BadgeCheck}
          tone="border-[hsl(var(--status-success)/0.35)] bg-[hsl(var(--status-success)/0.12)] text-[hsl(var(--status-success))]"
          delta={{ value: weeklyTrends.approvedDelta, label: 'vs semana passada' }}
          sparkData={weeklyTrends.approvedSpark}
          sparkColor="hsl(var(--status-success))"
        />
        <KpiCard
          title="Em aprovação"
          value={metrics.waiting}
          description="Itens que precisam de decisão antes de avançar."
          context={metrics.waiting ? 'Requer decisão agora' : 'Sem pendências agora'}
          icon={AlertCircle}
          tone="border-[hsl(var(--status-info)/0.35)] bg-[hsl(var(--status-info)/0.12)] text-[hsl(var(--status-info))]"
          sparkData={weeklyTrends.waitingSpark}
          sparkColor="hsl(var(--status-info))"
        />
      </section>

      {/* Tabs: separar mindsets de planejar (Calendário) e executar (Pipeline) */}
      <nav
        aria-label="Visões do Social Hub"
        className="flex flex-wrap items-center gap-1"
      >
        {([
          { id: 'pipeline', label: 'Pipeline', icon: Timer, hint: 'Executar: status e fluxo' },
          { id: 'calendar', label: 'Calendário', icon: CalendarCheck, hint: 'Planejar: mês e semana' },
          { id: 'library', label: 'Biblioteca', icon: Search, hint: 'Buscar e filtrar' },
          { id: 'assets', label: 'Assets', icon: FolderOpen, hint: 'Reaproveitar arquivos e refer�ncias' },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              title={tab.hint}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isActive
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/30',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {activeTab === 'calendar' && (<>
      <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-[6px] border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">Distribuição por canal</h2>
              <p className="mt-1 text-[12px] font-medium text-muted-foreground">Volume de criativos planejados por rede.</p>
            </div>
            <PlaySquare className="h-5 w-5 text-primary" />
          </div>
          <div className="mt-5 space-y-4">
            {channelTotal === 0 && (
              <div className="rounded-[6px] border border-dashed border-border bg-background p-4 text-[12px] font-medium leading-relaxed text-muted-foreground">
                A distribuição aparece quando o primeiro briefing entrar no fluxo.
              </div>
            )}
            {channelTotal > 0 && (
              <div className="overflow-hidden rounded-[6px] border border-border bg-background">
                <div className="flex h-3">
                  <div className="bg-primary" style={{ width: `${instagramPercent}%` }} />
                  <div className="bg-[hsl(var(--status-info))]" style={{ width: `${linkedinPercent}%` }} />
                </div>
              </div>
            )}
            <div>
              <div className="mb-2 flex items-center justify-between text-[12px] font-semibold text-foreground">
                <span className="inline-flex items-center gap-2"><Camera className="h-4 w-4 text-primary" />Instagram</span>
                <span className="tabular-nums text-muted-foreground">{channelSplit.instagram} · {instagramPercent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-[6px] bg-muted"><div className="h-full rounded-[6px] bg-primary" style={{ width: `${instagramPercent}%` }} /></div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between text-[12px] font-semibold text-foreground">
                <span className="inline-flex items-center gap-2"><BriefcaseBusiness className="h-4 w-4 text-primary" />LinkedIn</span>
                <span className="tabular-nums text-muted-foreground">{channelSplit.linkedin} · {linkedinPercent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-[6px] bg-muted"><div className="h-full rounded-[6px] bg-[hsl(var(--status-info))]" style={{ width: `${linkedinPercent}%` }} /></div>
            </div>
          </div>
        </div>

        <div className="rounded-[6px] border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">Próximas publicações</h2>
              <p className="mt-1 text-[12px] font-medium text-muted-foreground">Agenda rápida para não perder o timing.</p>
            </div>
            <CalendarDays className="h-5 w-5 text-primary" />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {upcoming.length === 0 && (
              <div className="rounded-[6px] border border-dashed border-border bg-background p-5 text-[13px] font-medium text-muted-foreground md:col-span-2">
                A agenda está zerada. Os próximos criativos aparecerão aqui após o cadastro.
              </div>
            )}
            {upcoming.map((item) => (
              <button key={item.id} onClick={() => setSelected(item)} className="rounded-[6px] border border-border bg-background p-3 text-left hover:border-primary/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 text-[11px] font-medium text-muted-foreground">{item.format} · {item.owner}</p>
                  </div>
                  <span className="rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-bold text-foreground">{formatDate(item.plannedDate)}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status={item.status} />
                  <ChannelBadge channel={item.channel} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-[6px] border border-border bg-card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Calendário de publicações</h2>
            <p className="mt-1 text-[12px] font-medium text-muted-foreground">Visão mensal das datas planejadas para cada criativo.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              {(['month', 'week'] as CalendarView[]).map((view) => (
                <button key={view} type="button" aria-pressed={calendarView === view} onClick={() => setCalendarView(view)} className={cn('inline-flex h-7 items-center rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', calendarView === view ? 'bg-foreground text-background border-foreground' : 'bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/30')}>
                  {view === 'month' ? 'Mês' : 'Semana'}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-transparent px-2.5 h-10 sm:h-7 text-[12px] font-medium text-foreground font-mono-data">
              <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
              {calendarView === 'month' ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date()) : 'Semana atual'}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
              <span className="rounded-[6px] border border-primary bg-primary/10 px-2 py-1 text-foreground">Hoje</span>
              <span className="rounded-[6px] border border-status-error/40 bg-status-error/10 px-2 py-1 text-status-error">Atrasado</span>
              <span className="rounded-[6px] border border-status-warning/40 bg-status-warning/15 px-2 py-1 text-foreground">Aprovação</span>
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-primary/35 bg-primary/10 px-2 py-1 text-foreground">
                <span className="flex items-center gap-[2px]">
                  <span className="block h-1 w-1 rounded-full bg-primary" />
                  <span className="block h-1 w-1 rounded-full bg-primary" />
                  <span className="block h-1 w-1 rounded-full bg-primary" />
                </span>
                Carga do dia
              </span>
            </div>
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <div className={cn('overflow-hidden rounded-[6px] border border-border bg-card', calendarView === 'month' ? 'min-w-[760px]' : 'min-w-[680px]')}>
            <div className="grid grid-cols-7 border-b border-border bg-muted/70">
              {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((day) => (
                <div key={day} className="border-r border-border px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-foreground last:border-r-0">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {visibleCalendarDays.map(({ day, key, items }) => {
                const inMonth = day.getMonth() === new Date().getMonth();
                const marker = getCalendarMarker(items, key);
                const loadLevel = items.length === 0 ? 0 : items.length === 1 ? 1 : items.length === 2 ? 2 : 3;
                const loadCellBg = inMonth
                  ? loadLevel === 3
                    ? 'bg-primary/15'
                    : loadLevel === 2
                      ? 'bg-primary/10'
                      : loadLevel === 1
                        ? 'bg-primary/5'
                        : ''
                  : '';
                return (
                  <div
                    key={key}
                    title={items.length > 0 ? `${items.length} ${items.length === 1 ? 'criativo planejado' : 'criativos planejados'} para este dia` : undefined}
                    className={cn(
                      calendarView === 'month' ? 'min-h-[118px]' : 'min-h-[260px]',
                      'border-r border-t border-border p-2 transition-colors last:border-r-0',
                      inMonth ? 'bg-background' : 'bg-muted/45',
                      loadCellBg,
                      marker?.cell,
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-[6px] font-mono text-[12px] font-bold', inMonth ? 'bg-card text-foreground' : 'bg-background/70 text-muted-foreground')}>{day.getDate()}</span>
                      <div className="flex items-center gap-1">
                        {marker && <span className={cn('rounded-[6px] border px-1.5 py-0.5 text-[9px] font-bold', marker.tone)}>{marker.label}</span>}
                        {items.length > 0 && (
                          <span
                            aria-label={`${items.length} ${items.length === 1 ? 'criativo' : 'criativos'} neste dia`}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5 text-[10px] font-bold text-foreground',
                              loadLevel === 3
                                ? 'border-primary bg-primary/20'
                                : loadLevel === 2
                                  ? 'border-primary/55 bg-primary/15'
                                  : 'border-primary/35 bg-primary/10',
                            )}
                          >
                            <span className="flex items-center gap-[2px]">
                              {Array.from({ length: Math.min(items.length, 4) }).map((_, i) => (
                                <span key={i} className="block h-1 w-1 rounded-full bg-primary" />
                              ))}
                              {items.length > 4 && <span className="ml-0.5 text-[9px] font-bold text-primary">+</span>}
                            </span>
                            {items.length}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {items.slice(0, calendarView === 'month' ? 3 : 8).map((item) => (
                        <button key={item.id} type="button" aria-label={`Abrir criativo ${item.title}`} onClick={() => setSelected(item)} className={cn('w-full rounded-[4px] border bg-card text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background', calendarView === 'month' ? 'px-2 py-1.5' : 'px-3 py-2.5', getSmartState(item).label === 'Atrasado' ? 'border-status-error/50 hover:border-status-error focus-visible:border-status-error' : getSmartState(item).label === 'Aguardando decisão' ? 'border-status-warning/60 hover:border-status-warning focus-visible:border-status-warning' : 'border-primary/25 hover:border-primary/70 focus-visible:border-primary')}>
                          <p className="truncate text-[11px] font-bold text-foreground">{item.title}</p>
                          <p className="mt-0.5 truncate text-[10px] font-semibold text-muted-foreground">{channelLabel(item.channel)} · {statusMeta[item.status].label}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      </>)}

      {activeTab === 'pipeline' && (
      <section className="rounded-[6px] border border-border bg-card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Pipeline criativo</h2>
            <p className="mt-1 text-[12px] font-medium text-muted-foreground">Da ideia ao post publicado, sem perder aprovações no caminho.</p>
          </div>
          <div className="inline-flex items-center gap-3 rounded-[6px] border border-border bg-background px-4 py-3 text-foreground">
            <Clock3 className="h-4 w-4 text-primary" />
            <span className="font-mono text-2xl font-bold leading-none">{creatives.length}</span>
            <span className="text-[12px] font-semibold text-muted-foreground">criativos no fluxo</span>
          </div>
        </div>

        {creatives.length === 0 ? (
          <div className="mt-6 rounded-[6px] border border-dashed border-primary/35 bg-primary/5 p-6 md:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[6px] border border-primary/40 bg-primary/10">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-foreground">Vamos criar o primeiro criativo do Social Hub</h3>
              <p className="mx-auto mt-2 max-w-xl text-[13px] font-medium leading-relaxed text-muted-foreground">
                Comece do zero ou use um dos templates abaixo para acelerar o briefing. O criativo já entra com canal, formato e copy preenchidos — você só ajusta.
              </p>
              <Button className="mt-5 gap-2" size="lg" onClick={() => openCreateDialog('briefing')}>
                <Plus className="h-4 w-4" />
                Criar primeiro criativo
              </Button>
            </div>

            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {CREATIVE_TEMPLATES.map((template) => {
                const Icon = template.icon;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => openCreateDialog('briefing', template.form)}
                    className="group rounded-[6px] border border-border bg-background p-4 text-left transition-colors hover:border-primary/45 hover:bg-card"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-border bg-card group-hover:border-primary/35">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="mt-3 text-[14px] font-bold text-foreground">{template.label}</p>
                    <p className="mt-1 text-[12px] font-medium leading-relaxed text-muted-foreground">{template.description}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                      Usar template <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
        <div className="mt-5 -mx-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory md:mx-0 md:px-0 md:snap-none">
          <div className="flex min-w-max gap-3">
          {pipeline.map((status) => {
            // Coluna 'approved' agora absorve itens com status legado 'ready' (fundido visualmente).
            const items = creatives.filter((item) =>
              status === 'approved'
                ? item.status === 'approved' || item.status === 'ready'
                : item.status === status,
            );
            const isDropTarget = dragOverStatus === status;
            return (
              <div
                key={status}
                onDragOver={(e) => { e.preventDefault(); if (dragOverStatus !== status) setDragOverStatus(status); }}
                onDragLeave={() => { if (dragOverStatus === status) setDragOverStatus(null); }}
                onDrop={(e) => { e.preventDefault(); void handleDropOnColumn(status); }}
                className={cn(
                  'min-h-[260px] w-[85vw] max-w-[280px] shrink-0 snap-start rounded-[6px] border bg-background p-3 transition-colors md:w-[260px]',
                  isDropTarget ? 'border-primary bg-primary/10 ring-2 ring-primary/30' : 'border-border',
                )}
              >
                <div className="sticky top-0 z-sticky -mx-3 -mt-3 mb-3 flex items-center justify-between gap-2 rounded-t-[6px] border-b border-border bg-background/95 px-3 py-2.5 backdrop-blur">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', statusMeta[status].dot)} />
                    <p className="truncate text-[11px] font-bold uppercase tracking-wide text-foreground">{statusMeta[status].label}</p>
                  </div>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-[6px] bg-muted px-1.5 font-mono-data text-[10px] font-bold text-muted-foreground">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.length === 0 && (
                    status === 'briefing' ? (
                      <button type="button" onClick={() => openCreateDialog('briefing')} className="w-full rounded-[6px] border border-dashed border-primary/45 bg-primary/10 p-3 text-left text-[12px] font-semibold text-foreground hover:border-primary">
                        <Plus className="mb-2 h-4 w-4 text-primary" />
                        Criar primeiro briefing
                      </button>
                    ) : (
                      <div className="rounded-[6px] border border-dashed border-border bg-card p-3 text-[11px] font-medium text-muted-foreground">
                        {isDropTarget ? 'Solte aqui para mover' : 'Arraste cards para esta coluna'}
                      </div>
                    )
                  )}
                  {items.map((item) => (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      draggable
                      onDragStart={(e) => { setDraggingId(item.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', item.id); }}
                      onDragEnd={() => { setDraggingId(null); setDragOverStatus(null); }}
                      onClick={() => setSelected(item)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(item); } }}
                      className={cn(
 'group/card w-full cursor-grab overflow-hidden rounded-[6px] border border-border bg-card text-left transition-all hover:border-primary/50 hover:border-border/80 hover:bg-muted/40 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        draggingId === item.id && 'opacity-40',
                      )}
                      title="Arraste para outra coluna ou clique para abrir"
                    >
                      {/* Cover dominante (4/5) — foco visual no conteúdo */}
                      <CreativePreview creative={item} variant="kanban" />
                      {/* Meta condensada — título + rodapé com 1 linha */}
                      <div className="space-y-1.5 p-2.5">
                        <p className="line-clamp-2 text-[12.5px] font-bold leading-snug text-foreground">
                          {item.title}
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-muted-foreground">
                          <span className="inline-flex items-center gap-1 truncate">
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[6px] bg-muted text-[9px] font-bold text-foreground uppercase">
                              {item.owner.charAt(0)}
                            </span>
                            <span className="truncate">{item.owner.split(' ')[0]}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-data tabular-nums">
                            <CalendarDays className="h-3 w-3" />
                            {formatDate(item.plannedDate)}
                          </span>
                        </div>
                        {item.status === 'waiting_approval' && (
                          <div className="grid grid-cols-2 gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={quickApprovingId === item.id}
                              onClick={(e) => { e.stopPropagation(); void quickApprove(item, 'rejected'); }}
                              className="inline-flex h-10 sm:h-7 items-center justify-center gap-1 rounded-[6px] border border-status-warning/40 bg-status-warning/10 text-[10.5px] font-bold text-foreground hover:border-status-warning hover:bg-status-warning/20 disabled:opacity-50"
                              title="Pedir ajustes (sem comentário)"
                            >
                              <XCircle className="h-3 w-3" />
                              Ajustes
                            </button>
                            <button
                              type="button"
                              disabled={quickApprovingId === item.id}
                              onClick={(e) => { e.stopPropagation(); void quickApprove(item, 'approved'); }}
                              className="inline-flex h-10 sm:h-7 items-center justify-center gap-1 rounded-[6px] border border-status-success/40 bg-status-success/10 text-[10.5px] font-bold text-[hsl(var(--status-success))] hover:border-status-success hover:bg-status-success/20 disabled:opacity-50"
                              title="Aprovar agora"
                            >
                              <BadgeCheck className="h-3 w-3" />
                              Aprovar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          </div>
        </div>
        )}
      </section>
      )}

      {activeTab === 'library' && (
      <section className="rounded-[6px] border border-border bg-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Biblioteca de criativos</h2>
            <p className="mt-1 text-[12px] font-medium text-muted-foreground">Busca, filtros e reconhecimento rápido das peças.</p>
          </div>
          {creatives.length > 0 && (
            <div className="flex flex-col gap-2 md:flex-row">
              <div className="relative md:w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar criativo..." className="bg-card pl-9 placeholder:text-muted-foreground" />
              </div>
              <button
                type="button"
                onClick={() => setShowOnlyOverdue((v) => !v)}
                aria-pressed={showOnlyOverdue}
                disabled={overdueCount === 0 && !showOnlyOverdue}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-[6px] border px-3 text-[12px] font-bold transition-colors',
                  showOnlyOverdue
                    ? 'border-destructive bg-destructive/15 text-destructive'
                    : overdueCount > 0
                      ? 'border-destructive/40 bg-destructive/10 text-destructive hover:border-destructive'
                      : 'border-border bg-card text-muted-foreground opacity-60',
                )}
                title={overdueCount === 0 ? 'Nenhum criativo atrasado' : showOnlyOverdue ? 'Mostrar todos os criativos' : 'Filtrar apenas atrasados'}
              >
                <span className={cn('h-2 w-2 rounded-full', overdueCount > 0 ? 'bg-destructive animate-pulse' : 'bg-muted-foreground/40')} />
                {overdueCount} {overdueCount === 1 ? 'atrasado' : 'atrasados'}
                {showOnlyOverdue && <XCircle className="h-3.5 w-3.5" />}
              </button>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as SocialStatus | 'all')} className="h-9 rounded-[6px] border border-input bg-card px-3 text-sm font-medium text-foreground">
                <option value="all">Todos os status</option>
                {pipeline.map((status) => <option key={status} value={status}>{statusMeta[status].label}</option>)}
              </select>
              <select value={channelFilter} onChange={(event) => setChannelFilter(event.target.value as SocialChannel | 'all')} className="h-9 rounded-[6px] border border-input bg-card px-3 text-sm font-medium text-foreground">
                <option value="all">Todos os canais</option>
                <option value="instagram">Instagram</option>
                <option value="linkedin">LinkedIn</option>
                <option value="both">Ambos</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-3">
          {filteredCreatives.length === 0 && (
            <div className="rounded-[6px] border border-dashed border-border bg-background p-6 text-center">
              <p className="font-display text-lg font-semibold text-foreground">Comece pelo primeiro briefing</p>
              <p className="mx-auto mt-2 max-w-md text-[13px] font-medium text-muted-foreground">A biblioteca será preenchida automaticamente conforme os criativos entrarem no pipeline.</p>
              <Button className="mt-4 gap-2" onClick={() => openCreateDialog('briefing')}>
                <Plus className="h-4 w-4" />
                Criar primeiro briefing
              </Button>
            </div>
          )}
          {filteredCreatives.map((item) => (
            <button key={item.id} onClick={() => setSelected(item)} className="grid gap-3 rounded-[6px] border border-border bg-background p-3 text-left hover:border-primary/40 md:grid-cols-[96px_1fr_auto] md:items-center">
              <CreativePreview creative={item} compact />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-bold text-foreground">{item.title}</p>
                  <span className="rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-semibold text-muted-foreground">{item.format}</span>
                </div>
                <p className="mt-1 text-[12px] font-medium text-muted-foreground">{item.campaign} · Responsável: {item.owner}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status={item.status} />
                  <ChannelBadge channel={item.channel} />
                  <SmartStateBadge creative={item} />
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-semibold text-foreground">
                    <Target className="h-3.5 w-3.5 text-primary" />
                    Prioridade {priorityLabel(item.priority)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[12px] font-bold text-foreground md:justify-end">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatDate(item.plannedDate)}
                <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          ))}
        </div>
      </section>
      )}

      {activeTab === 'assets' && (
      <section className="rounded-[6px] border border-border bg-card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Biblioteca de assets</h2>
            <p className="mt-1 text-[12px] font-medium text-muted-foreground">
              Todos os arquivos e refer�ncias enviados, agrupados para reaproveitar entre criativos.
            </p>
          </div>
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="relative md:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={assetQuery}
                onChange={(event) => setAssetQuery(event.target.value)}
                placeholder="Buscar por nome, criativo, campanha..."
                className="bg-background pl-9 placeholder:text-muted-foreground"
              />
            </div>
            <span className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-border bg-background px-3 text-[12px] font-bold text-foreground">
              <FolderOpen className="h-3.5 w-3.5 text-primary" />
              {assets.length} {assets.length === 1 ? 'asset' : 'assets'}
            </span>
          </div>
        </div>

        {(() => {
          const normalizedAssetQuery = normalizeText(assetQuery);
          const enriched = assets
            .map((asset) => {
              const owner = creatives.find((c) => c.id === asset.creativeId);
              return { asset, owner };
            })
            .filter(({ asset, owner }) => {
              if (!normalizedAssetQuery) return true;
              const haystack = `${asset.name} ${asset.description} ${owner?.title ?? ''} ${owner?.campaign ?? ''}`;
              return normalizeText(haystack).includes(normalizedAssetQuery);
            });

          if (assets.length === 0) {
            return (
              <div className="mt-5 rounded-[6px] border border-dashed border-border bg-background p-6 text-center">
                <FolderOpen className="mx-auto h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground" />
                <p className="mt-3 font-display text-lg font-semibold text-foreground">
                  Nenhum asset enviado ainda
                </p>
                <p className="mx-auto mt-2 max-w-md text-[13px] font-medium text-muted-foreground">
                  Anexe arquivos ou cole refer�ncias dentro de qualquer criativo. Eles aparecem aqui
                  agrupados para voc� reaproveitar entre posts.
                </p>
              </div>
            );
          }

          if (enriched.length === 0) {
            return (
              <div className="mt-5 rounded-[6px] border border-dashed border-border bg-background p-5 text-center text-[13px] font-medium text-muted-foreground">
                Nenhum asset bate com a busca.
              </div>
            );
          }

          return (
            <div className="mt-5 grid gap-2">
              {enriched.map(({ asset, owner }) => (
                <div
                  key={asset.id}
                  className="grid gap-3 rounded-[6px] border border-border bg-background p-3 md:grid-cols-[1fr_auto_auto] md:items-center"
                >
                  <button
                    type="button"
                    onClick={() => openAsset(asset)}
                    className="flex min-w-0 items-center gap-3 text-left hover:text-foreground"
                  >
                    <span className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-border bg-card',
                      asset.type === 'file' ? 'text-primary' : 'text-foreground',
                    )}>
                      {asset.type === 'file' ? <FileText className="h-4 w-4" /> : <Link className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold text-foreground">{asset.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold text-muted-foreground">
                        {asset.type === 'file' ? 'Arquivo privado' : 'Refer�ncia externa'} � {formatDate(asset.createdAt.slice(0, 10))}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => owner && setSelected(owner)}
                    disabled={!owner}
                    className="rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-bold text-foreground hover:border-primary/40 disabled:opacity-50"
                    title={owner ? `Abrir criativo: ${owner.title}` : 'Criativo n�o encontrado'}
                  >
                    {owner ? owner.title : 'Sem criativo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openAsset(asset)}
                    className="inline-flex h-10 sm:h-8 items-center gap-1 rounded-[6px] border border-border bg-card px-3 text-[11px] font-bold text-foreground hover:border-primary/40"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir
                  </button>
                </div>
              ))}
            </div>
          );
        })()}
      </section>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto p-0">
          {selected && (
            <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="border-b border-border bg-background p-5 lg:border-b-0 lg:border-r">
                <CreativePreview creative={selected} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <StatusBadge status={selected.status} />
                  <ChannelBadge channel={selected.channel} />
                  <SmartStateBadge creative={selected} />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-[6px] border border-border bg-card p-3">
                    <UserRound className="h-4 w-4 text-primary" />
                    <p className="mt-2 text-[11px] font-bold uppercase text-muted-foreground">Responsável</p>
                    <p className="text-[13px] font-semibold text-foreground">{selected.owner}</p>
                  </div>
                  <div className="rounded-[6px] border border-border bg-card p-3">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    <p className="mt-2 text-[11px] font-bold uppercase text-muted-foreground">Data</p>
                    <p className="text-[13px] font-semibold text-foreground">{formatDate(selected.plannedDate)}</p>
                  </div>
                </div>
              </div>

              <div className="p-5">
                <DialogHeader>
                  <DialogTitle className="pr-8 text-xl text-foreground">{selected.title}</DialogTitle>
                </DialogHeader>
                <p className="mt-2 text-[13px] font-medium text-muted-foreground">{selected.campaign} · {selected.format}</p>

                <div className="mt-5 space-y-4">
                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                      <MessageSquareText className="h-4 w-4 text-primary" />
                      Copy sugerida
                    </div>
                    <p className="mt-3 text-[14px] font-medium leading-relaxed text-foreground">{selected.caption}</p>
                  </div>

                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                      <FileText className="h-4 w-4 text-primary" />
                      Observações internas
                    </div>
                    <p className="mt-3 text-[13px] font-medium leading-relaxed text-muted-foreground">{selected.notes}</p>
                  </div>

                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                        <Upload className="h-4 w-4 text-primary" />
                        Anexos e referências
                      </div>
                      <label className="inline-flex h-10 sm:h-8 cursor-pointer items-center gap-2 rounded-[6px] border border-border bg-card px-3 text-[12px] font-bold text-foreground hover:border-primary/40">
                        <Upload className="h-3.5 w-3.5 text-primary" />
                        Anexar
                        <input type="file" className="hidden" disabled={savingAsset} onChange={(event) => { const file = event.target.files?.[0]; if (file) uploadAsset(file); event.currentTarget.value = ''; }} />
                      </label>
                    </div>
                    <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                      <Input value={referenceName} onChange={(event) => setReferenceName(event.target.value)} placeholder="Nome da referência" className="bg-card" />
                      <Input value={referenceUrl} onChange={(event) => setReferenceUrl(event.target.value)} placeholder="https://..." className="bg-card" />
                      <Button type="button" variant="outline" onClick={addReference} disabled={savingAsset || !referenceUrl.trim()}>
                        <Link className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-4 grid gap-2">
                      {selectedAssets.length === 0 && <p className="rounded-[6px] border border-dashed border-border bg-card p-3 text-[12px] font-medium text-muted-foreground">Nenhum anexo ou referência ainda.</p>}
                      {selectedAssets.map((asset) => (
                        <button key={asset.id} type="button" onClick={() => openAsset(asset)} className="flex items-center justify-between gap-3 rounded-[6px] border border-border bg-card p-3 text-left hover:border-primary/40">
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-bold text-foreground">{asset.name}</span>
                            <span className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">{asset.type === 'file' ? <FileText className="h-3.5 w-3.5" /> : <Link className="h-3.5 w-3.5" />}{asset.type === 'file' ? 'Arquivo privado' : 'Referência externa'}</span>
                          </span>
                          <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      Checklist
                    </div>
                    <div className="mt-3 space-y-2">
                      {selected.checklist.map((item) => (
                        <div key={item.label} className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                          <span className={cn('flex h-5 w-5 items-center justify-center rounded-[6px] border', item.done ? 'border-[hsl(var(--status-success)/0.4)] bg-[hsl(var(--status-success)/0.12)] text-[hsl(var(--status-success))]' : 'border-border bg-card text-muted-foreground')}>
                            {item.done && <CheckCircle2 className="h-3.5 w-3.5" />}
                          </span>
                          {item.label}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                        <ThumbsUp className="h-4 w-4 text-primary" />
                        Aprovação
                      </div>
                      <span className={cn('rounded-[6px] border px-2 py-1 text-[11px] font-bold', selected.approvalStatus === 'approved' && 'border-[hsl(var(--status-success)/0.35)] bg-[hsl(var(--status-success)/0.12)] text-[hsl(var(--status-success))]', selected.approvalStatus === 'rejected' && 'border-[hsl(var(--status-warning)/0.4)] bg-[hsl(var(--status-warning)/0.14)] text-foreground', selected.approvalStatus === 'pending' && 'border-border bg-card text-muted-foreground')}>{approvalLabel(selected.approvalStatus)}</span>
                    </div>
                    {selected.approvalNote && <p className="mt-3 rounded-[6px] border border-border bg-card p-3 text-[13px] font-medium leading-relaxed text-foreground">{selected.approvalNote}</p>}
                    {selected.approvedAt && <p className="mt-2 text-[11px] font-semibold text-muted-foreground">Aprovado em {formatDateTime(selected.approvedAt)}</p>}
                    <Textarea value={approvalNote} onChange={(event) => setApprovalNote(event.target.value)} placeholder="Observação da decisão..." className="mt-3 min-h-20 bg-card text-[13px]" />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" variant="outline" onClick={() => submitApproval('rejected')} disabled={savingApproval}>
                        <XCircle className="h-4 w-4" />
                        Pedir ajustes
                      </Button>
                      <Button type="button" onClick={() => submitApproval('approved')} disabled={savingApproval}>
                        <BadgeCheck className="h-4 w-4" />
                        Aprovar
                      </Button>
                    </div>
                  </div>

                  {(() => {
                    const creativeVersions = versions.filter((v) => v.creativeId === selected.id);
                    if (creativeVersions.length === 0) return null;
                    return (
                      <div className="rounded-[6px] border border-border bg-background p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                            <History className="h-4 w-4 text-primary" />
                            Hist�rico de vers�es
                          </div>
                          <span className="rounded-[6px] border border-border bg-card px-2 py-1 text-[11px] font-bold text-foreground">
                            {creativeVersions.length} {creativeVersions.length === 1 ? 'snapshot' : 'snapshots'}
                          </span>
                        </div>
                        <div className="mt-3 space-y-2">
                          {creativeVersions.map((version) => (
                            <div key={version.id} className="rounded-[6px] border border-border bg-card p-3">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                  <XCircle className="h-3.5 w-3.5 text-[hsl(var(--status-warning))]" />
                                  Ajustes pedidos
                                </span>
                                <span>{formatDateTime(version.createdAt)}</span>
                              </div>
                              {version.approvalNote && (
                                <p className="mt-2 text-[12px] font-semibold text-foreground">
                                  �{version.approvalNote}�
                                </p>
                              )}
                              <p className="mt-2 line-clamp-3 text-[12px] font-medium leading-relaxed text-muted-foreground">
                                <span className="font-bold text-foreground">Copy anterior:</span> {version.caption || 'sem copy'}
                              </p>
                              {version.coverUrl && (
                                <a href={version.coverUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline">
                                  <ExternalLink className="h-3 w-3" />
                                  Ver capa anterior
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="rounded-[6px] border border-border bg-background p-4">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                      <MessageCircle className="h-4 w-4 text-primary" />
                      Comentários
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Input value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Adicionar comentário interno..." className="bg-card" />
                      <Button type="button" onClick={addComment} disabled={savingComment || !commentDraft.trim()}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-4 space-y-2">
                      {selectedComments.length === 0 && <p className="rounded-[6px] border border-dashed border-border bg-card p-3 text-[12px] font-medium text-muted-foreground">Nenhum comentário ainda.</p>}
                      {selectedComments.map((comment) => (
                        <div key={comment.id} className="rounded-[6px] border border-border bg-card p-3">
                          <div className="flex items-center justify-between gap-3 text-[11px] font-bold text-muted-foreground">
                            <span>{comment.authorName}</span>
                            <span>{formatDateTime(comment.createdAt)}</span>
                          </div>
                          <p className="mt-2 text-[13px] font-medium leading-relaxed text-foreground">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => openEditDialog(selected)}>
                      <Pencil className="h-4 w-4" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => moveSelectedTo('approved')}
                      disabled={selected.status === 'approved' || selected.status === 'ready'}
                    >
                      <BadgeCheck className="h-4 w-4" />
                      Marcar aprovado · pronto
                    </Button>
                    <Button onClick={() => moveSelectedTo('posted')} disabled={selected.status === 'posted'}>
                      <Send className="h-4 w-4" />
                      Marcar postado
                    </Button>
                    {selected.postUrl && (
                      <Button variant="ghost" onClick={() => window.open(selected.postUrl, '_blank')}>
                        <ArrowUpRight className="h-4 w-4" />
                        Abrir post
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) { setFormError(''); setEditingId(null); } }}>
        <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto p-0">
          <form onSubmit={createCreative} noValidate>
            <div className="border-b border-border bg-background p-5 md:p-6">
              <DialogHeader>
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border border-primary/35 bg-primary/10 text-primary">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl text-foreground">{editingId ? 'Editar criativo' : 'Novo criativo'}</DialogTitle>
                    <DialogDescription className="mt-1 text-[14px] font-medium">
                      {editingId ? 'Atualize contexto, prioridade, status e conteúdo do criativo.' : 'Registre a peça com contexto, prioridade e data antes de entrar no pipeline.'}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
            </div>

            <div className="grid gap-0 lg:grid-cols-[1fr_360px]">
              <div className="space-y-4 p-5 md:p-6">
                <section className="rounded-[6px] border border-border bg-background p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-foreground">Identificação</h3>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="creative-title" className="text-[12px] font-bold text-foreground">Título obrigatório</Label>
                      <Input id="creative-title" value={form.title} onChange={(event) => { setForm({ ...form, title: event.target.value }); setFormError(''); }} placeholder="Ex: Case de obra industrial" className={cn('h-11 bg-card text-[15px]', formError && 'border-destructive focus-visible:ring-destructive')} />
                      {formError && <p className="text-[12px] font-semibold text-destructive">{formError}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="creative-campaign" className="text-[12px] font-bold text-foreground">Campanha</Label>
                      <Input id="creative-campaign" value={form.campaign} onChange={(event) => setForm({ ...form, campaign: event.target.value })} placeholder="Ex: Autoridade técnica" className="h-11 bg-card text-[15px]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="creative-format" className="text-[12px] font-bold text-foreground">Formato</Label>
                      <Input id="creative-format" value={form.format} onChange={(event) => setForm({ ...form, format: event.target.value })} placeholder="Post, Reels, carrossel..." className="h-11 bg-card text-[15px]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="creative-owner" className="text-[12px] font-bold text-foreground">Responsável</Label>
                      <select id="creative-owner" value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value as 'João' | 'Lucas' })} className="h-11 w-full rounded-[6px] border border-input bg-card px-3 text-[15px] font-semibold text-foreground">
                        <option value="João">João</option>
                        <option value="Lucas">Lucas</option>
                      </select>
                    </div>
                  </div>
                </section>

                <section className="rounded-[6px] border border-border bg-background p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-foreground">Planejamento</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-[12px] font-bold text-foreground">Canal</Label>
                      <div className="grid gap-2 md:grid-cols-3">
                        {channelOptions.map((option) => (
                          <button key={option.value} type="button" onClick={() => setForm({ ...form, channel: option.value })} className={cn('rounded-[6px] border bg-card p-3 text-left transition-colors hover:border-primary/45', form.channel === option.value ? 'border-primary bg-primary/10' : 'border-border')}>
                            <option.icon className="h-4 w-4 text-primary" />
                            <p className="mt-2 text-[13px] font-bold text-foreground">{option.label}</p>
                            <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted-foreground">{option.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="creative-date" className="text-[12px] font-bold text-foreground">Data planejada</Label>
                        <Input id="creative-date" type="date" value={form.plannedDate} onChange={(event) => setForm({ ...form, plannedDate: event.target.value })} className="h-11 bg-card text-[15px] font-semibold" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="creative-status" className="text-[12px] font-bold text-foreground">Status inicial</Label>
                        <select id="creative-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as SocialStatus })} className="h-11 w-full rounded-[6px] border border-input bg-card px-3 text-[15px] font-semibold text-foreground">
                          {pipeline.map((status) => <option key={status} value={status}>{statusMeta[status].label}</option>)}
                          {/* Compatibilidade: se o criativo ainda estiver em 'ready' legado, mantemos a opção visível para não quebrar a edição. */}
                          {!pipeline.includes(form.status) && (
                            <option value={form.status}>{statusMeta[form.status]?.label ?? form.status}</option>
                          )}
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[12px] font-bold text-foreground">Prioridade</Label>
                      <div className="grid gap-2 md:grid-cols-3">
                        {priorityOptions.map((option) => (
                          <button key={option.value} type="button" onClick={() => setForm({ ...form, priority: option.value })} className={cn('rounded-[6px] border bg-card p-3 text-left transition-colors hover:border-primary/45', form.priority === option.value ? 'border-primary bg-primary/10' : 'border-border')}>
                            <p className="text-[13px] font-bold text-foreground">{option.label}</p>
                            <p className="mt-1 text-[11px] font-medium leading-relaxed text-muted-foreground">{option.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-[6px] border border-border bg-background p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <MessageSquareText className="h-4 w-4 text-primary" />
                    <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-foreground">Conteúdo</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="creative-caption" className="text-[12px] font-bold text-foreground">Copy sugerida</Label>
                      <Textarea id="creative-caption" value={form.caption} onChange={(event) => setForm({ ...form, caption: event.target.value })} placeholder="Legenda, ideia central ou texto base do post..." className="min-h-28 bg-card text-[14px]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="creative-cover" className="text-[12px] font-bold text-foreground">Imagem de capa (URL)</Label>
                      <Input
                        id="creative-cover"
                        type="url"
                        value={form.coverUrl}
                        onChange={(event) => setForm({ ...form, coverUrl: event.target.value })}
                        placeholder="https://... (cole o link da imagem do criativo)"
                        className="h-11 bg-card text-[14px]"
                      />
                      <p className="text-[11px] font-medium text-muted-foreground">Cole a URL pública da imagem ou capa do post. Aparece no kanban, biblioteca e calendário.</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="creative-notes" className="text-[12px] font-bold text-foreground">Observações internas</Label>
                      <Textarea id="creative-notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Referências, pendências, pontos de aprovação..." className="min-h-24 bg-card text-[14px]" />
                    </div>
                  </div>
                </section>
              </div>

              <aside className="border-t border-border bg-background p-5 lg:border-l lg:border-t-0 md:p-6">
                <div className="sticky top-5 space-y-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Prévia do criativo</p>
                    <div className="mt-3 rounded-[6px] border border-border bg-card p-3">
                      <CreativePreview creative={{ id: 'preview', title: form.title.trim() || 'Título do criativo', campaign: form.campaign.trim() || 'Campanha Social HUB', channel: form.channel, format: form.format.trim() || 'Post', owner: form.owner, status: form.status, priority: form.priority, plannedDate: form.plannedDate, caption: form.caption, notes: form.notes, coverUrl: form.coverUrl.trim() || undefined, approvalStatus: 'pending', approvalNote: '', checklist: buildChecklist(form.status, form.format, form.customChecklist), previewTone: previewToneFromStatus(form.status) }} />
                    </div>
                  </div>
                  <div className="rounded-[6px] border border-border bg-card p-4">
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge status={form.status} />
                      <ChannelBadge channel={form.channel} />
                    </div>
                    <div className="mt-4 grid gap-3 text-[12px] font-semibold">
                      <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Responsável</span><span className="text-foreground">{form.owner}</span></div>
                      <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Prioridade</span><span className="text-foreground">{priorityLabel(form.priority)}</span></div>
                      <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Data</span><span className="text-foreground">{formatDate(form.plannedDate)}</span></div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>

            <DialogFooter className="border-t border-border bg-background p-5 md:p-6">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={savingCreative}>Cancelar</Button>
              <Button type="submit" className="gap-2" disabled={savingCreative}><Sparkles className="h-4 w-4" />{savingCreative ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar criativo'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isOnboardingOpen} onOpenChange={(open) => !open && finishOnboarding()}>
        <DialogContent className="max-w-3xl p-0">
          <div className="border-b border-border bg-background p-5 md:p-6">
            <DialogHeader>
              <DialogTitle className="text-2xl text-foreground">Tour guiado do Social Hub</DialogTitle>
              <DialogDescription>Uma passada rápida pelo fluxo real: briefing, alertas, pipeline, calendário e ficha do criativo.</DialogDescription>
            </DialogHeader>
          </div>
          <div className="grid gap-0 md:grid-cols-[220px_1fr]">
            <div className="border-b border-border bg-background p-4 md:border-b-0 md:border-r">
              <div className="space-y-2">
                {onboardingSteps.map((step, index) => (
                  <button key={step.title} type="button" onClick={() => setOnboardingStep(index)} className={cn('flex w-full items-center gap-2 rounded-[6px] border p-2 text-left text-[12px] font-bold transition-colors', onboardingStep === index ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40')}>
                    <span className="flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-[6px] border border-border bg-background font-mono text-[11px]">{index + 1}</span>
                    <span className="line-clamp-2">{step.title}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="p-5 md:p-6">
              {(() => {
                const step = onboardingSteps[onboardingStep];
                const Icon = step.icon;
                return (
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border border-primary/35 bg-primary/10 text-primary">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-[6px] border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-muted-foreground">{onboardingStep + 1} de {onboardingSteps.length}</span>
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-bold text-foreground">{step.title}</h3>
                    <p className="mt-3 text-[14px] font-medium leading-relaxed text-muted-foreground">{step.text}</p>
                    <div className="mt-5 rounded-[6px] border border-border bg-background p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Sinal na tela</p>
                      <p className="mt-2 text-[14px] font-bold text-foreground">{step.signal}</p>
                    </div>
                    <div className="mt-5 h-2 overflow-hidden rounded-[6px] bg-muted">
                      <div className="h-full rounded-[6px] bg-primary transition-all" style={{ width: `${((onboardingStep + 1) / onboardingSteps.length) * 100}%` }} />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
          <DialogFooter className="border-t border-border bg-background p-5 md:p-6">
            <Button type="button" variant="outline" onClick={() => setOnboardingStep((current) => Math.max(0, current - 1))} disabled={onboardingStep === 0}>
              <ChevronLeft className="h-4 w-4" />
              Voltar
            </Button>
            {onboardingStep < onboardingSteps.length - 1 ? (
              <Button type="button" onClick={() => setOnboardingStep((current) => Math.min(onboardingSteps.length - 1, current + 1))}>
                Próximo
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={finishOnboarding}>Começar</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </div>
  );
}
