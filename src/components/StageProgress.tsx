import type { Stage } from '@/types';
import { cn } from '@/lib/utils';
import { useChecklistStore, getStageProgressWithChecklist } from '@/stores/checklistStore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface StageProgressProps {
  stages: Stage[];
  currentStageId: string;
  className?: string;
  compact?: boolean;
}

const stageStatusColor: Record<string, string> = {
  completed: 'bg-status-active',
  in_progress: 'bg-primary',
  pending: 'bg-muted',
  blocked: 'bg-status-risk',
};

const stageStatusLabel: Record<string, string> = {
  completed: 'Concluída',
  in_progress: 'Em andamento',
  pending: 'Pendente',
  blocked: 'Bloqueada',
};

export function StageProgress({ stages, currentStageId, className, compact }: StageProgressProps) {
  useChecklistStore();

  return (
    <div className={cn('space-y-2.5', className)}>
      {/* Bar */}
      <TooltipProvider delayDuration={200}>
        <div className="flex gap-[3px]">
          {stages.map((stage) => {
            const progress = getStageProgressWithChecklist(stage);
            const effectiveStatus = progress === 100 ? 'completed' : stage.status;
            const isCurrent = stage.id === currentStageId;
            return (
              <Tooltip key={stage.id}>
                <TooltipTrigger asChild>
                  <div
                    className={cn(
                      'flex-1 rounded-full transition-all duration-300 cursor-pointer',
                      'hover:scale-y-[2] hover:brightness-110',
                      isCurrent ? 'h-[5px]' : 'h-[4px]',
                      stageStatusColor[effectiveStatus]
                    )}
                    style={{ transformOrigin: 'center bottom' }}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  <p className="font-medium">{stage.name}</p>
                  <p className="text-muted-foreground">
                    {stageStatusLabel[effectiveStatus] || effectiveStatus} · {progress}%
                  </p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>
      {/* Labels, hidden in compact mode */}
      {!compact && (
        <div className="flex gap-[3px]">
          {stages.map((stage) => (
            <div key={stage.id} className="flex-1 min-w-0">
              <p className={cn(
                'text-[10px] truncate leading-tight',
                stage.id === currentStageId ? 'text-foreground font-medium' : 'text-muted-foreground'
              )}>
                {stage.name}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
