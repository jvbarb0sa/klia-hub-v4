import { Link } from 'react-router-dom';
import { ChevronRight, CheckCircle2 } from 'lucide-react';

interface SystemAlert {
  message: string;
  context: string;
  action?: string;
  href?: string;
}

interface NextAction {
  label: string;
  description: string;
  href: string;
}

interface SystemAlertPanelProps {
  alerts: SystemAlert[];
  nextAction?: NextAction;
}

export function SystemAlertPanel({ alerts, nextAction }: SystemAlertPanelProps) {
  const hasContent = alerts.length > 0 || nextAction;

  if (!hasContent) {
    return (
      <div className="flex items-center gap-2.5 px-1 py-3 mb-5">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
        <p className="text-[12.5px] text-muted-foreground">
          Tudo dentro do planejado, nenhuma ação pendente
        </p>
      </div>
    );
  }

  return (
    <div className="panel overflow-hidden mb-6">
      {/* Next Action, first row, visually dominant */}
      {nextAction && (
        <Link
          to={nextAction.href}
          className="group flex items-center gap-3.5 px-5 py-3.5 hover:bg-accent/40 transition-colors border-b border-border/50"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-foreground truncate">
              {nextAction.label}
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-0.5 truncate">
              {nextAction.description}
            </p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/25 group-hover:text-muted-foreground/50 transition-colors shrink-0" />
        </Link>
      )}

      {/* Alert rows */}
      {alerts.map((alert, i) => (
        <div
          key={i}
          className={`flex items-center gap-3.5 px-5 py-3 ${i < alerts.length - 1 ? 'border-b border-border/30' : ''}`}
        >
          <span className="relative flex shrink-0">
            <span className="w-2 h-2 rounded-full bg-destructive" />
            <span className="absolute inset-0 w-2 h-2 rounded-full bg-destructive animate-ping opacity-75" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[12.5px] font-semibold text-foreground/80 truncate">
              {alert.message}
            </p>
            <p className="text-[10.5px] text-muted-foreground/45 mt-0.5 truncate">
              {alert.context}
            </p>
          </div>
          {alert.href && alert.action && (
            <Link
              to={alert.href}
              className="text-[11px] font-semibold text-destructive hover:text-destructive transition-colors shrink-0 px-2.5 py-1 rounded-md bg-destructive/10 hover:bg-destructive/15"
            >
              {alert.action}
            </Link>
          )}
        </div>
      ))}

      {/* All-clear row when there are no alerts but there is a next action */}
      {alerts.length === 0 && nextAction && (
        <div className="flex items-center gap-3.5 px-5 py-3">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <p className="text-[11.5px] text-muted-foreground/50">
            Nenhum alerta ativo
          </p>
        </div>
      )}
    </div>
  );
}
