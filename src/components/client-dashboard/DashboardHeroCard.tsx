import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { differenceInCalendarDays, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowRight, ShieldCheck, CheckCircle2, Flag, Activity,
  Briefcase, FolderOpen, Calendar, Users,
  CircleDot, AlertTriangle, PauseCircle, Circle,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  getStoreProjects,
  getProjectStages,
  getProjectUpdates,
} from '@/stores/projectStore';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import type { Project, ProjectStatus } from '@/types';

/* ──────────────────────────────────────────────────────────────
 * Status meta — glifo + label + tom (sem cor isolada)
 * ────────────────────────────────────────────────────────────── */
const statusMeta: Record<ProjectStatus, { label: string; tone: string; icon: typeof Circle }> = {
  active:    { label: 'Em andamento',       tone: 'text-foreground',                       icon: CircleDot },
  cooling:   { label: 'Esfriando',          tone: 'text-[hsl(var(--status-warning))]',     icon: AlertTriangle },
  risk:      { label: 'Atenção necessária', tone: 'text-[hsl(var(--status-risk))]',        icon: AlertTriangle },
  completed: { label: 'Concluída',          tone: 'text-muted-foreground',                 icon: CheckCircle2 },
  lost:      { label: 'Encerrada',          tone: 'text-muted-foreground',                 icon: Circle },
  paused:    { label: 'Pausada',            tone: 'text-muted-foreground',                 icon: PauseCircle },
};

/* ──────────────────────────────────────────────────────────────
 * Recomendação primária
 * ────────────────────────────────────────────────────────────── */
type Approval = { id: string; title: string; project_id: string; created_at: string; stage_id: string | null };

type Primary =
  | { kind: 'approval'; title: string; why: string; href: string; meta: string; tone: 'urgent' | 'info' }
  | { kind: 'near-done'; title: string; why: string; href: string }
  | { kind: 'calm' };

function pickPrimary(approvals: Approval[]): Primary {
  const projects = getStoreProjects();
  const projectsById = new Map(projects.map(p => [p.id, p]));
  const now = new Date();

  const oldest = [...approvals].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )[0];

  if (oldest) {
    const project = projectsById.get(oldest.project_id);
    const stages = project ? getProjectStages(project.id) : [];
    const stage = stages.find(s => s.id === oldest.stage_id);
    const nextStage = stage
      ? stages.sort((a, b) => a.order - b.order).find(s => s.order > stage.order)
      : undefined;
    const days = differenceInCalendarDays(now, new Date(oldest.created_at));
    return {
      kind: 'approval',
      title: `Aprovar “${oldest.title}”`,
      why: nextStage
        ? `Sua decisão libera a próxima etapa: ${nextStage.name}.`
        : project
          ? `Sua decisão destrava o avanço de ${project.name}.`
          : 'Sua decisão destrava o avanço da obra.',
      href: `/client/projects/${oldest.project_id}?tab=approvals`,
      meta: days <= 0 ? 'aberta hoje' : `aguardando há ${days}d`,
      tone: days >= 3 ? 'urgent' : 'info',
    };
  }

  const active = projects.filter(p => !['completed', 'lost'].includes(p.status));
  const nearDone = active
    .map(p => ({ p, progress: getProjectProgressWithChecklist(p.id) }))
    .filter(x => x.progress >= 80 && x.progress < 100)
    .sort((a, b) => b.progress - a.progress)[0];

  if (nearDone) {
    return {
      kind: 'near-done',
      title: `Acompanhar a reta final de ${nearDone.p.name}`,
      why: `A obra está em ${nearDone.progress}%. Antecipe a próxima decisão revisando a timeline.`,
      href: `/client/projects/${nearDone.p.id}`,
    };
  }

  return { kind: 'calm' };
}

/* ──────────────────────────────────────────────────────────────
 * Hero Card
 * ────────────────────────────────────────────────────────────── */
interface Props { project: Project }

export function DashboardHeroCard({ project }: Props) {
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals-pending-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, title, project_id, created_at, stage_id')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Approval[];
    },
    staleTime: 30_000,
  });

  const projectsById = new Map(getStoreProjects().map(p => [p.id, p]));
  const primary = pickPrimary(approvals);

  const updates = getProjectUpdates(project.id).filter(u => u.isClientVisible);
  const lastUpdate = updates.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  const status = statusMeta[project.status] ?? statusMeta.active;
  const StatusIcon = status.icon;

  const now = new Date();
  const oldestId = [...approvals].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )[0]?.id;
  const otherPendings =
    primary.kind === 'approval'
      ? approvals.filter(a => a.id !== oldestId)
      : [];

  const visibleOthers = otherPendings.slice(0, 3);
  const overflow = otherPendings.length - visibleOthers.length;

  /* Footer nav — sem KPI inflado, sem caixinha */
  const navLinks = [
    { icon: Briefcase,  label: 'Obras',       href: '/client/projects' },
    { icon: FolderOpen, label: 'Documentos',  href: '/client/documents' },
    { icon: Calendar,   label: 'Atualizações',  href: '/client/timeline' },
    { icon: Users,      label: 'Equipe',      href: '/client/team' },
  ];

  return (
    <section className="w-full overflow-hidden rounded-[6px] bg-card ring-1 ring-border/60 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)]">
      {/* ─── Camada 1: decisão primária ────────────────────────── */}
      <div className="px-6 pt-5 pb-5">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <span className="t-caption font-medium text-muted-foreground">
            {primary.kind === 'calm' ? 'Tudo tranquilo' : 'Próxima decisão'}
          </span>
          {primary.kind === 'approval' && (
            <span
              className={
                primary.tone === 'urgent'
                  ? 't-micro font-medium text-[hsl(var(--status-warning))]'
                  : 't-micro font-medium text-muted-foreground/70'
              }
            >
              {primary.meta}
            </span>
          )}
        </div>

        {primary.kind === 'calm' ? (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--status-success))]" />
              <div className="min-w-0">
                <p className="t-title font-semibold text-foreground">
                  Nada depende de você agora.
                </p>
                <p className="mt-1.5 t-body text-muted-foreground">
                  A KL segue tocando a obra. Você será avisado quando precisar decidir algo.
                </p>
              </div>
            </div>
            <Link
              to={`/client/projects/${project.id}?tab=timeline`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-border bg-background px-3 py-1.5 t-caption font-medium text-foreground transition-colors hover:bg-accent"
            >
              Ver atualizações <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              {primary.kind === 'approval' ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-foreground/70" />
              ) : (
                <Flag className="mt-0.5 h-5 w-5 shrink-0 text-foreground/70" />
              )}
              <div className="min-w-0">
                <p className="t-title font-semibold text-foreground">
                  {primary.title}
                </p>
                <p className="mt-1.5 t-body text-muted-foreground">
                  {primary.why}
                </p>
              </div>
            </div>
            <Link
              to={primary.href}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-foreground px-3 py-1.5 t-caption font-semibold text-background transition-opacity hover:opacity-90"
            >
              {primary.kind === 'approval' ? 'Decidir' : 'Ver obra'}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}
      </div>

      {/* ─── Camada 2: status line ─────────────────────────────── */}
      <div className="flex items-center gap-2 border-t border-border/50 bg-secondary/30 px-6 py-2.5">
        <StatusIcon className={`h-3 w-3 shrink-0 ${status.tone}`} aria-hidden />
        <span className={`t-caption font-medium ${status.tone}`}>{status.label}</span>
        <span className="text-muted-foreground/30">·</span>
        {lastUpdate ? (
          <span className="truncate t-caption text-muted-foreground">
            <Activity className="inline h-3 w-3 mr-1 -mt-0.5 text-muted-foreground/60" aria-hidden />
            <span className="text-foreground/80">{lastUpdate.title}</span>
            <span className="text-muted-foreground/60"> · {formatDistanceToNow(new Date(lastUpdate.createdAt), { locale: ptBR, addSuffix: true })}</span>
          </span>
        ) : (
          <span className="t-caption text-muted-foreground">Sem atualizações recentes</span>
        )}
      </div>

      {/* ─── Camada 3: demais pendências ───────────────────────── */}
      {visibleOthers.length > 0 && (
        <div className="border-t border-border/50">
          <div className="px-6 pt-3 pb-1 t-micro text-muted-foreground/70">
            Mais {otherPendings.length} {otherPendings.length === 1 ? 'pendência' : 'pendências'}
          </div>
          <ul className="divide-y divide-border/40">
            {visibleOthers.map(a => {
              const p = projectsById.get(a.project_id);
              const days = differenceInCalendarDays(now, new Date(a.created_at));
              return (
                <li key={a.id}>
                  <Link
                    to={`/client/projects/${a.project_id}?tab=approvals`}
                    className="group flex items-center gap-3 px-6 py-2.5 transition-colors hover:bg-accent/30"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate t-caption font-medium text-foreground">
                        Aprovar “{a.title}”
                      </p>
                      <p className="truncate t-micro text-muted-foreground/70">
                        {p?.name ?? 'Obra'} · {days <= 0 ? 'aberta hoje' : `há ${days}d`}
                      </p>
                    </div>
                    <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
            {overflow > 0 && (
              <li>
                <Link
                  to="/client/approvals"
                  className="flex items-center justify-between px-6 py-2 t-micro font-medium text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground"
                >
                  + {overflow} {overflow === 1 ? 'pendência' : 'pendências'} a mais
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}

      {/* ─── Camada 4: nav inline ──────────────────────────────── */}
      <nav className="flex items-stretch border-t border-border/50">
        {navLinks.map((l, i) => {
          const Icon = l.icon;
          return (
            <Link
              key={l.label}
              to={l.href}
              className={`group flex flex-1 items-center justify-center gap-1.5 px-3 pt-[10px] pb-[10px] t-caption font-medium text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground ${i > 0 ? 'border-l border-border/40' : ''}`}
            >
              <Icon className="h-3.5 w-3.5 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
              {l.label}
            </Link>
          );
        })}
      </nav>
    </section>
  );
}