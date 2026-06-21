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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item, i) => {
        const inner = (
          <div
            className={cn(
              'flex flex-col gap-3 bg-card rounded-[8px] p-6 border border-border/60 transition-all duration-200',
              item.href ? 'hover:border-primary/20 hover:shadow-md cursor-pointer shadow-sm' : 'shadow-sm'
            )}
          >
            <span className="text-[13px] font-medium text-muted-foreground tracking-wide">
              {item.label}
            </span>
            <span
              className={cn(
                'text-[32px] font-semibold tabular-nums leading-none tracking-tight',
                item.tone === 'critical' ? 'text-destructive' :
                item.tone === 'attention' ? 'text-amber-600 dark:text-amber-500' : 'text-foreground'
              )}
            >
              {item.value}
            </span>
          </div>
        );

        return item.href ? (
          <Link key={i} to={item.href} className="block outline-none rounded-[8px] focus-visible:ring-2 focus-visible:ring-ring">{inner}</Link>
        ) : (
          <div key={i}>{inner}</div>
        );
      })}
    </div>
  );
}
