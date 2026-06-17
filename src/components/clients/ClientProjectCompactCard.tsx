import { Link } from 'react-router-dom';
import { formatDistanceToNow, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getProjectStages, getProjectUpdates } from '@/stores/projectStore';
import { getStageProgressWithChecklist } from '@/stores/checklistStore';
import { computeProjectProgress } from '@/lib/projectProgress';
import { computeDeadline, deadlineToneClass } from '@/lib/projectDeadline';
import { computeProjectStatus } from '@/lib/projectStatus';
import { getOperationalInsight, type InsightTone } from '@/components/OperationalInsight';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { Project } from '@/types';
import { ArrowRight, Clock, TrendingUp, TrendingDown, CheckCircle2, AlertTriangle, PauseCircle, XCircle, CircleDot, Circle } from 'lucide-react';
import { motion } from 'framer-motion';

/* ── Tone configs ── */
const insightDot: Record<InsightTone, string> = {
  positive: 'bg-status-success',
  neutral: 'bg-muted-foreground/50',
  warning: 'bg-status-warning',
};

const insightText: Record<InsightTone, string> = {
  positive: 'text-status-success',
  neutral: 'text-muted-foreground',
  warning: 'text-status-warning',
};

/* ── Stage Segments ── */
function StageSegments({ projectId }: { projectId: string }) {
  const stages = getProjectStages(projectId);
  if (stages.length === 0) return null;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex gap-[3px] w-full">
        {stages.map(stage => {
          const progress = getStageProgressWithChecklist(stage);
          const effectiveStatus = progress === 100 ? 'completed' : stage.status;
          const showPartial = effectiveStatus === 'in_progress' && progress > 0 && progress < 100;

          const colorMap: Record<string, string> = {
            completed: 'hsl(var(--foreground))',
            in_progress: 'hsl(var(--primary))',
            pending: 'hsl(var(--border))',
            blocked: 'hsl(var(--destructive))',
          };
          const color = colorMap[effectiveStatus] || 'hsl(var(--border))';

          return (
            <Tooltip key={stage.id}>
              <TooltipTrigger asChild>
                <div className="flex-1 cursor-default">
                  <div
                    className="w-full overflow-hidden"
                    style={{ height: 5, borderRadius: 3, background: 'hsl(var(--border))' }}
                  >
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: showPartial ? `${progress}%` : effectiveStatus === 'pending' ? '0%' : '100%',
                        background: color,
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-[11px]" style={{ borderRadius: 6 }}>
                {stage.name} · {progress}%
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

/* ── Next Action ── */
function getNextAction(projectId: string): string | null {
  const stages = getProjectStages(projectId);
  const currentStage = stages.find(s => s.status === 'in_progress');
  if (!currentStage?.checklist?.length) return null;

  const pending = currentStage.checklist.find(item => !item.completed);
  if (pending) return pending.label;
  return null;
}

/* ── Weekly Variation (simulated from progress) ── */
function getWeeklyVariation(progress: number): number {
  // Simulate weekly delta based on current progress
  if (progress === 0 || progress === 100) return 0;
  return Math.min(12, Math.max(1, Math.round(progress * 0.08)));
}

/* ── Card Component ── */
interface ClientProjectCompactCardProps {
  project: Project;
  index: number;
}

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 260, damping: 24, delay: 0.05 + i * 0.02 },
  }),
};

export function ClientProjectCompactCard({ project, index }: ClientProjectCompactCardProps) {
  const stages = getProjectStages(project.id);
  const progress = computeProjectProgress(project.id).value;
  const currentStage = stages.find(s => s.status === 'in_progress');
  const nextStage = stages.find(s => s.status === 'pending');
  const stageLabel = currentStage?.name || nextStage?.name;
  const done = stages.filter(s => s.status === 'completed' || getStageProgressWithChecklist(s) === 100).length;
  const total = stages.length;

  const deadlineInfo = computeDeadline({
    deadline: project.deadline,
    isCompleted: project.status === 'completed',
  });
  const statusInfo = computeProjectStatus(project.status);

  const insight = getOperationalInsight(stages, progress, project);
  const nextAction = getNextAction(project.id);
  const weeklyVar = getWeeklyVariation(progress);

  const updates = getProjectUpdates(project.id).filter(u => u.isClientVisible);
  const latestUpdate = updates[0];
  const micro = latestUpdate
    ? `Atualizado ${formatDistanceToNow(new Date(latestUpdate.createdAt), { locale: ptBR, addSuffix: true })}`
    : null;

  const statusDot: Record<string, string> = {
    active: 'bg-status-success', completed: 'bg-status-success',
    cooling: 'bg-status-warning', paused: 'bg-muted-foreground/40',
    risk: 'bg-destructive', lost: 'bg-destructive',
  };
  void statusDot;
  const statusIcon: Record<string, typeof Circle> = {
    active: CircleDot, completed: CheckCircle2,
    cooling: AlertTriangle, paused: PauseCircle,
    risk: AlertTriangle, lost: XCircle,
  };
  const StatusIcon = statusIcon[project.status] || Circle;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: index * 0.05 }}
      className="group relative bg-card rounded-[8px] border border-border overflow-hidden hover:shadow-md transition-all hover:border-primary/20 flex flex-col min-h-[160px]"
    >
      <Link
        to={`/client/projects/${project.id}`}
        className="block flex-1 outline-none hover:bg-muted/20 active:scale-[0.99] transition-transform"
      >
        {/* Top section */}
        <div style={{ padding: '20px 24px 16px' }}>
          {/* Header: Name + Status + Progress */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-[15px] font-semibold text-foreground truncate leading-tight tracking-[-0.02em]">
                  {project.name}
                </h3>
                {project.status === 'risk' && (
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-status-warning/10 text-status-warning text-[9px] font-bold uppercase tracking-wider animate-pulse">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    Risco
                  </span>
                )}
              </div>
              {stageLabel && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div
                    className="rounded-full shrink-0"
                    style={{
                      width: 5, height: 5,
                      background: currentStage ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                    }}
                  />
                  <span className="text-[11px] text-muted-foreground truncate">
                    {currentStage ? 'Em andamento' : 'Próxima'}: <span className="text-foreground/80 font-medium">{stageLabel}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Progress number + weekly variation */}
            <div className="text-right shrink-0">
              <div className="flex items-baseline gap-1 justify-end">
                <span className="text-[22px] font-semibold text-foreground tabular-nums leading-none tracking-tight">
                  {progress}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">%</span>
              </div>
              {weeklyVar > 0 && (
                <div className="flex items-center gap-0.5 justify-end mt-0.5">
                  <TrendingUp className="h-2.5 w-2.5 text-status-success" />
                  <span className="text-[9px] font-semibold text-status-success tabular-nums">+{weeklyVar}%</span>
                </div>
              )}
              {total > 0 && (
                <p className="text-[10px] text-muted-foreground/60 mt-0.5">{done}/{total} etapas</p>
              )}
            </div>
          </div>

          {/* Stage segments */}
          <div className="mb-4">
            <StageSegments projectId={project.id} />
          </div>

          {/* Next action / Contexto de bloqueio */}
          {project.status === 'risk' || currentStage?.status === 'blocked' ? (
            <div className="mb-3 p-2 rounded bg-status-warning/5 border border-status-warning/20 flex items-start gap-2">
              <AlertTriangle className="h-3 w-3 text-status-warning mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-status-warning font-bold uppercase tracking-wider leading-none">Atenção Necessária</p>
                <p className="text-[11px] text-foreground/80 mt-1 leading-tight font-medium">
                  {currentStage?.status === 'blocked' ? `Etapa "${currentStage.name}" está bloqueada.` : 'Obra requer revisão imediata da equipe.'}
                </p>
              </div>
            </div>
          ) : nextAction ? (
            <div className="mb-3 flex items-center gap-1.5">
              <div className="h-1 w-1 rounded-full bg-primary shrink-0" />
              <span className="text-[10px] text-primary font-medium truncate">
                Próximo: {nextAction}
              </span>
            </div>
          ) : null}

          {/* Insight + Deadline row */}
          <div className="flex items-center justify-between gap-3">
            {/* Insight inline */}
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <div className={`w-[5px] h-[5px] rounded-full shrink-0 ${insightDot[insight.tone]}`} />
              <span className={`text-[11px] font-medium truncate ${insightText[insight.tone]}`}>
                {insight.text}
              </span>
            </div>

            {/* Deadline */}
            <div className="flex items-center gap-1 shrink-0">
              <Clock className="h-3 w-3 text-muted-foreground/40" />
              <span className={`text-[11px] font-semibold tabular-nums ${deadlineToneClass(deadlineInfo.tone)}`}>
                {deadlineInfo.clientLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between bg-muted/30 group-hover:bg-primary/[0.03] border-t border-border/50 transition-colors duration-200" style={{ padding: '10px 24px' }}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
              <StatusIcon className="h-2.5 w-2.5 text-muted-foreground/70" aria-hidden />
              <span className="text-muted-foreground/60">{statusInfo.clientLabel}</span>
            </span>
            {micro && (
              <>
                <span className="text-muted-foreground/20">·</span>
                <span className="text-[10px] text-muted-foreground/50 truncate">{micro}</span>
              </>
            )}
          </div>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-primary shrink-0">
            Ver obra
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
