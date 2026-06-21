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
    <div className="overflow-hidden rounded-[6px] border border-border bg-card">
      <div className="divide-y divide-border sm:grid sm:grid-cols-2 md:grid-cols-4 sm:gap-px sm:divide-y-0 sm:bg-border">
        {items.map((item, i) => {
          const inner = (
            <div
              className={cn(
                'flex flex-col gap-1.5 bg-card px-5 py-4 transition-colors',
                item.href && 'hover:bg-accent/40 cursor-pointer'
              )}
            >
              <span className="text-[11px] font-medium text-muted-foreground tracking-wide">
                {item.label}
              </span>
              <span
                className={cn(
                  'text-[26px] font-semibold tabular-nums leading-none tracking-tight',
                  item.tone === 'critical' && 'text-destructive',
                  item.tone === 'attention' && 'text-[hsl(var(--status-warning))]',
                  (!item.tone || item.tone === 'default') && 'text-foreground'
                )}
              >
                {item.value}
              </span>
            </div>
          );

          return item.href ? (
            <Link key={i} to={item.href}>{inner}</Link>
          ) : (
            <div key={i}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}
