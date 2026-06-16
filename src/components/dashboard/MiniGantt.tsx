import { memo } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { computeDeadline } from '@/lib/projectDeadline';

interface GanttItem {
  id: string;
  name: string;
  startDate: string;
  deadline: string;
  progress: number;
  status: string;
}

function MiniGanttImpl({ items }: { items: GanttItem[] }) {
  if (items.length === 0) return null;

  const allDates = items.flatMap(i => [new Date(i.startDate).getTime(), new Date(i.deadline).getTime()]);
  const globalStart = Math.min(...allDates);
  const globalEnd = Math.max(...allDates);
  const totalSpan = Math.max(globalEnd - globalStart, 1);
  const today = new Date();
  const todayPct = Math.min(100, Math.max(0, ((today.getTime() - globalStart) / totalSpan) * 100));

  return (
    <TooltipProvider>
      <div className="space-y-3 md:space-y-1.5">
        {items.map(item => {
          const start = new Date(item.startDate).getTime();
          const end = new Date(item.deadline).getTime();
          const leftPct = ((start - globalStart) / totalSpan) * 100;
          const widthPct = Math.max(3, ((end - start) / totalSpan) * 100);
          const deadline = computeDeadline({
            deadline: item.deadline,
            isCompleted: item.status === 'completed',
            now: today,
          });
          const isOverdue = deadline.bucket === 'late';
          const isRisk = item.status === 'risk';

          const trackColor = isOverdue
            ? 'bg-destructive/15 border-destructive/25'
            : isRisk
            ? 'bg-destructive/10 border-destructive/20'
            : 'bg-primary/10 border-primary/15';

          const fillColor = isOverdue
            ? 'bg-destructive/70'
            : isRisk
            ? 'bg-destructive/55'
            : 'bg-primary/60';

          return (
            <Link
              key={item.id}
              to={`/internal/projects/${item.id}`}
              className="group grid grid-cols-[110px_1fr] md:grid-cols-[200px_1fr] items-center gap-3 py-2 md:py-1 rounded-sm hover:bg-muted/40 active:bg-muted/60 transition-colors min-h-[44px] md:min-h-0"
            >
              {/* Left column: name + meta */}
              <div className="min-w-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="text-[13px] md:text-xs font-medium text-foreground truncate leading-tight">
                      {item.name}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-[11px] max-w-[280px]">
                    {item.name}
                  </TooltipContent>
                </Tooltip>
                <div className="text-[12px] md:text-[10px] text-muted-foreground truncate tabular-nums mt-0.5">
                  {item.progress}% · {deadline.shortLabel}
                </div>
              </div>

              {/* Right column: gantt track */}
              <div className="relative h-4 md:h-3">
                {/* Today marker inside the track only */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-primary/40 pointer-events-none z-sticky"
                  style={{ left: `${todayPct}%` }}
                />
                {/* Bar track */}
                <div
                  className={cn('absolute top-1/2 -translate-y-1/2 h-3 md:h-2.5 rounded-sm border', trackColor)}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="absolute inset-0">
                        <div
                          className={cn('h-full rounded-sm', fillColor)}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[11px]">
                      <strong>{item.name}</strong> · {item.progress}% · {deadline.contextLabel}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

export const MiniGantt = memo(MiniGanttImpl);
