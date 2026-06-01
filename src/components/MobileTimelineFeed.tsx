import { useNavigate } from 'react-router-dom';
import { format, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { StatusBadge } from '@/components/StatusBadge';
import { getProjectStages } from '@/stores/projectStore';
import { getStageProgressWithChecklist } from '@/stores/checklistStore';
import { computeProjectProgress } from '@/lib/projectProgress';
import type { Project } from '@/types';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

const statusColor: Record<string, string> = {
  completed: 'bg-status-active',
  in_progress: 'bg-primary',
  pending: 'bg-muted-foreground/30',
  blocked: 'bg-status-risk',
};

interface MobileTimelineFeedProps {
  projects: Project[];
  basePath: string;
  title: string;
  subtitle: string;
  headerExtra?: React.ReactNode;
}

export function MobileTimelineFeed({ projects, basePath, title, subtitle, headerExtra }: MobileTimelineFeedProps) {
  const navigate = useNavigate();

  if (!projects.length) return null;

  return (
    <div className="px-4 py-5">
      <div className="mb-5">
        <h1 className="font-display text-lg font-semibold text-foreground tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        {headerExtra && <div className="mt-3">{headerExtra}</div>}
      </div>

      <div className="space-y-3">
        {projects.map((project, i) => {
          const stages = getProjectStages(project.id);
          const progress = computeProjectProgress(project.id).value;
          const start = parseISO(project.startDate);
          const end = parseISO(project.deadline);
          const daysLeft = differenceInDays(end, new Date());

          return (
            <div
              key={project.id}
              className="panel overflow-hidden"
              style={{ animation: `fade-in 0.15s ease-out ${i * 0.06}s both` }}
            >
              {/* Project header */}
              <button
                onClick={() => navigate(`${basePath}/${project.id}`)}
                className="w-full text-left p-4 flex items-center gap-3 active:bg-accent/40 transition-colors duration-150"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <h3 className="text-sm font-semibold text-foreground truncate">{project.name}</h3>
                    <StatusBadge status={project.status} className="text-[10px]" />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-mono-data">
                      {format(start, 'dd/MM/yy')} → {format(end, 'dd/MM/yy')}
                    </span>
                    <span className={cn(
                      'font-semibold',
                      daysLeft < 0 ? 'text-destructive' : daysLeft < 30 ? 'text-status-risk' : 'text-muted-foreground'
                    )}>
                      {daysLeft < 0 ? `${Math.abs(daysLeft)}d atraso` : `${daysLeft}d restantes`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-data text-sm font-semibold text-foreground">{progress}%</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>

              {/* Progress bar */}
              <div className="px-4 pb-1">
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 bg-primary"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Stages — lista densa com respiro e divisores */}
              {stages.length > 0 && (
                <div className="px-4 pb-3 pt-3 border-t border-border/60 divide-y divide-border/40">
                  {stages.map((stage) => {
                    const stageProgress = getStageProgressWithChecklist(stage);
                    const isActive = stage.status === 'in_progress';
                    const isDone = stage.status === 'completed';
                    return (
                      <div key={stage.id} className="flex items-center gap-3 py-2">
                        <div className={cn('h-2 w-2 rounded-full shrink-0', statusColor[stage.status])} />
                        <span className={cn(
                          'text-[13px] flex-1 truncate leading-snug',
                          isDone || isActive ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                          {stage.name}
                        </span>
                        <span className="text-[12px] font-mono-data tabular-nums text-muted-foreground shrink-0 w-10 text-right">
                          {stageProgress}%
                        </span>
                        <div className="w-14 h-1.5 bg-muted rounded-full overflow-hidden shrink-0">
                          <div
                            className={cn('h-full rounded-full transition-all', statusColor[stage.status])}
                            style={{ width: `${stageProgress}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
