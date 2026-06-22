import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useProjectStore, getStoreProjects, getStoreStages } from '@/stores/projectStore';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle, ResponsiveModalDescription,
} from '@/components/ui/responsive-modal';
import { useRespondApproval } from '@/hooks/useApprovals';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShieldCheck, Clock, CheckCircle2, XCircle, ArrowUpRight, ImageIcon,
} from 'lucide-react';
import { SwipeToApprove } from '@/components/ui/swipe-to-approve';
import { useHaptics } from '@/hooks/useHaptics';
import { Link } from 'react-router-dom';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

interface RowApproval {
  id: string;
  projectId: string;
  stageId: string | null;
  title: string;
  description: string;
  photoUrls: string[];
  status: 'pending' | 'approved' | 'rejected';
  responseNote: string | null;
  createdAt: string;
  respondedAt: string | null;
}

export default function ClientApprovalsPage() {
  useProjectStore();
  const projects = getStoreProjects();
  const stages = getStoreStages();
  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p])),
    [projects],
  );
  const stageMap = useMemo(
    () => Object.fromEntries(stages.map((s) => [s.id, s])),
    [stages],
  );

  const [status, setStatus] = useState<StatusFilter>('pending');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const respondMutation = useRespondApproval();
  const { toast } = useToast();
  const qc = useQueryClient();
  const haptics = useHaptics();

  const [responding, setResponding] = useState<RowApproval | null>(null);
  const [responseAction, setResponseAction] = useState<'approved' | 'rejected'>('approved');
  const [responseNote, setResponseNote] = useState('');
  const [justResolved, setJustResolved] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const queryKey = ['client-approvals-all', projectIds.slice().sort().join('|')];
  const { data: approvals = [], isLoading } = useQuery({
    queryKey,
    enabled: projectIds.length > 0,
    queryFn: async (): Promise<RowApproval[]> => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, project_id, stage_id, title, description, photo_urls, status, response_note, created_at, responded_at')
        .in('project_id', projectIds)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((a: any) => ({
        id: a.id,
        projectId: a.project_id,
        stageId: a.stage_id,
        title: a.title,
        description: a.description || '',
        photoUrls: a.photo_urls || [],
        status: a.status,
        responseNote: a.response_note,
        createdAt: a.created_at,
        respondedAt: a.responded_at,
      }));
    },
  });

  const counts = useMemo(() => {
    const t = { pending: 0, approved: 0, rejected: 0, all: approvals.length };
    approvals.forEach((a) => { (t as any)[a.status]++; });
    return t;
  }, [approvals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvals.filter((a) => {
      if (status !== 'all' && a.status !== status) return false;
      if (projectFilter !== 'all' && a.projectId !== projectFilter) return false;
      if (q) {
        const proj = projectMap[a.projectId]?.name?.toLowerCase() ?? '';
        if (
          !a.title.toLowerCase().includes(q) &&
          !a.description.toLowerCase().includes(q) &&
          !proj.includes(q)
        ) return false;
      }
      return true;
    });
  }, [approvals, status, projectFilter, search, projectMap]);

  function openRespond(a: RowApproval, action: 'approved' | 'rejected') {
    haptics.trigger('light');
    setResponding(a);
    setResponseAction(action);
    setResponseNote('');
  }

  function handleRespond() {
    if (!responding) return;
    const id = responding.id;
    const action = responseAction;

    const runMutation = async () => {
      if (respondMutation.isPending) return;
      try {
        await respondMutation.mutateAsync(
          {
            approvalId: id,
            projectId: responding.projectId,
            status: action,
            responseNote: responseNote.trim() || undefined,
          },
          {
            onSuccess: () => qc.invalidateQueries({ queryKey }),
          },
        );
        setJustResolved(id);
        if (action === 'approved') {
          haptics.trigger('success');
        } else {
          haptics.trigger('warning');
        }
        toast({
          title: action === 'approved' ? '✓ Aprovação confirmada' : '✗ Aprovação rejeitada',
          description: responding.title,
        });
        setTimeout(() => setJustResolved(null), 1800);
        setResponding(null);
      } catch (e) {
        console.error('Erro ao responder aprovação:', e);
        toast({
          title: 'Não foi possível registrar a resposta',
          description: 'Ocorreu um erro de conexão. Tente novamente em instantes.',
          variant: 'destructive',
        });
      }
    };

    if (action === 'approved') {
      setTimeout(() => { void runMutation(); }, 400); // Wait for the swipe checkmark animation to be visible
    } else {
      void runMutation();
    }
  }

  if (projects.length === 0) {
    return (
      <div className="p-5 md:p-8">
        <EmptyState
          icon={ShieldCheck}
          title="Nenhuma obra ativa"
          description="Quando houver obras em andamento, suas aprovações pendentes aparecerão aqui."
        />
      </div>
    );
  }

  return (
    <div className="min-h-full w-full flex flex-col bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: 'easeOut' } }}
          className="flex items-end justify-between gap-4 flex-wrap"
        >
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Aprovações</h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Revise solicitações da equipe e registre sua decisão. Tudo o que precisa do seu aval, em um lugar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <KpiPill label="Pendentes" value={counts.pending} tone="warning" />
            <KpiPill label="Aprovadas" value={counts.approved} tone="success" />
            <KpiPill label="Reprovadas" value={counts.rejected} tone="muted" />
          </div>
        </motion.header>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-6 pb-24 md:pb-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: 'easeOut' } }}
          className="space-y-6"
        >
          {/* Filter bar */}
          <div className="bg-card/50 backdrop-blur-xl border border-border rounded-[6px] p-2 flex flex-wrap items-center gap-2 shadow-sm">
            <SegmentedStatus value={status} onChange={setStatus} counts={counts} />
            <div className="h-5 w-px bg-border mx-1 hidden md:block" />
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="h-10 sm:h-8 w-[200px] text-[12.5px]">
                <SelectValue placeholder="Todas as obras" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as obras</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por título, obra ou descrição"
                className="h-10 sm:h-8 pl-8 text-[12.5px]"
              />
            </div>
          </div>

          {/* List */}
          {isLoading ? (
            <div className="panel p-8 flex items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="panel p-10">
              <EmptyState
                icon={ShieldCheck}
                title={
                  status === 'pending'
                    ? 'Nada esperando por você'
                    : 'Nenhuma aprovação encontrada'
                }
                description={
                  status === 'pending'
                    ? 'Quando a equipe pedir seu aval, vai aparecer aqui — ordenado por mais recente.'
                    : 'Ajuste os filtros ou tente outra busca.'
                }
              />
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              <AnimatePresence initial={false}>
                {filtered.map((a) => (
                  <ApprovalRow
                    key={a.id}
                    approval={a}
                    projectName={projectMap[a.projectId]?.name ?? '—'}
                    stageName={a.stageId ? stageMap[a.stageId]?.name : null}
                    isJustResolved={justResolved === a.id}
                    onApprove={() => openRespond(a, 'approved')}
                    onReject={() => openRespond(a, 'rejected')}
                    onPreview={(url) => setLightbox(url)}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </motion.div>

        {/* Respond dialog */}
        <ResponsiveModal open={!!responding} onOpenChange={(o) => { if (!o) setResponding(null); }}>
          <ResponsiveModalContent className="sm:max-w-md p-6 border-border/60 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] rounded-[24px]">
            <ResponsiveModalHeader className="mb-2">
              <ResponsiveModalTitle className="text-[20px] font-bold tracking-tight">
                {responseAction === 'approved' ? 'Confirmar Aprovação' : 'Confirmar Rejeição'}
              </ResponsiveModalTitle>
              <ResponsiveModalDescription className="text-[13px] leading-relaxed text-muted-foreground pt-1">
                {responding?.title}
              </ResponsiveModalDescription>
            </ResponsiveModalHeader>
            {responding?.description && (
              <p className="text-[13px] text-muted-foreground/80 -mt-2 mb-4 px-1">{responding.description}</p>
            )}
            <div className="space-y-2 mb-6">
              <label className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider pl-1">
                Comentário {responseAction === 'rejected' ? '(recomendado)' : '(opcional)'}
              </label>
              <Textarea
                value={responseNote}
                onChange={(e) => setResponseNote(e.target.value)}
                placeholder={
                  responseAction === 'approved'
                    ? 'Alguma ressalva ou observação extra?'
                    : 'Explique o motivo para a equipe ajustar...'
                }
                rows={4}
                className="resize-none rounded-[16px] border-border/50 bg-accent/20 focus-visible:ring-1 text-[14px] p-4"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-border/40 sm:border-0 sm:pt-0 mt-4 sm:mt-0 items-center justify-end">
              <Button variant="ghost" className="w-full sm:w-auto rounded-full h-14 sm:h-12 text-[15px] sm:text-[14px] font-semibold hover:bg-accent/40" onClick={() => setResponding(null)}>
                Cancelar
              </Button>
              {responseAction === 'approved' ? (
                <div className="w-full sm:w-[260px]">
                  <SwipeToApprove 
                    onApprove={handleRespond} 
                    isLoading={respondMutation.isPending} 
                  />
                </div>
              ) : (
                <Button
                  onClick={handleRespond}
                  disabled={respondMutation.isPending}
                  className="w-full sm:w-auto rounded-full h-14 sm:h-12 px-8 text-[15px] sm:text-[14px] font-bold shadow-sm"
                  variant="destructive"
                >
                  Confirmar Rejeição
                </Button>
              )}
            </div>
          </ResponsiveModalContent>
        </ResponsiveModal>

        {/* Photo lightbox */}
        <Dialog open={!!lightbox} onOpenChange={(o) => { if (!o) setLightbox(null); }}>
          <DialogContent className="max-w-3xl p-0 bg-background">
            {lightbox && (
              <OptimizedImage src={lightbox} alt="" className="w-full h-auto rounded-[6px]" />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

/* ----------------------------- Subcomponents ----------------------------- */

function KpiPill({
  label, value, tone,
}: { label: string; value: number; tone: 'warning' | 'success' | 'muted' }) {
  const cls =
    tone === 'warning'
      ? 'bg-status-warning/12 text-status-warning border-status-warning/30'
      : tone === 'success'
      ? 'bg-status-success/12 text-status-success border-status-success/30'
      : 'bg-muted text-muted-foreground border-border';
  return (
    <div className={cn('px-2.5 py-1 rounded-[6px] border flex items-baseline gap-1.5', cls)}>
      <span className="tabular-nums text-[13px] font-semibold leading-none">{value}</span>
      <span className="text-[11px] uppercase tracking-wider leading-none">{label}</span>
    </div>
  );
}

function SegmentedStatus({
  value, onChange, counts,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
  counts: { pending: number; approved: number; rejected: number; all: number };
}) {
  const items: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'pending', label: 'Pendentes', count: counts.pending },
    { key: 'approved', label: 'Aprovadas', count: counts.approved },
    { key: 'rejected', label: 'Reprovadas', count: counts.rejected },
    { key: 'all', label: 'Todas', count: counts.all },
  ];
  return (
    <div className="inline-flex bg-muted/30 p-1 rounded-[12px] overflow-x-auto hide-scrollbar">
      {items.map((it) => {
        const active = value === it.key;
        return (
          <button
            key={it.key}
            type="button"
            onClick={() => onChange(it.key)}
            className={cn(
              'relative px-3 md:px-4 h-8 rounded-[8px] text-[13px] font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.div
                layoutId="status-segmented-bg"
                className="absolute inset-0 bg-background shadow-sm border border-border/50 rounded-[8px]"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative z-10">{it.label}</span>
            <span className={cn('relative z-10 tabular-nums text-[11px]', active ? 'text-muted-foreground' : 'text-muted-foreground/70')}>
              {it.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ApprovalRow({
  approval, projectName, stageName, isJustResolved, onApprove, onReject, onPreview,
}: {
  approval: RowApproval;
  projectName: string;
  stageName?: string | null;
  isJustResolved: boolean;
  onApprove: () => void;
  onReject: () => void;
  onPreview: (url: string) => void;
}) {
  const isPending = approval.status === 'pending';
  const age = formatDistanceToNowStrict(new Date(approval.createdAt), { locale: ptBR, addSuffix: false });
  const cover = approval.photoUrls[0];
  const extras = Math.max(0, approval.photoUrls.length - 1);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isJustResolved ? 0.45 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group relative flex flex-col md:flex-row md:items-start gap-4 p-4 md:p-5 transition-all bg-card border border-border rounded-[6px] shadow-sm hover:shadow-md hover:border-border/80',
        isPending && 'before:absolute before:left-0 before:top-4 before:bottom-4 before:w-[4px] before:bg-status-warning before:rounded-r-full',
      )}
    >
      {/* Thumb */}
      <button
        type="button"
        onClick={() => cover && onPreview(cover)}
        className={cn(
          'shrink-0 h-16 w-16 md:h-[72px] md:w-[72px] rounded-[6px] border border-border overflow-hidden bg-muted/40 flex items-center justify-center relative',
          cover ? 'cursor-zoom-in' : 'cursor-default',
        )}
        aria-label={cover ? 'Ver foto' : 'Sem foto'}
      >
        {cover ? (
          <>
            <OptimizedImage src={cover} alt="" className="h-full w-full object-cover" />
            {extras > 0 && (
              <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded-[4px] bg-background/85 text-foreground text-[10px] tabular-nums leading-none">
                +{extras}
              </span>
            )}
          </>
        ) : (
          <ImageIcon className="h-5 w-5 text-muted-foreground/60" />
        )}
      </button>

      {/* Body */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusChip status={approval.status} />
              <Link
                to={`/client/projects/${approval.projectId}?tab=approvals`}
                className="text-[11.5px] text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-0.5"
              >
                {projectName} <ArrowUpRight className="h-3 w-3" />
              </Link>
              {stageName && (
                <span className="text-[11.5px] text-muted-foreground">· {stageName}</span>
              )}
            </div>
            <p className="text-[14px] font-semibold text-foreground mt-1 truncate">{approval.title}</p>
            {approval.description && (
              <p className="text-[12.5px] text-muted-foreground line-clamp-2 mt-0.5">{approval.description}</p>
            )}
            {!isPending && approval.responseNote && (
              <p className="text-[12px] text-foreground/80 mt-2 px-2.5 py-1.5 bg-muted/40 border border-border rounded-[6px]">
                "{approval.responseNote}"
              </p>
            )}
          </div>

          {/* Right column: timestamp + actions */}
          <div className="shrink-0 flex flex-col items-end gap-2">
            <span
              className="tabular-nums text-[11px] text-muted-foreground"
              title={format(new Date(approval.createdAt), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
            >
              {isPending ? `há ${age}` : approval.respondedAt
                ? format(new Date(approval.respondedAt), "dd MMM", { locale: ptBR })
                : format(new Date(approval.createdAt), "dd MMM", { locale: ptBR })}
            </span>
            {isPending && !isJustResolved && (
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={onReject} className="h-10 sm:h-7 px-2 text-[12px] gap-1 text-destructive hover:text-destructive">
                  <XCircle className="h-3.5 w-3.5" /> Rejeitar
                </Button>
                <Button size="sm" onClick={onApprove} className="h-10 sm:h-7 px-2.5 text-[12px] gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Aprovar
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.li>
  );
}

function StatusChip({ status }: { status: 'pending' | 'approved' | 'rejected' }) {
  const cfg =
    status === 'pending'
      ? { label: 'Aguardando você', icon: Clock, cls: 'bg-status-warning/12 text-status-warning border-status-warning/30' }
      : status === 'approved'
      ? { label: 'Aprovada', icon: CheckCircle2, cls: 'bg-status-success/12 text-status-success border-status-success/30' }
      : { label: 'Reprovada', icon: XCircle, cls: 'bg-destructive/12 text-destructive border-destructive/30' };
  const Icon = cfg.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] border text-[10.5px] font-medium uppercase tracking-wider leading-none', cfg.cls)}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}