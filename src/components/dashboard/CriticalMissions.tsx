import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { OperationalSignal, CATEGORY_LABEL } from '@/lib/operationalSignals';
import { ArrowRight, AlertCircle, AlertTriangle } from 'lucide-react';

const SEVERITY_STYLE = {
  critical: 'border-destructive/20 bg-destructive/[0.02] hover:bg-destructive/[0.05] hover:border-destructive/40 hover:shadow-sm hover:shadow-destructive/10',
  attention: 'border-status-warning/20 bg-status-warning/[0.02] hover:bg-status-warning/[0.05] hover:border-status-warning/40 hover:shadow-sm hover:shadow-status-warning/10',
};

const SEVERITY_ICON = {
  critical: <AlertCircle className="h-4 w-4 text-destructive" />,
  attention: <AlertTriangle className="h-4 w-4 text-status-warning" />,
};

const SEVERITY_BADGE = {
  critical: 'text-destructive bg-destructive/10',
  attention: 'text-status-warning bg-status-warning/10',
};

export function CriticalMissions({ missions }: { missions: OperationalSignal[] }) {
  if (missions.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        <div className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
        </div>
        <h3 className="text-sm font-bold text-foreground">Missões Críticas</h3>
      </div>
      
      <div className="grid gap-3">
        {missions.slice(0, 3).map((mission) => (
          <Link 
            key={mission.id} 
            to={mission.href}
            className={cn(
              "group relative flex flex-col p-4 rounded-[12px] border transition-all duration-200 cursor-pointer overflow-hidden", 
              SEVERITY_STYLE[mission.severity]
            )}
          >
            {/* Glow decorativo suave */}
            <div className={cn(
              "absolute -right-10 -top-10 w-32 h-32 rounded-full blur-[40px] opacity-10 pointer-events-none transition-opacity duration-300 group-hover:opacity-30",
              mission.severity === 'critical' ? 'bg-destructive' : 'bg-status-warning'
            )} />

            <div className="relative z-10">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  {SEVERITY_ICON[mission.severity]}
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                    SEVERITY_BADGE[mission.severity]
                  )}>
                    {mission.severity === 'critical' ? 'Crítico' : 'Atenção'}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground bg-muted/50 px-2 py-1 rounded-md border border-border/50 uppercase tracking-wider">
                  {CATEGORY_LABEL[mission.category]}
                </span>
              </div>
              
              <h4 className="text-sm font-semibold text-foreground leading-snug group-hover:text-primary transition-colors">
                {mission.title}
              </h4>
              
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">
                {mission.impact}
              </p>
              
              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between">
                <div className="text-[11px] text-foreground font-medium flex items-center gap-1.5">
                  <span className="text-muted-foreground">Ação necessária:</span>
                  <span className="font-semibold">{mission.nextAction}</span>
                </div>
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-background/50 border border-border/50 group-hover:bg-primary group-hover:border-primary transition-colors">
                  <ArrowRight className="h-3 w-3 text-muted-foreground group-hover:text-primary-foreground transition-colors" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
