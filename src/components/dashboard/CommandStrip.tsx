import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { ArrowRight, type LucideIcon } from 'lucide-react';

export interface CommandKpi {
  label: string;
  value: string | number;
  /** Uma frase curta de contexto — explica o número */
  description?: string;
  /** Badge textual: ex. "Necessita ação", "OK", "Atenção" */
  badge?: string;
  tone?: 'default' | 'critical' | 'attention' | 'positive';
  icon?: LucideIcon;
  href?: string;
}

function toneStyles(tone: CommandKpi['tone']) {
  switch (tone) {
    case 'critical':
      return {
        value: 'text-foreground',
        badge: 'bg-destructive/5 text-destructive border-destructive/15',
        dot: 'bg-destructive',
        icon: 'text-destructive/80',
      };
    case 'attention':
      return {
        value: 'text-foreground',
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
        dot: 'bg-amber-500',
        icon: 'text-amber-600 dark:text-amber-500/80',
      };
    case 'positive':
      return {
        value: 'text-foreground',
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        dot: 'bg-emerald-500',
        icon: 'text-emerald-600 dark:text-emerald-500/80',
      };
    default:
      return {
        value: 'text-foreground',
        badge: 'bg-muted/50 text-muted-foreground border-border/50',
        dot: 'bg-muted-foreground/40',
        icon: 'text-muted-foreground/60',
      };
  }
}

function KpiCard({ item }: { item: CommandKpi }) {
  const styles = toneStyles(item.tone);
  const Icon = item.icon;

  return (
    <div
      className={cn(
        'group relative flex flex-col h-full bg-card rounded-[8px] p-5 border border-border/75 transition-all duration-200 min-h-[140px]',
        item.href && 'hover:border-border hover:bg-accent/10 active:scale-[0.98] cursor-pointer'
      )}
    >
      {/* Top row: Label & Icon */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 mt-0.5">
          {item.tone && item.tone !== 'default' && (
            <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', styles.dot)} />
          )}
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            {item.label}
          </span>
        </div>
        {Icon && (
          <Icon className={cn("w-4 h-4 flex-shrink-0 transition-colors", styles.icon)} />
        )}
      </div>

      {/* Main Content: Value & Description */}
      <div className="flex flex-col gap-1 mb-4 flex-grow">
        <span
          className={cn(
            'text-4xl font-semibold tabular-nums tracking-tight leading-none',
            styles.value
          )}
        >
          {item.value}
        </span>
        {item.description && (
          <p className="text-[13px] text-muted-foreground leading-snug mt-1 max-w-[90%]">
            {item.description}
          </p>
        )}
      </div>

      {/* Footer: Badge & Arrow */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-2">
        {item.badge ? (
          <span className={cn(
            'inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
            styles.badge
          )}>
            {item.badge}
          </span>
        ) : (
          <div /> /* Spacer for alignment */
        )}
        
        {item.href && (
          <ArrowRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-foreground transition-all duration-300 group-hover:translate-x-1 flex-shrink-0" />
        )}
      </div>
    </div>
  );
}

export function CommandStrip({ items }: { items: CommandKpi[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item, i) =>
        item.href ? (
          <Link
            key={i}
            to={item.href}
            className="block outline-none rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
          >
            <KpiCard item={item} />
          </Link>
        ) : (
          <KpiCard key={i} item={item} />
        )
      )}
    </div>
  );
}
