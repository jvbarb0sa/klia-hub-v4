import { Link } from 'react-router-dom';
import { format, differenceInCalendarDays, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getProjectStages, getProjectUpdates } from '@/stores/projectStore';
import { getClient } from '@/stores/clientStore';
import { getOperationalInsight, type InsightTone } from '@/components/OperationalInsight';
import type { Project } from '@/types';
import { ArrowRight } from 'lucide-react';
import { computeProjectProgress } from '@/lib/projectProgress';
import { computeDeadline, deadlineToneClass } from '@/lib/projectDeadline';
import { computeProjectStatus } from '@/lib/projectStatus';

// ── Estilos derivados (mantém o look atual; rótulo vem da fonte única) ──

const statusBadge: Record<string, string> = {
  active: 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 ring-emerald-600/20',
  completed: 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300 ring-emerald-600/20',
  cooling: 'bg-amber-500/14 text-amber-700 dark:text-amber-300 ring-amber-600/20',
  paused: 'bg-secondary text-muted-foreground ring-border',
  risk: 'bg-red-500/14 text-red-700 dark:text-red-300 ring-red-600/20',
  lost: 'bg-red-500/14 text-red-700 dark:text-red-300 ring-red-600/20',
};

const statusDot: Record<string, string> = {
  active: 'bg-emerald-500', completed: 'bg-emerald-500',
  cooling: 'bg-amber-500', paused: 'bg-muted-foreground/40',
  risk: 'bg-red-500', lost: 'bg-red-500',
};

const progressFill: Record<string, string> = {
  active: 'bg-emerald-500',
  completed: 'bg-emerald-500',
  cooling: 'bg-amber-500',
  paused: 'bg-muted-foreground/40',
  risk: 'bg-red-500',
  lost: 'bg-red-500',
};

const insightStyle: Record<InsightTone, string> = {
  positive: 'bg-emerald-50/80 border-emerald-200/50 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-200',
  neutral: 'bg-secondary/70 border-border/80 text-foreground/75',
  warning: 'bg-amber-50/80 border-amber-200/50 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-200',
};

const insightDot: Record<InsightTone, string> = {
  positive: 'bg-emerald-500', neutral: 'bg-muted-foreground/60', warning: 'bg-amber-500',
};

// ── Helpers ──

function timelinePos(start: string, end: string): number {
  const s = new Date(start), e = new Date(end), n = new Date();
  const total = differenceInCalendarDays(e, s);
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((differenceInCalendarDays(n, s) / total) * 100)));
}

// ── Component ──

interface ProjectCardProps { project: Project }

export function ProjectCard({ project }: ProjectCardProps) {
  const stages = getProjectStages(project.id);
  const progressInfo = computeProjectProgress(project.id);
  const progress = progressInfo.value;
  const client = getClient(project.clientId);
  const currentStage = stages.find(s => s.id === project.currentStageId);
  const nextStage = stages.find(s => s.status === 'pending');
  const updates = getProjectUpdates(project.id).filter(u => u.isClientVisible);
  const latestUpdate = updates[0];

  const done = stages.filter(s => s.status === 'completed').length;
  const total = stages.length;
  const deadline = new Date(project.deadline);
  const deadlineInfo = computeDeadline({
    deadline: project.deadline,
    isCompleted: project.status === 'completed',
  });
  const statusInfo = computeProjectStatus(project.status);
  const tPos = timelinePos(project.startDate, project.deadline);
  const insight = getOperationalInsight(stages, progress, project);

  const micro = latestUpdate
    ? `Atualizado ${formatDistanceToNow(new Date(latestUpdate.createdAt), { locale: ptBR, addSuffix: true })}`
    : nextStage ? `Próxima: ${nextStage.name}` : null;

  return (
    <Link
      to={`/client/projects/${project.id}`}
      className="group block rounded-[6px] border border-border/90 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.04),0_4px_14px_rgba(0,0,0,0.06)] transition-all duration-200 hover:shadow-[0_8px_30px_rgba(0,0,0,0.10),0_2px_8px_rgba(0,0,0,0.04)] hover:border-foreground/10"
    >
      <div className="px-7 pt-7 pb-6">

        {/* ── HEADER ── */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold text-foreground leading-snug tracking-[-0.025em]">
              {project.name}
            </h2>
            <p className="text-[12px] text-muted-foreground/75 mt-1">
              {client?.company}
            </p>
          </div>
          <span className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-[5px] rounded-md text-[10px] font-semibold uppercase tracking-[0.06em] ring-1 ring-inset leading-none ${statusBadge[project.status] || 'bg-secondary text-muted-foreground ring-border'}`}>
            <span className={`w-[5px] h-[5px] rounded-full ${statusDot[project.status] || 'bg-muted-foreground/40'}`} />
            {statusInfo.clientLabel}
          </span>
        </div>

        {/* ── PROGRESS ── */}
        <div className="mb-8">
          <div className="flex items-baseline justify-between mb-2.5">
            <span className="text-[11px] text-muted-foreground/70">
              {total > 0 ? `${done} de ${total} etapas concluídas` : 'Nenhuma etapa iniciada'}
            </span>
            <span className="font-mono text-[15px] font-extrabold text-foreground tabular-nums tracking-tight">
              {progress}%
            </span>
          </div>
          <div className="h-[6px] bg-foreground/[0.055] dark:bg-foreground/[0.10] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${progressFill[project.status] || 'bg-primary'}`}
              style={{ width: `${Math.max(progress, 2)}%` }}
            />
          </div>
          {currentStage && (
            <p className="text-[10.5px] text-muted-foreground/55 mt-2">
              Etapa atual · <span className="text-muted-foreground/70">{currentStage.name}</span>
            </p>
          )}
        </div>

        {/* ── SITUAÇÃO ── */}
        <div className="mb-8">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/50 mb-2 block leading-none">
            Situação atual
          </span>
          <div className={`rounded-lg border px-4 py-3 ${insightStyle[insight.tone]}`}>
            <p className="text-[12px] font-semibold flex items-center gap-2.5 leading-tight">
              <span className={`w-[6px] h-[6px] rounded-full shrink-0 ${insightDot[insight.tone]}`} />
              {insight.text}
            </p>
          </div>
        </div>

        {/* ── INFO GRID ── */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-5 mb-8">
          <div>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground/50 block leading-none">Início</span>
            <p className="font-mono text-[13px] text-foreground font-semibold mt-1.5 tabular-nums leading-none">
              {format(new Date(project.startDate), "dd MMM yyyy", { locale: ptBR })}
            </p>
          </div>
          <div>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground/50 block leading-none">Entrega prevista</span>
            <p className="font-mono text-[13px] text-foreground font-semibold mt-1.5 tabular-nums leading-none">
              {format(deadline, "dd MMM yyyy", { locale: ptBR })}
            </p>
          </div>
          {project.address && (
            <div>
              <span className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground/50 block leading-none">Local</span>
              <p className="text-[13px] text-foreground font-semibold mt-1.5 truncate leading-none">{project.address}</p>
            </div>
          )}
          <div>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground/50 block leading-none">Prazo restante</span>
            <p className={`font-mono text-[13px] font-semibold mt-1.5 tabular-nums leading-none ${deadlineToneClass(deadlineInfo.tone)}`}>
              {deadlineInfo.clientLabel}
            </p>
          </div>
        </div>

        {/* ── TIMELINE ── */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[9.5px] font-medium text-muted-foreground/45 font-mono tabular-nums">
              {format(new Date(project.startDate), "MMM yy", { locale: ptBR })}
            </span>
            <span className="text-[9.5px] font-semibold text-foreground/45 uppercase tracking-[0.08em]">
              Hoje
            </span>
            <span className="text-[9.5px] font-medium text-muted-foreground/45 font-mono tabular-nums">
              {format(deadline, "MMM yy", { locale: ptBR })}
            </span>
          </div>
          <div className="relative h-[4px] bg-foreground/[0.06] dark:bg-foreground/[0.10] rounded-full overflow-visible">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-foreground/[0.08] dark:bg-foreground/[0.14]"
              style={{ width: `${tPos}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-[11px] h-[11px] rounded-full bg-foreground shadow-[0_0_0_2.5px_hsl(var(--card)),0_0_0_4.5px_hsl(var(--foreground)/0.10)] transition-all duration-700"
              style={{ left: `clamp(5px, ${tPos}%, calc(100% - 5px))` }}
            />
          </div>
        </div>

        {/* ── FOOTER ── */}
        <div className="flex items-center justify-between pt-5 border-t border-border/50">
          {micro ? (
            <span className="text-[10.5px] text-muted-foreground/50">{micro}</span>
          ) : <span />}
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-primary-foreground bg-primary px-4 py-2 rounded-lg shadow-sm transition-all duration-200 group-hover:shadow-md group-hover:gap-2.5">
            Acompanhar obra
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </div>

      </div>
    </Link>
  );
}
