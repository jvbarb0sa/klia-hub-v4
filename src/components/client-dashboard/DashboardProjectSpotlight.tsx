import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getProjectStages } from '@/stores/projectStore';
import { getProjectProgressWithChecklist, getStageProgressWithChecklist } from '@/stores/checklistStore';
import { getOperationalInsight } from '@/components/OperationalInsight';
import type { Project, Stage } from '@/types';
import { ArrowRight, ChevronRight, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardProjectSpotlightProps {
  project: Project;
  otherProjects: Project[];
  now: Date;
  pendingApprovals?: number;
  approvalsHref?: string;
}

/* ── Stage narrative - current stage + next stage + link to full schedule ── */
function StageNarrative({ stages, projectId }: { stages: Stage[]; projectId: string }) {
  const ordered = [...stages].sort((a, b) => a.order - b.order);
  const total = ordered.length;
  const completedCount = ordered.filter(
    s => s.status === 'completed' || getStageProgressWithChecklist(s) === 100,
  ).length;

  const allDone = total > 0 && completedCount === total;
  const blocked = ordered.find(s => s.status === 'blocked');
  const inProgress = ordered.find(
    s => s.status === 'in_progress' && getStageProgressWithChecklist(s) < 100,
  );
  const firstPending = ordered.find(s => s.status === 'pending');

  const primary = blocked || inProgress || firstPending;
  const primaryIndex = primary ? ordered.findIndex(s => s.id === primary.id) : -1;
  const next = primaryIndex >= 0 ? ordered[primaryIndex + 1] : undefined;

  const primaryLabel = blocked
    ? 'Bloqueada'
    : inProgress
      ? 'Em andamento'
      : 'Próxima etapa';

  return (
    <div className="flex flex-col gap-3">
      {allDone ? (
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-foreground" aria-hidden="true" />
          <span className="text-[15px] font-semibold text-foreground">
            Todas as etapas concluídas
          </span>
        </div>
      ) : primary ? (
        <>
          {/* Linha 1 — etapa atual */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex items-start gap-2.5">
              <span
                className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                  blocked ? 'bg-destructive' : 'bg-primary'
                }`}
                aria-hidden
              />
              <div className="min-w-0">
                <div
                  className={`t-micro font-medium uppercase tracking-wide ${
                    blocked ? 'text-destructive' : 'text-muted-foreground'
                  }`}
                >
                  {primaryLabel}
                </div>
                <div className="text-[15px] font-semibold leading-snug text-foreground">
                  {primary.name}
                </div>
              </div>
            </div>
            {total > 0 && primaryIndex >= 0 && (
              <span className="shrink-0 t-micro tabular-nums text-muted-foreground pt-[3px]">
                etapa {primaryIndex + 1} de {total}
              </span>
            )}
          </div>

          {/* Linha 2 — próxima etapa */}
          <div className="flex items-start gap-2.5">
            <span
              className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-border"
              aria-hidden
            />
            <div className="min-w-0">
              <div className="t-micro font-medium uppercase tracking-wide text-muted-foreground/70">
                Em seguida
              </div>
              <div className="text-[14px] leading-snug text-muted-foreground">
                {next ? next.name : 'Última etapa'}
              </div>
            </div>
          </div>
        </>
      ) : null}

      <Link
        to={`/client/projects/${projectId}`}
        className="self-end inline-flex items-center gap-1 t-micro font-semibold text-foreground hover:opacity-70 transition-opacity py-2 -my-2"
      >
        Ver cronograma completo
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    </div>
  );
}

/* ── Insight line ── */
/* ── Progress Ring (Apple Activity-style) ── */
function ProgressRing({ progress, size = 44 }: { progress: number; size?: number }) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--foreground))"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-foreground tabular-nums t-micro font-semibold">
        {progress}
      </span>
    </div>
  );
}

function InsightLine({ stages, progress, project }: { stages: Stage[]; progress: number; project: Project }) {
  const insight = getOperationalInsight(stages, progress, project);

  const iconMap: Record<string, React.ReactNode> = {
    positive: <CheckCircle2 style={{ width: 14, height: 14, color: 'hsl(var(--status-success))' }} />,
    warning: <AlertTriangle style={{ width: 14, height: 14, color: 'hsl(var(--status-warning))' }} />,
    neutral: null,
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
      {iconMap[insight.tone]}
      {insight.text}
    </span>
  );
}

/* ── Main Spotlight Card ── */
function SpotlightCard({ project, now, pendingApprovals = 0, approvalsHref }: { project: Project; now: Date; pendingApprovals?: number; approvalsHref?: string }) {
  const stages = getProjectStages(project.id);
  const progress = getProjectProgressWithChecklist(project.id);
  const daysLeft = differenceInCalendarDays(new Date(project.deadline), now);
  const currentStage = stages.find(s => s.status === 'in_progress');
  const completedCount = stages.filter(s => s.status === 'completed' || getStageProgressWithChecklist(s) === 100).length;

  return (
    <div className="bg-card overflow-hidden w-full rounded-[6px] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)] ring-1 ring-border/40">
      {/* Header - project name + status + progress */}
      <div className="flex items-center justify-between px-6 pt-7 pb-6">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[20px] leading-tight font-semibold text-foreground">
            {project.name}
          </h3>
          {currentStage && (
            <div className="flex items-center gap-1.5 mt-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
              <span className="text-[13px] text-muted-foreground">{currentStage.name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Activity-style progress ring */}
          <div className="flex flex-col items-center gap-1.5">
            <ProgressRing progress={progress} size={64} />
            <span className="t-micro text-muted-foreground/70 tabular-nums">
              {completedCount}/{stages.length}
            </span>
          </div>
          <Link
            to={`/client/projects/${project.id}`}
            className="flex items-center justify-center bg-secondary rounded-[6px] hover:bg-accent transition-colors duration-150 min-h-11 min-w-11 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
            aria-label="Abrir obra"
          >
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Stage narrative - current + next + link */}
      <div className="px-6 pb-7 pt-1">
        <StageNarrative stages={stages} projectId={project.id} />
      </div>

      {/* Footer - insight + deadline */}
      <div className="flex items-center justify-between bg-secondary/40 border-t border-border/40 px-6 py-5">
        <InsightLine stages={stages} progress={progress} project={project} />
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            {daysLeft < 0 ? (
              <AlertTriangle className="h-3 w-3 text-destructive" />
            ) : (
              <Clock className="h-3 w-3 text-muted-foreground/60" />
            )}
            <span
              className={`tabular-nums t-micro font-semibold ${
                daysLeft < 0
                  ? 'text-destructive'
                  : daysLeft < 30
                    ? 'text-[hsl(var(--status-warning))]'
                    : 'text-muted-foreground'
              }`}
            >
              {daysLeft < 0 ? `${Math.abs(daysLeft)}d acima do prazo` : `${daysLeft}d restantes`}
            </span>
          </div>
          {pendingApprovals > 0 && approvalsHref && (
            <Link
              to={approvalsHref}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-foreground px-2.5 py-1 t-micro font-semibold text-background transition-opacity hover:opacity-90"
            >
              Revisar {pendingApprovals} {pendingApprovals > 1 ? 'aprovações' : 'aprovação'}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Compact card ── */
function CompactProjectCard({ project, now, index }: { project: Project; now: Date; index: number }) {
  const stages = getProjectStages(project.id);
  const progress = getProjectProgressWithChecklist(project.id);
  const daysLeft = differenceInCalendarDays(new Date(project.deadline), now);
  const currentStage = stages.find(s => s.status === 'in_progress');
  const nextStage = stages.find(s => s.status === 'pending');
  const stageLabel = currentStage?.name || nextStage?.name;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.05 + index * 0.02 }}
    >
      <Link
        to={`/client/projects/${project.id}`}
        className="group block bg-card border border-border rounded-[6px] px-5 py-4 transition-colors duration-150 hover:bg-accent/40"
      >
        <div className="flex items-center justify-between mb-3">
          <h4 className="truncate text-[14px] font-semibold text-foreground">{project.name}</h4>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-foreground tabular-nums text-[14px] font-semibold">
              {progress}%
            </span>
            <span
              className={`tabular-nums t-micro font-semibold ${
                daysLeft < 0
                  ? 'text-destructive'
                  : daysLeft < 30
                    ? 'text-[hsl(var(--status-warning))]'
                    : 'text-muted-foreground/70'
              }`}
            >
              {daysLeft < 0 ? `${Math.abs(daysLeft)}d` : `${daysLeft}d`}
            </span>
          </div>
        </div>
        {/* Mini progress */}
        <div className="flex gap-[2px] w-full mb-2.5">
          {stages.map(stage => {
            const p = getStageProgressWithChecklist(stage);
            const eff = p === 100 ? 'completed' : stage.status;
            const fill =
              eff === 'completed' ? '100%' : eff === 'in_progress' ? `${p}%` : '0%';
            const bgClass =
              eff === 'completed'
                ? 'bg-foreground'
                : eff === 'in_progress'
                  ? 'bg-primary'
                  : 'bg-transparent';
            return (
              <div key={stage.id} className="flex-1 h-[4px] rounded-[2px] bg-border overflow-hidden">
                <div className={`h-full transition-[width] duration-500 ${bgClass}`} style={{ width: fill }} />
              </div>
            );
          })}
        </div>
        {stageLabel && (
          <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <span className={`h-1 w-1 rounded-full ${currentStage ? 'bg-primary' : 'bg-border'}`} aria-hidden />
            <span className="truncate">
              {currentStage ? 'Em andamento' : 'Próxima'}:{' '}
              <span className="text-foreground/80 font-medium">{stageLabel}</span>
            </span>
          </div>
        )}
      </Link>
    </motion.div>
  );
}

/* ── Export ── */
export function DashboardProjectSpotlight({ project, otherProjects, now, pendingApprovals, approvalsHref }: DashboardProjectSpotlightProps) {
  return (
    <section className="space-y-2 w-full">
      <div className="flex items-center justify-between w-full">
        <h2 className="t-body-lg font-semibold text-foreground">
          {otherProjects.length > 0 ? 'Obra em destaque' : 'Sua obra'}
        </h2>
        {otherProjects.length > 0 && (
          <Link
            to="/client/projects"
            className="flex items-center gap-1 t-caption font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todas <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      <SpotlightCard project={project} now={now} pendingApprovals={pendingApprovals} approvalsHref={approvalsHref} />

      {otherProjects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full pt-1">
          {otherProjects.map((p, i) => (
            <CompactProjectCard key={p.id} project={p} now={now} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
