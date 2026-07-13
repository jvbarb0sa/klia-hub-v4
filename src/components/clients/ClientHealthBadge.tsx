import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ClientHealth, HealthTone } from '@/lib/clientHealth';
import { CheckCircle2, Circle, AlertTriangle, AlertOctagon, MinusCircle } from 'lucide-react';

const toneStyles: Record<HealthTone, { bg: string; text: string; ring: string; bar: string; dot: string }> = {
  healthy:  { bg: 'bg-emerald-500/10',     text: 'text-emerald-600 dark:text-emerald-400', ring: 'border-emerald-500/30', bar: 'bg-emerald-500',           dot: 'bg-emerald-500' },
  neutral:  { bg: 'bg-muted',              text: 'text-foreground',                        ring: 'border-border',         bar: 'bg-muted-foreground/60',   dot: 'bg-muted-foreground/60' },
  warning:  { bg: 'bg-amber-500/10',       text: 'text-amber-600 dark:text-amber-400',     ring: 'border-amber-500/30',   bar: 'bg-amber-500',             dot: 'bg-amber-500' },
  critical: { bg: 'bg-destructive/10',     text: 'text-destructive',                       ring: 'border-destructive/30', bar: 'bg-destructive',           dot: 'bg-destructive' },
  idle:     { bg: 'bg-muted/50',           text: 'text-muted-foreground',                  ring: 'border-border',         bar: 'bg-muted-foreground/30',   dot: 'bg-muted-foreground/30' },
};

const toneIcon: Record<HealthTone, typeof Circle> = {
  healthy:  CheckCircle2,
  neutral:  Circle,
  warning:  AlertTriangle,
  critical: AlertOctagon,
  idle:     MinusCircle,
};

interface Props {
  health: ClientHealth;
  variant?: 'badge' | 'dot' | 'compact';
  className?: string;
}

export function ClientHealthBadge({ health, variant = 'badge', className }: Props) {
  const style = toneStyles[health.tone];
  const Icon = toneIcon[health.tone];
  const isIdle = health.score === null;

  const tooltipContent = (
    <div className="w-[260px] p-1">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Health Score</span>
        {!isIdle && (
          <span className={cn('text-[18px] font-bold tabular-nums leading-none', style.text)}>{health.score}<span className="text-[10px] text-muted-foreground font-medium">/100</span></span>
        )}
      </div>
      <p className={cn('text-[11px] font-semibold mb-2.5', style.text)}>{health.label}</p>
      {health.breakdown.length > 0 && (
        <div className="space-y-1.5 border-t border-border pt-2">
          {health.breakdown.map(item => (
            <div key={item.key} className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-foreground/80 font-medium">{item.label}</span>
                <span className="text-[10px] tabular-nums text-muted-foreground">{item.value}</span>
              </div>
              <div className="h-[3px] w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    item.value >= 80 ? 'bg-emerald-500' : item.value >= 60 ? 'bg-muted-foreground/50' : item.value >= 40 ? 'bg-amber-500' : 'bg-destructive',
                  )}
                  style={{ width: `${item.value}%` }}
                />
              </div>
              <p className="text-[9.5px] text-muted-foreground leading-tight">{item.detail}</p>
            </div>
          ))}
        </div>
      )}
      {health.topRisks.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-border">
          <p className="text-[9.5px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Atenção</p>
          <ul className="space-y-0.5">
            {health.topRisks.map((r, i) => (
              <li key={i} className="text-[10.5px] text-foreground/80 flex items-start gap-1">
                <span className="text-destructive shrink-0">·</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  if (variant === 'dot') {
    return (
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn('w-2 h-2 rounded-full shrink-0', style.dot, health.tone === 'critical' && 'animate-pulse', className)} />
          </TooltipTrigger>
          <TooltipContent side="right" className="p-2.5" style={{ borderRadius: 6 }}>
            {tooltipContent}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (variant === 'compact') {
    return (
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn('inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-[4px] border cursor-default', style.bg, style.ring, className)}>
              <Icon className={cn('h-2.5 w-2.5', style.text, health.tone === 'critical' && 'animate-pulse')} aria-hidden />
              <span className={cn('text-[10px] font-bold tabular-nums leading-none', style.text)}>
                {isIdle ? '—' : health.score}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="right" className="p-2.5" style={{ borderRadius: 6 }}>
            {tooltipContent}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Default: full badge
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn('inline-flex items-center gap-2 px-2 py-1 rounded-[5px] border cursor-default', style.bg, style.ring, className)}>
            <div className="flex items-center gap-1.5">
              <Icon className={cn('h-3 w-3', style.text, health.tone === 'critical' && 'animate-pulse')} aria-hidden />
              <span className={cn('text-[11px] font-bold tabular-nums leading-none', style.text)}>
                {isIdle ? '—' : health.score}
              </span>
            </div>
            <span className={cn('text-[10px] font-semibold uppercase tracking-wider', style.text, 'opacity-80')}>
              {health.label}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" className="p-2.5" style={{ borderRadius: 6 }}>
          {tooltipContent}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}