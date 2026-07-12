import { useState, useMemo, useEffect, useRef, useId } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronRight, Database, Download, FilePlus, FileEdit, Search, Shield, Trash2, Activity, ArrowRight, ArrowUpDown, ChevronLeft, Copy, Check } from 'lucide-react';
import { Mail, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuditLogs, fetchAllAuditLogs, type AuditAction, type AuditPeriod, type AuditLogEntry } from '@/hooks/useAuditLogs';
import { toast } from 'sonner';
import { useCountUp } from '@/hooks/useCountUp';
import { cn } from '@/lib/utils';

/* ── Motion presets ───────────────────────────────────── */

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
};

/* ── Constants ────────────────────────────────────────── */

const TABLE_LABELS: Record<string, string> = {
  projects: 'Projetos',
  stages: 'Etapas',
  clients: 'Clientes',
  costs: 'Custos',
  installments: 'Parcelas',
  payments: 'Pagamentos',
  documents: 'Documentos',
  approvals: 'Aprovações',
  calls: 'Reuniões',
  updates: 'Atualizações',
  comments: 'Comentários',
  checklist_items: 'Checklist',
  team_members: 'Equipe',
  profiles: 'Perfis',
  notifications: 'Notificações',
  user_roles: 'Papéis',
  client_users: 'Vínc. Clientes',
  conversations: 'Conversas',
  conversation_members: 'Membros Conv.',
  messages: 'Mensagens',
  message_reactions: 'Reações',
  message_reads: 'Leituras',
  project_photos: 'Fotos',
  tickets: 'Chamados',
  social_creative_assets: 'Assets Social Hub',
  social_creative_versions: 'Versões Social Hub',
  board_materials: 'Placa de Obra',
  purchase_orders: 'Pedidos de Compra',
  purchase_items: 'Itens de Compra',
  inventory_logs: 'Estoque',
  calendar_events: 'Agenda',
};

const ACTION_CONFIG: Record<AuditAction, { label: string; color: string; bg: string; Icon: typeof FilePlus }> = {
  INSERT: { label: 'Criação', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', Icon: FilePlus },
  UPDATE: { label: 'Atualização', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-500/10', Icon: FileEdit },
  DELETE: { label: 'Exclusão', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10', Icon: Trash2 },
};

const DOT_COLORS: Record<AuditAction, string> = {
  INSERT: 'bg-emerald-500',
  UPDATE: 'bg-orange-500',
  DELETE: 'bg-red-500',
};

/* ── KPI Card (matching ClientSummaryStrip pattern) ──── */

function KpiCard({ value, label, interpretation, tone = 'neutral' }: {
  value: string;
  label: string;
  interpretation: string;
  tone?: 'neutral' | 'warning' | 'positive' | 'danger';
}) {
  const toneStyles = {
    neutral: { text: 'text-muted-foreground', dot: 'bg-muted-foreground/40' },
    warning: { text: 'text-orange-600 dark:text-orange-400', dot: 'bg-orange-500' },
    positive: { text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
    danger: { text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' },
  }[tone];

  return (
    <motion.div variants={fadeUp}>
      <div className="relative overflow-hidden rounded-[6px] border border-border bg-card p-5 min-w-0 transition-all duration-200">
        <div className="flex items-start justify-between gap-3 mb-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55">
            {label}
          </p>
        </div>

        <p className="text-[22px] font-bold text-foreground tracking-tight font-mono-data leading-none truncate">
          {value}
        </p>

        <div className="flex items-center gap-1.5 mt-3">
          <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', toneStyles.dot)} />
          <p className={cn('text-[11px] font-medium leading-snug', toneStyles.text)}>
            {interpretation}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ── Entry Row ────────────────────────────────────────── */

/** Escapa metacaracteres para uso literal em RegExp. */
function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Realça (mark) ocorrências case-insensitive de qualquer termo em `terms`. */
function Highlight({ text, terms, className }: { text: string; terms: string[]; className?: string }) {
  const clean = terms.map(t => t.trim()).filter(Boolean);
  if (!text || clean.length === 0) return <>{text}</>;
  const re = new RegExp(`(${clean.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        re.test(p) ? (
          <mark
            key={i}
            className={cn(
              'bg-primary/20 text-foreground rounded-[3px] px-0.5 -mx-0.5',
              className,
            )}
          >
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

function EntryRow({
  entry,
  onOpen,
  searchTerms,
  emailTerms,
}: {
  entry: AuditLogEntry;
  onOpen: (e: AuditLogEntry) => void;
  searchTerms: string[];
  emailTerms: string[];
}) {
  const cfg = ACTION_CONFIG[entry.action];
  const tableLabel = TABLE_LABELS[entry.table_name] || entry.table_name;
  const time = format(parseISO(entry.created_at), 'HH:mm:ss');
  const shortId = entry.record_id.length > 8 ? entry.record_id.slice(0, 8) + '…' : entry.record_id;
  const emailAllTerms = [...emailTerms, ...searchTerms];

  return (
    <div>
      <button
        onClick={() => onOpen(entry)}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-[6px] hover:bg-accent/30 transition-colors cursor-pointer text-left bg-transparent border-none active:scale-[0.985]"
      >
        {/* Dot */}
        <span className={cn('shrink-0 w-2 h-2 rounded-full', DOT_COLORS[entry.action])} />

        {/* Action badge */}
        <span className={cn('shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold rounded-[6px] px-2 py-0.5', cfg.bg, cfg.color)}>
          <cfg.Icon className="h-3 w-3" />
          {cfg.label}
        </span>

        {/* Table + record */}
        <span className="text-sm font-medium text-foreground truncate">
          <Highlight text={tableLabel} terms={searchTerms} />
        </span>
        <span className="text-[11px] font-mono-data text-muted-foreground/60 shrink-0">
          #<Highlight text={shortId} terms={searchTerms} />
        </span>

        {/* Spacer */}
        <span className="flex-1" />

        {/* User */}
        <span className="flex flex-col items-end min-w-0 max-w-[200px]">
          <span className="text-[11px] text-muted-foreground truncate w-full text-right">
            <Highlight text={entry.user_name} terms={searchTerms} />
          </span>
          {entry.user_email && (
            <span className="text-[10px] font-mono-data text-muted-foreground/50 truncate w-full text-right">
              <Highlight text={entry.user_email} terms={emailAllTerms} />
            </span>
          )}
        </span>

        {/* Time */}
        <span className="text-[11px] font-mono-data text-muted-foreground/50 shrink-0">{time}</span>

        {/* Chevron */}
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40" />
      </button>
    </div>
  );
}

/* ── Detail Dialog ────────────────────────────────────── */

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function DiffRow({ label, before, after }: { label: string; before: unknown; after: unknown }) {
  const changed = formatValue(before) !== formatValue(after);
  const [copied, setCopied] = useState<'before' | 'after' | null>(null);
  const copy = async (which: 'before' | 'after', value: unknown) => {
    const s = formatValue(value);
    if (s === '—') return;
    try {
      await navigator.clipboard.writeText(s);
      setCopied(which);
      toast.success('Copiado para a área de transferência');
      setTimeout(() => setCopied(c => (c === which ? null : c)), 1500);
    } catch {
      toast.error('Não foi possível copiar');
    }
  };
  const CopyBtn = ({ which, value }: { which: 'before' | 'after'; value: unknown }) => {
    const disabled = formatValue(value) === '—';
    const isCopied = copied === which;
    return (
      <button
        type="button"
        onClick={() => copy(which, value)}
        disabled={disabled}
        aria-label={`Copiar valor ${which === 'before' ? 'anterior' : 'atual'} de ${label}`}
        title={disabled ? 'Nada para copiar' : 'Copiar'}
        className={cn(
          'inline-flex items-center justify-center h-6 w-6 rounded-[6px] border border-border/60 bg-background/60',
          'text-muted-foreground hover:text-foreground hover:bg-accent/40 transition-colors',
          'disabled:opacity-40 disabled:cursor-not-allowed shrink-0'
        )}
      >
        {isCopied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
      </button>
    );
  };
  return (
    <div className="grid grid-cols-[140px_1fr] gap-3 items-start py-2 border-b border-border/40 last:border-0">
      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider pt-1">{label}</p>
      <div className="flex items-center gap-2 flex-wrap">
        <span className={cn(
          'inline-flex items-center rounded-[6px] px-2 py-1 text-[12px] font-mono-data border',
          changed ? 'bg-muted/60 text-muted-foreground line-through border-border/60' : 'bg-muted/40 text-muted-foreground border-border/40'
        )}>
          {formatValue(before)}
        </span>
        <CopyBtn which="before" value={before} />
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
        <span className={cn(
          'inline-flex items-center rounded-[6px] px-2 py-1 text-[12px] font-mono-data border',
          changed ? 'bg-primary/10 text-primary border-primary/40' : 'bg-muted/40 text-muted-foreground border-border/40'
        )}>
          {formatValue(after)}
        </span>
        <CopyBtn which="after" value={after} />
      </div>
    </div>
  );
}

function DetailDialog({ entry, onClose }: { entry: AuditLogEntry | null; onClose: () => void }) {
  const open = !!entry;
  const cfg = entry ? ACTION_CONFIG[entry.action] : null;
  const tableLabel = entry ? (TABLE_LABELS[entry.table_name] || entry.table_name) : '';
  const when = entry ? format(parseISO(entry.created_at), "dd 'de' MMMM, yyyy 'às' HH:mm:ss", { locale: ptBR }) : '';
  // Foco inicial explícito no botão "Fechar" — evita que o Radix
  // aterrisse em um elemento arbitrário (ex.: <details>) e dá ao
  // usuário de teclado uma saída óbvia. Esc já é tratado pelo Radix.
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const permissionsHeadingId = useId();

  const pick = (obj: unknown, key: string): unknown => {
    if (obj && typeof obj === 'object' && key in (obj as Record<string, unknown>)) {
      return (obj as Record<string, unknown>)[key];
    }
    return undefined;
  };

  const oldRole = entry ? pick(entry.old_value, 'role') : undefined;
  const newRole = entry ? pick(entry.new_value, 'role') : undefined;
  const oldLevel = entry ? pick(entry.old_value, 'internal_access_level') : undefined;
  const newLevel = entry ? pick(entry.new_value, 'internal_access_level') : undefined;

  const hasRoleChange = oldRole !== undefined || newRole !== undefined;
  const hasLevelChange = oldLevel !== undefined || newLevel !== undefined;
  const isPermissionEvent = entry?.table_name === 'user_roles' || hasRoleChange || hasLevelChange;

  return (
    <Dialog open={open} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent
        className="max-w-2xl"
        aria-label={entry ? `Detalhes de ${cfg?.label ?? ''} em ${tableLabel}` : undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          closeBtnRef.current?.focus();
        }}
      >
        {entry && cfg && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span className={cn('inline-flex items-center gap-1 text-[11px] font-semibold rounded-[6px] px-2 py-0.5', cfg.bg, cfg.color)}>
                  <cfg.Icon className="h-3 w-3" />
                  {cfg.label}
                </span>
                <span className="text-[11px] font-mono-data text-muted-foreground">{tableLabel}</span>
              </div>
              <DialogTitle>Detalhes da operação — {cfg.label} em {tableLabel}</DialogTitle>
              <DialogDescription>
                Registro imutável de auditoria. Pressione Esc para fechar.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4" role="region" aria-label="Conteúdo do registro de auditoria">
              {/* Who / When */}
              <div className="rounded-[6px] border border-border bg-muted/30 p-4 space-y-2">
                <div className="grid grid-cols-[100px_1fr] gap-3 items-baseline">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Quem</p>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{entry.user_name}</p>
                    {entry.user_email && (
                      <p className="text-[11px] font-mono-data text-muted-foreground/70 truncate">{entry.user_email}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-[100px_1fr] gap-3 items-baseline">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Quando</p>
                  <p className="text-sm text-foreground">{when}</p>
                </div>
                <div className="grid grid-cols-[100px_1fr] gap-3 items-baseline">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Registro</p>
                  <p className="text-[11px] font-mono-data text-muted-foreground break-all">{entry.record_id}</p>
                </div>
              </div>

              {/* Permission diff (role / internal_access_level) */}
              {isPermissionEvent && (
                <section
                  className="rounded-[6px] border border-border bg-card p-4"
                  aria-labelledby={permissionsHeadingId}
                >
                  <p
                    id={permissionsHeadingId}
                    className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2"
                  >
                    Alteração de permissões
                  </p>
                  <DiffRow label="Role" before={oldRole} after={newRole} />
                  <DiffRow label="Nível interno" before={oldLevel} after={newLevel} />
                </section>
              )}

              {/* Full payload */}
              <details className="rounded-[6px] border border-border bg-muted/20 p-3">
                <summary
                  className="cursor-pointer text-[11px] font-semibold text-muted-foreground uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[6px]"
                  aria-label="Mostrar ou ocultar payload completo do registro"
                >
                  Ver payload completo
                </summary>
                {entry.action === 'UPDATE' && entry.old_value && entry.new_value ? (
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-2">Antes</p>
                      <pre className="text-[11px] font-mono-data text-muted-foreground whitespace-pre-wrap break-all max-h-64 overflow-auto leading-relaxed">
                        {JSON.stringify(entry.old_value, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-2">Depois</p>
                      <pre className="text-[11px] font-mono-data text-foreground whitespace-pre-wrap break-all max-h-64 overflow-auto leading-relaxed">
                        {JSON.stringify(entry.new_value, null, 2)}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <pre className="text-[11px] font-mono-data text-foreground whitespace-pre-wrap break-all max-h-64 overflow-auto leading-relaxed mt-3">
                    {JSON.stringify(entry.new_value || entry.old_value, null, 2)}
                  </pre>
                )}
              </details>

              <div className="flex justify-end pt-2">
                <Button
                  ref={closeBtnRef}
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  aria-label="Fechar detalhes do registro de auditoria"
                >
                  Fechar
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ── Main Component ───────────────────────────────────── */

export default function AuditTab() {
  // Persistência dos filtros/ordenação/paginação na URL — permite compartilhar
  // links e usar voltar/avançar do navegador sem perder o contexto.
  const [searchParams, setSearchParams] = useSearchParams();
  type SortKey = 'date_desc' | 'date_asc' | 'user_asc' | 'user_desc';
  const isSortKey = (v: string): v is SortKey =>
    v === 'date_desc' || v === 'date_asc' || v === 'user_asc' || v === 'user_desc';
  const isAction = (v: string): v is AuditAction | 'ALL' =>
    v === 'ALL' || v === 'INSERT' || v === 'UPDATE' || v === 'DELETE';
  const isPeriod = (v: string): v is AuditPeriod =>
    v === '7' || v === '30' || v === '90' || v === 'all';

  const initialAction = (searchParams.get('action') ?? '').toUpperCase();
  const initialPeriod = searchParams.get('period') ?? '';
  const initialSort = searchParams.get('sort') ?? '';
  const initialPageSize = Number(searchParams.get('size') ?? '');
  const initialPage = Number(searchParams.get('page') ?? '');

  const [actionFilter, setActionFilter] = useState<AuditAction | 'ALL'>(
    isAction(initialAction) ? initialAction : 'ALL'
  );
  const [tableFilter, setTableFilter] = useState(searchParams.get('table') || 'all');
  const [period, setPeriod] = useState<AuditPeriod>(isPeriod(initialPeriod) ? initialPeriod : '30');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [emailFilter, setEmailFilter] = useState(searchParams.get('email') ?? '');
  const [page, setPage] = useState(Number.isFinite(initialPage) && initialPage > 0 ? initialPage : 1);
  const [pageSize, setPageSize] = useState<number>(
    [25, 50, 100, 200].includes(initialPageSize) ? initialPageSize : 50
  );
  const [sortBy, setSortBy] = useState<SortKey>(isSortKey(initialSort) ? initialSort : 'date_desc');
  const [detailEntry, setDetailEntry] = useState<AuditLogEntry | null>(null);
  const [exportingAll, setExportingAll] = useState<false | 'csv' | 'xlsx'>(false);

  // Debounce de 250ms — suficiente para não bloquear digitação sem atrasar
  // percepção do resultado. Mantém correspondência parcial (case-insensitive).
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Sincroniza o estado atual → URL (sem push, para não poluir histórico
  // a cada tecla; usamos `replace` no debounced `searchQuery`).
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    const setOrDel = (k: string, v: string, def: string) => {
      if (v && v !== def) next.set(k, v); else next.delete(k);
    };
    setOrDel('action', actionFilter, 'ALL');
    setOrDel('table', tableFilter, 'all');
    setOrDel('period', period, '30');
    setOrDel('sort', sortBy, 'date_desc');
    setOrDel('size', String(pageSize), '50');
    setOrDel('page', String(page), '1');
    setOrDel('email', emailFilter.trim(), '');
    setOrDel('q', searchQuery.trim(), '');
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, tableFilter, period, sortBy, pageSize, page, emailFilter, searchQuery]);

  // Filtros de e-mail e busca livre agora vão para o BACKEND — evita
  // trazer logs que serão descartados no cliente. Debounce já é aplicado
  // em `searchQuery`; `emailFilter` já é curto (input do usuário).
  const { data, isLoading } = useAuditLogs({
    actionFilter,
    tableFilter,
    period,
    emailQuery: emailFilter,
    searchQuery,
  });

  const allEntries = data?.entries || [];
  const counts = data?.counts || { total: 0, inserts: 0, updates: 0, deletes: 0 };
  const availableTables = data?.tables || [];

  // Unique emails present in current dataset (for autocomplete)
  const emailOptions = useMemo(() => {
    const set = new Set<string>();
    for (const e of allEntries) {
      if (e.user_email) set.add(e.user_email);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allEntries]);

  // Filtros já são aplicados no backend; aqui só passamos adiante.
  const filtered = allEntries;

  // Sort
  const sorted = useMemo(() => {
    const arr = filtered.slice();
    const nameOf = (e: AuditLogEntry) => (e.user_name || e.user_email || '').toLowerCase();
    switch (sortBy) {
      case 'date_asc':
        arr.sort((a, b) => a.created_at.localeCompare(b.created_at)); break;
      case 'user_asc':
        arr.sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || b.created_at.localeCompare(a.created_at)); break;
      case 'user_desc':
        arr.sort((a, b) => nameOf(b).localeCompare(nameOf(a)) || b.created_at.localeCompare(a.created_at)); break;
      case 'date_desc':
      default:
        arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return arr;
  }, [filtered, sortBy]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const entries = useMemo(
    () => sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [sorted, currentPage, pageSize]
  );
  const rangeStart = sorted.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, sorted.length);

  // Reset page when filters/sort change
  useEffect(() => { setPage(1); }, [actionFilter, tableFilter, period, searchQuery, emailFilter, sortBy, pageSize]);

  // Sincroniza `page` com o total real após o resultado chegar do backend.
  // Sem isso, `currentPage` era só clampado no render — `page` (e a URL)
  // ficavam com um valor obsoleto quando o filtro reduz o total.
  useEffect(() => {
    if (isLoading) return;
    if (page > totalPages) setPage(totalPages);
  }, [isLoading, page, totalPages]);

  // Group by date only when sorting by date
  const groupByDate = sortBy === 'date_desc' || sortBy === 'date_asc';
  const grouped = entries.reduce<Record<string, AuditLogEntry[]>>((acc, entry) => {
    const day = format(parseISO(entry.created_at), 'yyyy-MM-dd');
    (acc[day] ||= []).push(entry);
    return acc;
  }, {});
  // Termos passados para o realce visual. `searchTerms` cobre user_name,
  // user_email, tableLabel e record_id; `emailTerms` reforça no user_email.
  const searchTerms = searchQuery.trim() ? [searchQuery.trim()] : [];
  const emailTerms = emailFilter.trim() ? [emailFilter.trim()] : [];
  const sortedDays = Object.keys(grouped).sort((a, b) =>
    sortBy === 'date_asc' ? a.localeCompare(b) : b.localeCompare(a)
  );

  // Ordena um conjunto pré-filtrado (backend já aplicou filtros de e-mail
  // e busca livre). Mantida apenas para respeitar `sortBy` na exportação.
  const sortForExport = (arr: AuditLogEntry[]) => {
    const nameOf = (e: AuditLogEntry) => (e.user_name || e.user_email || '').toLowerCase();
    const out = arr.slice();
    switch (sortBy) {
      case 'date_asc': out.sort((a, b) => a.created_at.localeCompare(b.created_at)); break;
      case 'user_asc': out.sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || b.created_at.localeCompare(a.created_at)); break;
      case 'user_desc': out.sort((a, b) => nameOf(b).localeCompare(nameOf(a)) || b.created_at.localeCompare(a.created_at)); break;
      default: out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return out;
  };

  // Constrói as linhas exportáveis (mesmas colunas usadas em CSV e XLSX).
  const buildExportRows = (source: AuditLogEntry[] = sorted) => {
    const pick = (obj: Record<string, unknown> | null, key: string) =>
      obj && typeof obj === 'object' && key in obj ? (obj as any)[key] ?? '' : '';
    const header = [
      'Data', 'Ação', 'Tabela', 'Record ID', 'Usuário', 'E-mail',
      'Role anterior', 'Role atual',
      'Nível anterior', 'Nível atual',
    ];
    const rows = source.map(e => [
      format(parseISO(e.created_at), 'dd/MM/yyyy HH:mm:ss'),
      e.action,
      e.table_name,
      e.record_id,
      e.user_name,
      e.user_email,
      pick(e.old_value, 'role'),
      pick(e.new_value, 'role'),
      pick(e.old_value, 'internal_access_level'),
      pick(e.new_value, 'internal_access_level'),
    ]);
    return { header, rows };
  };

  // Resumo legível dos filtros ativos, incluído como cabeçalho no arquivo
  // exportado (CSV e XLSX) para deixar explícito o escopo do que foi baixado.
  const buildFilterSummary = (rowCount: number, scope: 'view' | 'all'): Array<[string, string]> => {
    const periodLabel = period === 'all' ? 'Todos' : `Últimos ${period} dias`;
    const actionLabel = actionFilter === 'ALL' ? 'Todas' : ACTION_CONFIG[actionFilter].label;
    const tableLabel = tableFilter === 'all' ? 'Todas' : (TABLE_LABELS[tableFilter] || tableFilter);
    const sortLabel = ({
      date_desc: 'Data — mais recente',
      date_asc: 'Data — mais antiga',
      user_asc: 'Usuário (A→Z)',
      user_desc: 'Usuário (Z→A)',
    } as const)[sortBy];
    return [
      ['Exportado em', format(new Date(), "dd/MM/yyyy HH:mm:ss")],
      ['Escopo', scope === 'all' ? 'Todos os registros filtrados' : 'Visualização atual'],
      ['Período', periodLabel],
      ['Ação', actionLabel],
      ['Tabela', tableLabel],
      ['Filtro de e-mail', emailFilter.trim() || '—'],
      ['Busca livre', searchQuery.trim() || '—'],
      ['Ordenação', sortLabel],
      ['Total de registros', String(rowCount)],
    ];
  };

  // Sufixo de arquivo descrevendo os filtros ativos, ex: "audit_logs_2026-07-12_UPDATE_30d_user@x.csv".
  const buildExportFilename = (ext: 'csv' | 'xlsx', scope: 'view' | 'all' = 'view') => {
    const parts = [`audit_logs_${format(new Date(), 'yyyy-MM-dd')}`];
    if (scope === 'all') parts.push('full');
    if (actionFilter !== 'ALL') parts.push(actionFilter.toLowerCase());
    if (tableFilter !== 'all') parts.push(tableFilter);
    parts.push(period === 'all' ? 'all' : `${period}d`);
    const email = emailFilter.trim().toLowerCase();
    if (email) parts.push(email.replace(/[^a-z0-9.@_-]+/g, '_'));
    const q = searchQuery.trim().toLowerCase();
    if (q) parts.push('q-' + q.replace(/[^a-z0-9_-]+/g, '_').slice(0, 24));
    return parts.join('_') + '.' + ext;
  };

  const writeCsv = (source: AuditLogEntry[], scope: 'view' | 'all') => {
    const csv = (v: unknown) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const { header, rows } = buildExportRows(source);
    // Prefixa o CSV com um bloco "# chave,valor" descrevendo os filtros ativos.
    const summary = buildFilterSummary(rows.length, scope)
      .map(([k, v]) => `# ${csv(k)},${csv(v)}`)
      .join('\n') + '\n#\n';
    const headerLine = header.map(csv).join(',') + '\n';
    const body = rows.map(r => r.map(csv).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + summary + headerLine + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildExportFilename('csv', scope);
    a.click();
    URL.revokeObjectURL(url);
  };

  const writeXlsx = async (source: AuditLogEntry[], scope: 'view' | 'all') => {
    const ExcelJS = (await import('exceljs')).default;
    const { header, rows } = buildExportRows(source);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'KL Control';
    wb.created = new Date();
    const ws = wb.addWorksheet('Auditoria');
    // Aba "Filtros" — resumo dos filtros ativos que originaram o arquivo.
    const summary = buildFilterSummary(rows.length, scope);
    const wsFilters = wb.addWorksheet('Filtros');
    wsFilters.addRow(['Filtro', 'Valor']);
    summary.forEach(([k, v]) => wsFilters.addRow([k, v]));
    wsFilters.getRow(1).font = { bold: true };
    wsFilters.getColumn(1).width = 24;
    wsFilters.getColumn(2).width = 48;
    // Aba principal
    ws.addRow(header);
    rows.forEach(r => ws.addRow(r.map(v => (v === null || v === undefined ? '' : String(v)))));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    const widths = [20, 12, 22, 32, 24, 28, 16, 16, 18, 18];
    widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: header.length } };
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildExportFilename('xlsx', scope);
    a.click();
    URL.revokeObjectURL(url);
  };

  // Exporta TODOS os registros filtrados (além da paginação atual) —
  // pagina no backend em lotes de 1000 e aplica busca/email/ordenação local.
  const handleExportAll = async (kind: 'csv' | 'xlsx') => {
    if (exportingAll) return;
    setExportingAll(kind);
    const tId = toast.loading('Buscando todos os registros…');
    try {
      const all = await fetchAllAuditLogs({
        actionFilter, tableFilter, period,
        emailQuery: emailFilter,
        searchQuery,
        onProgress: (n) => toast.loading(`Buscando registros… ${n.toLocaleString('pt-BR')}`, { id: tId }),
      });
      const finalRows = sortForExport(all);
      if (finalRows.length === 0) {
        toast.error('Nenhum registro para exportar', { id: tId });
        return;
      }
      if (kind === 'csv') writeCsv(finalRows, 'all');
      else await writeXlsx(finalRows, 'all');
      toast.success(`Exportados ${finalRows.length.toLocaleString('pt-BR')} registros`, { id: tId });
    } catch (err: any) {
      toast.error('Falha ao exportar', { id: tId, description: err?.message });
    } finally {
      setExportingAll(false);
    }
  };

  // CSV export
  const handleExport = () => {
    writeCsv(sorted, 'view');
  };

  // XLSX export — mesmas colunas e ordenação do CSV.
  const handleExportXlsx = async () => {
    await writeXlsx(sorted, 'view');
  };

  const actionTabs: { key: AuditAction | 'ALL'; label: string }[] = [
    { key: 'ALL', label: 'Todos' },
    { key: 'INSERT', label: 'Criação' },
    { key: 'UPDATE', label: 'Atualização' },
    { key: 'DELETE', label: 'Exclusão' },
  ];

  // KPI interpretations
  const totalPct = counts.total > 0 ? Math.round((counts.updates / counts.total) * 100) : 0;
  const animTotal = useCountUp(counts.total);
  const animInserts = useCountUp(counts.inserts);
  const animUpdates = useCountUp(counts.updates);
  const animDeletes = useCountUp(counts.deletes);

  return (
    <div className="space-y-6">
      {/* ═══ HERO ═══ */}
      <div className="relative overflow-hidden bg-card border border-border rounded-[6px]">
        <div className="px-6 py-5 md:px-7 md:py-6">
          <p className="text-muted-foreground" style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>
            Compliance & Auditoria
          </p>
          <h1 className="text-foreground" style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            <span className="inline-flex items-center gap-3">
              <Shield className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-primary" />
              Registro de Operações
            </span>
          </h1>
          <p className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6, maxWidth: 512 }}>
            Registro imutável de todas as operações em dados sensíveis do sistema.
          </p>

          <div className="flex items-center gap-3 mt-4">
            <Button variant="outline" size="sm" onClick={handleExport} disabled={sorted.length === 0}>
              <Download className="h-3.5 w-3.5 mr-1.5" />Exportar CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportXlsx} disabled={sorted.length === 0}>
              <Download className="h-3.5 w-3.5 mr-1.5" />Exportar XLSX
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportAll('csv')} disabled={!!exportingAll}>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              {exportingAll === 'csv' ? 'Exportando…' : 'Tudo (CSV)'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportAll('xlsx')} disabled={!!exportingAll}>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              {exportingAll === 'xlsx' ? 'Exportando…' : 'Tudo (XLSX)'}
            </Button>
            <span className="text-[11px] text-muted-foreground font-mono-data">
              {filtered.length} registro{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* ═══ KPI STRIP ═══ */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <KpiCard
          value={String(animTotal)}
          label="Total de registros"
          interpretation={`${totalPct}% são atualizações`}
          tone="neutral"
        />
        <KpiCard
          value={String(animInserts)}
          label="Criações"
          interpretation={counts.inserts === 0 ? 'Nenhuma criação' : `${Math.round((counts.inserts / Math.max(counts.total, 1)) * 100)}% do total`}
          tone="positive"
        />
        <KpiCard
          value={String(animUpdates)}
          label="Atualizações"
          interpretation={counts.updates === 0 ? 'Nenhuma atualização' : `Tipo mais frequente`}
          tone="warning"
        />
        <KpiCard
          value={String(animDeletes)}
          label="Exclusões"
          interpretation={counts.deletes === 0 ? 'Nenhuma exclusão' : `${Math.round((counts.deletes / Math.max(counts.total, 1)) * 100)}% do total`}
          tone="danger"
        />
      </motion.div>

      {/* ═══ FILTERS (surface-support) ═══ */}
      <div className="bg-card border border-border rounded-[6px] p-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Action tabs */}
          <div className="flex bg-muted rounded-[6px] p-0.5">
            {actionTabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActionFilter(tab.key)}
                className={cn(
                  'px-3.5 py-1.5 text-xs font-medium rounded-[6px] transition-all duration-200 cursor-pointer border-none active:scale-[0.985]',
                  actionFilter === tab.key
                    ? 'bg-background text-foreground'
                    : 'bg-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Table select */}
          <Select value={tableFilter} onValueChange={setTableFilter}>
            <SelectTrigger className="w-[180px] h-10 sm:h-8 text-xs">
              <Database className="h-3 w-3 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Todas as tabelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as tabelas</SelectItem>
              {availableTables.map(t => (
                <SelectItem key={t} value={t}>{TABLE_LABELS[t] || t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Period select */}
          <Select value={period} onValueChange={v => setPeriod(v as AuditPeriod)}>
            <SelectTrigger className="w-[130px] h-10 sm:h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
              <SelectItem value="all">Todos</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort select */}
          <Select value={sortBy} onValueChange={v => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="w-[180px] h-10 sm:h-8 text-xs">
              <ArrowUpDown className="h-3 w-3 mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Data — mais recente</SelectItem>
              <SelectItem value="date_asc">Data — mais antiga</SelectItem>
              <SelectItem value="user_asc">Usuário (A→Z)</SelectItem>
              <SelectItem value="user_desc">Usuário (Z→A)</SelectItem>
            </SelectContent>
          </Select>

          {/* Page size */}
          <Select value={String(pageSize)} onValueChange={v => setPageSize(Number(v))}>
            <SelectTrigger className="w-[110px] h-10 sm:h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25 / página</SelectItem>
              <SelectItem value="50">50 / página</SelectItem>
              <SelectItem value="100">100 / página</SelectItem>
              <SelectItem value="200">200 / página</SelectItem>
            </SelectContent>
          </Select>

          {/* Search group */}
          <div className="ml-auto flex items-center gap-2">
            {/* Email autocomplete */}
            <div className="relative">
              <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50 pointer-events-none" />
              <Input
                list="audit-email-options"
                type="search"
                value={emailFilter}
                onChange={e => setEmailFilter(e.target.value)}
                placeholder="Filtrar por e-mail…"
                autoComplete="off"
                className="h-10 sm:h-8 w-[220px] pl-8 pr-7 text-xs"
              />
              {emailFilter && (
                <button
                  type="button"
                  onClick={() => setEmailFilter('')}
                  aria-label="Limpar filtro de e-mail"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <datalist id="audit-email-options">
                {emailOptions.map(em => <option key={em} value={em} />)}
              </datalist>
            </div>
            {/* Free-text partial search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
              <Input
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Buscar tabela, usuário, e-mail, ID…"
                autoComplete="off"
                className="h-10 sm:h-8 w-[220px] pl-8 text-xs"
              />
            </div>
            {/* Reset botão — visível quando algum dos filtros de busca está preenchido */}
            {(emailFilter || searchInput) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setEmailFilter(''); setSearchInput(''); setSearchQuery(''); }}
                aria-label="Limpar filtros de busca"
                title="Limpar e-mail e busca livre"
                className="h-10 sm:h-8 text-xs"
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ═══ TIMELINE (surface-stream) ═══ */}
      <div className="bg-card border border-border rounded-[6px] overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground/50" />
            <p className="text-sm font-semibold text-foreground">Histórico de eventos</p>
          </div>
          <span className="text-[11px] text-muted-foreground font-mono-data">
            {sorted.length === 0
              ? '0 registros'
              : `${rangeStart}–${rangeEnd} de ${sorted.length}`}
          </span>
        </div>

        <div className="divide-y divide-border/30" aria-busy={isLoading || undefined}>
          {isLoading && (
            <div className="p-2" aria-label="Carregando registros de auditoria">
              {/* Skeleton — imita o layout de EntryRow: dot + badge + rótulo + spacer + usuário + hora */}
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <Skeleton className="h-2 w-2 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-[6px]" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-16" />
                  <span className="flex-1" />
                  <div className="flex flex-col items-end gap-1">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-36" />
                  </div>
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && entries.length === 0 && (() => {
            const hasFilters =
              actionFilter !== 'ALL' ||
              tableFilter !== 'all' ||
              period !== '30' ||
              !!emailFilter.trim() ||
              !!searchQuery.trim();
            const outOfRange = sorted.length === 0 ? false : currentPage > totalPages;
            const resetFilters = () => {
              setActionFilter('ALL');
              setTableFilter('all');
              setPeriod('30');
              setEmailFilter('');
              setSearchInput('');
              setSearchQuery('');
            };
            return (
              <div className="flex flex-col items-center justify-center py-20 px-6 text-center text-muted-foreground">
                <div className="h-12 w-12 rounded-[6px] bg-muted flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {outOfRange
                    ? 'Nada nesta página'
                    : hasFilters
                      ? 'Nenhum registro para os filtros atuais'
                      : 'Nada registrado ainda'}
                </p>
                <p className="text-xs mt-1 text-muted-foreground/70 max-w-sm">
                  {outOfRange
                    ? 'Volte para a primeira página ou ajuste os filtros.'
                    : hasFilters
                      ? 'Tente ampliar o período, remover o filtro por e-mail ou limpar a busca.'
                      : 'Assim que houver atividade no sistema, os eventos aparecerão aqui.'}
                </p>
                {(hasFilters || outOfRange) && (
                  <div className="flex items-center gap-2 mt-4">
                    {outOfRange && (
                      <Button variant="outline" size="sm" onClick={() => setPage(1)}>
                        <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                        Voltar à página 1
                      </Button>
                    )}
                    {hasFilters && (
                      <Button variant="outline" size="sm" onClick={resetFilters}>
                        <X className="h-3.5 w-3.5 mr-1" />
                        Limpar filtros
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {groupByDate && sortedDays.map(day => {
            const dayEntries = grouped[day];
            const formatted = format(parseISO(day), "dd 'de' MMMM, yyyy", { locale: ptBR });
            return (
              <div key={day}>
                {/* Date separator */}
                <div className="flex items-center gap-3 py-3 px-5 bg-muted/30">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{formatted}</span>
                  <div className="flex-1 h-px bg-border/50" />
                  <Badge variant="secondary" className="text-[10px] font-mono-data px-1.5 py-0 h-4">{dayEntries.length}</Badge>
                </div>

                {/* Entries */}
                <div>
                  {dayEntries.map((entry, i) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02, duration: 0.2 }}
                    >
                      <EntryRow entry={entry} onOpen={setDetailEntry} searchTerms={searchTerms} emailTerms={emailTerms} />
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Flat list when sorting by user */}
          {!groupByDate && entries.length > 0 && (
            <div>
              {entries.map((entry, i) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02, duration: 0.2 }}
                >
                  <EntryRow entry={entry} onOpen={setDetailEntry} searchTerms={searchTerms} emailTerms={emailTerms} />
                </motion.div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {sorted.length > pageSize && (
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-border/50 bg-muted/20">
              <span className="text-[11px] text-muted-foreground font-mono-data">
                Página {currentPage} de {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                >
                  Próxima
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ═══ DETAIL DIALOG ═══ */}
      <DetailDialog entry={detailEntry} onClose={() => setDetailEntry(null)} />
    </div>
  );
}
