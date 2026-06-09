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
            "px-4 py-3 rounded-[6px] border border-border bg-card flex flex-col gap-0.5",
            item.href && "hover:border-primary/30 transition-colors"
          )}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.label}</span>
          <span className={cn(
            "text-lg font-semibold tabular-nums",
            item.tone === 'critical' ? 'text-destructive' : 
            item.tone === 'attention' ? 'text-status-warning' : 'text-foreground'
          )}>
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
