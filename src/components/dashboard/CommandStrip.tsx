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
        value: 'text-destructive',
        badge: 'bg-destructive/10 text-destructive border-destructive/20',
        dot: 'bg-destructive',
        card: 'border-destructive/25',
      };
    case 'attention':
      return {
        value: 'text-amber-600 dark:text-amber-400',
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-400/20',
        dot: 'bg-amber-500',
        card: 'border-amber-400/25',
      };
    case 'positive':
      return {
        value: 'text-emerald-600 dark:text-emerald-400',
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-400/20',
        dot: 'bg-emerald-500',
        card: 'border-emerald-400/25',
      };
    default:
      return {
        value: 'text-foreground',
        badge: 'bg-muted text-muted-foreground border-border',
        dot: 'bg-muted-foreground/40',
        card: 'border-border/60',
      };
  }
}

function KpiCard({ item }: { item: CommandKpi }) {
  const styles = toneStyles(item.tone);
  const Icon = item.icon;

  return (
    <div
      className={cn(
        'group relative flex flex-col justify-between gap-4 bg-card rounded-[10px] p-5 border shadow-sm transition-all duration-200 min-h-[130px]',
        styles.card,
        item.href && 'hover:shadow-md hover:border-primary/30 cursor-pointer'
      )}
    >
      {/* Top row: label + icon */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          {/* Status dot + label */}
          <div className="flex items-center gap-1.5">
            {item.tone && item.tone !== 'default' && (
              <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', styles.dot)} />
            )}
            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {item.label}
            </span>
          </div>

          {/* Big number */}
          <span
            className={cn(
              'text-[40px] font-bold tabular-nums leading-none tracking-[-0.03em]',
              styles.value
            )}
          >
            {item.value}
          </span>
        </div>

        {/* Icon badge */}
        {Icon && (
          <div className={cn(
            'w-9 h-9 rounded-[8px] flex items-center justify-center flex-shrink-0 border',
            item.tone === 'critical' ? 'bg-destructive/8 border-destructive/20 text-destructive' :
            item.tone === 'attention' ? 'bg-amber-500/8 border-amber-400/20 text-amber-600 dark:text-amber-400' :
            item.tone === 'positive' ? 'bg-emerald-500/8 border-emerald-400/20 text-emerald-600 dark:text-emerald-400' :
            'bg-muted/60 border-border text-muted-foreground'
          )}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Bottom row: description + badge + CTA */}
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          {/* Contextual description */}
          {item.description && (
            <p className="text-[12px] text-muted-foreground leading-snug">
              {item.description}
            </p>
          )}

          {/* Badge */}
          {item.badge && (
            <span className={cn(
              'inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
              styles.badge
            )}>
              {item.badge}
            </span>
          )}
        </div>

        {/* CTA arrow */}
        {item.href && (
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-150 flex-shrink-0" />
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
            className="block outline-none rounded-[10px] focus-visible:ring-2 focus-visible:ring-ring"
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
