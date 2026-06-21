import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

export interface CommandKpi {
  label: string;
  value: string | number;
  tone?: 'default' | 'critical' | 'attention';
  href?: string;
}

export function CommandStrip({ items }: { items: CommandKpi[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {items.map((item, i) => (
        <div 
          key={i}
          className={cn(
            "px-4 py-3 rounded-[6px] border border-border bg-card flex flex-col gap-1.5 relative overflow-hidden",
            item.href && "hover:border-primary/30 transition-colors"
          )}
        >
          {item.tone === 'critical' && <div className="absolute top-0 left-0 w-1 h-full bg-destructive" />}
          {item.tone === 'attention' && <div className="absolute top-0 left-0 w-1 h-full bg-status-warning" />}
          
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">{item.label}</span>
            {item.tone === 'critical' && (
              <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-destructive/10 text-destructive">
                Risco
              </span>
            )}
            {item.tone === 'attention' && (
              <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-status-warning/10 text-status-warning">
                Atenção
              </span>
            )}
          </div>
          <span className="text-xl font-semibold tabular-nums text-foreground ml-1">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
