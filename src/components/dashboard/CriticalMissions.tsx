import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { OperationalSignal, CATEGORY_LABEL } from '@/lib/operationalSignals';
import { ArrowRight } from 'lucide-react';

const SEVERITY_STYLE = {
  critical: 'border-destructive/30 bg-destructive/5',
  attention: 'border-status-warning/30 bg-status-warning/5',
};

export function CriticalMissions({ missions }: { missions: OperationalSignal[] }) {
  if (missions.length === 0) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Missões Críticas</h3>
      <div className="grid gap-3">
        {missions.slice(0, 3).map((mission) => (
          <div key={mission.id} className={cn("p-4 rounded-[6px] border", SEVERITY_STYLE[mission.severity])}>
            <div className="flex justify-between items-start mb-2">
              <span className={cn(
                "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
                mission.severity === 'critical' ? 'text-destructive bg-destructive/10' : 'text-status-warning bg-status-warning/10'
              )}>
                {mission.severity === 'critical' ? 'Crítico' : 'Atenção'}
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">{CATEGORY_LABEL[mission.category]}</span>
            </div>
            <h4 className="text-[13px] font-semibold text-foreground leading-snug">{mission.title}</h4>
            <p className="text-[11px] text-muted-foreground mt-1">{mission.impact}</p>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-[11px] text-foreground font-medium flex items-center gap-1.5">
                <span className="text-muted-foreground italic">Ação:</span>
                {mission.nextAction}
              </div>
              <Link to={mission.href} className="text-[11px] font-bold text-primary flex items-center gap-1">
                Resolver <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
