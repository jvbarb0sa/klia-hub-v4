import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { OperationalSignal, CATEGORY_LABEL } from '@/lib/operationalSignals';
import { ArrowRight, AlertCircle, AlertTriangle } from 'lucide-react';

const SEVERITY_STYLE = {
  critical: 'border-destructive/20 bg-destructive/5 hover:bg-destructive/10 hover:border-destructive/40 hover:shadow-sm hover:shadow-destructive/10',
  attention: 'border-status-warning/20 bg-status-warning/5 hover:bg-status-warning/10 hover:border-status-warning/40 hover:shadow-sm hover:shadow-status-warning/10',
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
  if (missions.length === 0) {
    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">Missões Críticas</h3>
          </div>
        </div>
        <div className="panel p-6 flex flex-col items-center justify-center text-center">
          <AlertCircle className="h-6 w-6 text-muted-foreground/30 mb-2" />
          <p className="text-[13px] font-medium text-foreground">Sem missões críticas</p>
          <p className="text-[11px] text-muted-foreground mt-1">Nenhuma ação imediata necessária no momento.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className="flex h-2 w-2 relative">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
          </div>
          <h3 className="text-sm font-bold text-foreground">Missões Críticas</h3>
        </div>
        {missions.length > 3 && (
          <Link to="/internal/signals" className="text-[11px] font-semibold text-primary hover:underline">
            Ver todas
          </Link>
        )}
      </div>
      
      <div className="grid gap-3">
        {missions.slice(0, 3).map((mission) => (
          <Link 
            key={mission.id} 
            to={mission.href}
            className={cn(
              "group relative flex flex-col p-4 rounded-md border transition-all duration-200 cursor-pointer overflow-hidden", 
              SEVERITY_STYLE[mission.severity]
            )}
          >

            <div className="relative z-base">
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
