import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getProjectStages, getProjectUpdates } from '@/stores/projectStore';
import { getStageProgressWithChecklist } from '@/stores/checklistStore';
import { computeProjectProgress } from '@/lib/projectProgress';
import { computeDeadline, deadlineToneClass } from '@/lib/projectDeadline';
import { computeProjectStatus } from '@/lib/projectStatus';
import type { Project } from '@/types';
import { ArrowRight, Clock, AlertTriangle, CheckCircle2, PauseCircle, XCircle, CircleDot, Circle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ClientProjectListRowProps {
  project: Project;
  index: number;
}

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 260, damping: 24, delay: 0.05 + i * 0.02 },
  }),
};

export function ClientProjectListRow({ project, index }: ClientProjectListRowProps) {
  const stages = getProjectStages(project.id);
  const progress = computeProjectProgress(project.id).value;
  const currentStage = stages.find(s => s.status === 'in_progress');
  const nextStage = stages.find(s => s.status === 'pending');
  const stageLabel = currentStage?.name || nextStage?.name;

  const deadlineInfo = computeDeadline({
    deadline: project.deadline,
    isCompleted: project.status === 'completed',
  });
  const statusInfo = computeProjectStatus(project.status);

  const updates = getProjectUpdates(project.id).filter(u => u.isClientVisible);
  const latestUpdate = updates[0];
  const microUpdate = latestUpdate
    ? `Atualizado ${formatDistanceToNow(new Date(latestUpdate.createdAt), { locale: ptBR, addSuffix: true })}`
    : null;

  const statusIcon: Record<string, typeof Circle> = {
    active: CircleDot, completed: CheckCircle2,
    cooling: AlertTriangle, paused: PauseCircle,
    risk: AlertTriangle, lost: XCircle,
  };
  const StatusIcon = statusIcon[project.status] || Circle;

  // Mini Stage Segments Bar
  const renderMiniProgressBar = () => {
    if (stages.length === 0) return null;
    return (
      <div className="flex gap-[2px] w-[60px]">
        {stages.map(stage => {
          const stProgress = getStageProgressWithChecklist(stage);
          const effectiveStatus = stProgress === 100 ? 'completed' : stage.status;
          const showPartial = effectiveStatus === 'in_progress' && stProgress > 0 && stProgress < 100;
          
          const colorMap: Record<string, string> = {
            completed: 'hsl(var(--foreground))',
            in_progress: 'hsl(var(--primary))',
            pending: 'hsl(var(--border))',
            blocked: 'hsl(var(--destructive))',
          };
          const color = colorMap[effectiveStatus] || 'hsl(var(--border))';

          return (
            <div key={stage.id} className="flex-1 overflow-hidden h-1.5 rounded-[1px] bg-border">
              <div
                className="h-full transition-all"
                style={{
                  width: showPartial ? `${stProgress}%` : effectiveStatus === 'pending' ? '0%' : '100%',
                  background: color,
                }}
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <motion.div
      layout
      custom={index}
      initial="hidden"
      animate="visible"
      variants={rowVariants}
    >
      <Link
        to={`/client/projects/${project.id}`}
        className="group flex flex-col md:flex-row md:items-center gap-4 bg-card border border-border/60 hover:border-border hover:bg-muted/30 transition-all duration-200 rounded-lg p-3 sm:px-5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]"
      >
        {/* Left: Info */}
        <div className="flex-1 min-w-0 flex items-center gap-4">
          {/* Status Icon */}
          <div className={`hidden md:flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${project.status === 'risk' ? 'bg-status-warning/10 text-status-warning' : 'bg-muted text-muted-foreground/70'}`}>
            <StatusIcon className="w-4 h-4" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="text-[14px] font-semibold text-foreground truncate leading-tight">
                {project.name}
              </h3>
              {project.status === 'risk' && (
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-status-warning/10 text-status-warning text-[9px] font-bold uppercase tracking-wider animate-pulse">
                  Risco
                </span>
              )}
            </div>
            
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {stageLabel && (
                <div className="flex items-center gap-1.5">
                  <div
                    className="rounded-full shrink-0"
                    style={{
                      width: 5, height: 5,
                      background: currentStage ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                    }}
                  />
                  <span className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                    {currentStage ? 'Andamento' : 'Próxima'}: <span className="text-foreground/80 font-medium">{stageLabel}</span>
                  </span>
                </div>
              )}
              
              {microUpdate && (
                <>
                  <span className="hidden md:inline text-muted-foreground/30 text-[10px]">|</span>
                  <span className="text-[10px] text-muted-foreground/60 truncate">{microUpdate}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Center/Right: Metrics */}
        <div className="flex items-center gap-6 shrink-0 justify-between md:justify-end border-t md:border-t-0 border-border/50 pt-3 md:pt-0">
          
          {/* Progress */}
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-0.5 w-[36px] justify-end">
              <span className="text-[15px] font-semibold text-foreground tabular-nums leading-none tracking-tight">
                {progress}
              </span>
              <span className="text-[10px] font-semibold text-muted-foreground">%</span>
            </div>
            <div className="hidden sm:block">
              {renderMiniProgressBar()}
            </div>
          </div>

          {/* Deadline */}
          <div className="flex items-center gap-1.5 w-[90px] justify-end">
            <Clock className="hidden sm:block h-3 w-3 text-muted-foreground/40" />
            <span className={`text-[11px] font-semibold tabular-nums ${deadlineToneClass(deadlineInfo.tone)}`}>
              {deadlineInfo.clientLabel}
            </span>
          </div>

          <ArrowRight className="hidden md:block h-4 w-4 text-muted-foreground/30 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary" />
        </div>
      </Link>
    </motion.div>
  );
}
