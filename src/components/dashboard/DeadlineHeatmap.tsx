import { memo } from 'react';
import { differenceInDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Clock, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/EmptyState';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export interface DeadlineItem {
  id: string;
  name: string;
  deadline: string;
  progress: number;
  daysLeft?: number;
}

function getUrgency(daysLeft: number): { label: string; color: string; bg: string; border: string } {
  if (daysLeft < 0) return { label: 'Atrasado', color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20' };
  if (daysLeft <= 7) return { label: '≤ 7d', color: 'text-destructive', bg: 'bg-destructive/8', border: 'border-destructive/15' };
  if (daysLeft <= 14) return { label: '≤ 14d', color: 'text-status-warning', bg: 'bg-status-warning/8', border: 'border-status-warning/15' };
  if (daysLeft <= 30) return { label: '≤ 30d', color: 'text-status-info', bg: 'bg-status-info/8', border: 'border-status-info/15' };
  return { label: `${daysLeft}d`, color: 'text-status-success', bg: 'bg-status-success/8', border: 'border-status-success/15' };
}

function DeadlineHeatmapImpl({ items }: { items: DeadlineItem[] }) {
  // Um `return null` aqui deixaria o painel que o envolve como casca vazia só com
  // título — o "painel fantasma". Empty state é informação; painel vazio não é.
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="Nenhum prazo à vista"
        description="Nenhuma obra ativa com data de entrega definida."
      />
    );
  }

  const today = new Date();
  const sorted = items.map(item => ({
    ...item,
    daysLeft: item.daysLeft ?? differenceInDays(new Date(item.deadline), today),
  }));

  return (
    <TooltipProvider>
      <div className="space-y-1">
        {sorted.map(item => {
          const urgency = getUrgency(item.daysLeft);
          return (
            <Link
              key={item.id}
              to={`/internal/projects/${item.id}`}
              className="group flex items-center gap-3 py-2 px-1 rounded-md hover:bg-accent/40 transition-all"
            >
              {/* Urgency indicator bar */}
              <div className={cn('w-1 h-8 rounded-full shrink-0', urgency.bg, urgency.border, 'border')} />
              
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-medium text-foreground truncate">{item.name}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {item.daysLeft < 0
                    ? `${Math.abs(item.daysLeft)} dias de atraso`
                    : `${format(new Date(item.deadline), "dd MMM", { locale: ptBR })} · ${item.daysLeft}d restantes`
                  }
                </p>
              </div>

              {/* Progress mini bar */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="w-16 shrink-0">
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all', {
                          'bg-destructive': item.daysLeft < 0,
                          'bg-status-warning': item.daysLeft >= 0 && item.daysLeft <= 14,
                          'bg-status-success': item.daysLeft > 14,
                        })}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" className="text-[11px]">
                  {item.progress}% concluído
                </TooltipContent>
              </Tooltip>

              <Badge className={cn('text-[9px] font-bold tabular-nums px-1.5 py-0', urgency.bg, urgency.color, urgency.border)}>
                {urgency.label}
              </Badge>
            </Link>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

export const DeadlineHeatmap = memo(DeadlineHeatmapImpl);
