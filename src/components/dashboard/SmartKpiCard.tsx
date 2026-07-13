import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useCountUp } from '@/hooks/useCountUp';

interface SmartKpiCardProps {
  label: string;
  value: string;
  rawValue?: number;
  prefix?: string;
  suffix?: string;
  interpretation: string;
  interpretationTone?: 'neutral' | 'warning' | 'positive';
  href?: string;
  alert?: boolean;
  icon?: React.ReactNode;
  /** @deprecated removido — não usar dados fabricados */
  sparkData?: number[];
  /** @deprecated removido — não usar dados fabricados */
  delta?: { value: string; direction: 'up' | 'down' | 'flat' };
}

export function SmartKpiCard({
  label,
  value,
  rawValue,
  prefix = '',
  suffix = '',
  interpretation,
  interpretationTone = 'neutral',
  href,
  alert,
  icon,
}: SmartKpiCardProps) {
  const animated = useCountUp(rawValue ?? 0, 900);
  const isCurrency = prefix === 'R$ ';
  const displayValue = rawValue !== undefined
    ? `${prefix}${isCurrency ? animated.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : animated.toLocaleString('pt-BR')}${suffix}`
    : value;
  const toneStyles = {
    neutral: {
      text: 'text-muted-foreground',
      dot: 'bg-muted-foreground/40',
    },
    warning: {
      text: 'text-status-warning',
      dot: 'bg-status-warning',
    },
    positive: {
      text: 'text-status-success',
      dot: 'bg-status-success',
    },
  }[interpretationTone];

  const content = (
    <div
      className={cn(
        'relative rounded-[6px] border border-border bg-card px-4 py-3.5 min-w-0',
        'transition-colors duration-150',
        href && 'hover:border-foreground/20',
        alert && 'border-l-[3px] border-l-status-warning',
      )}
    >
      <div className="flex items-center gap-2 mb-2">
        {icon && (
          <span className="text-muted-foreground/50 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
        )}
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </p>
      </div>

      <p className="text-[22px] font-semibold text-foreground tracking-tight font-mono-data leading-none truncate" title={value}>
        {displayValue}
      </p>

      <div className="flex items-center gap-1.5 mt-2.5">
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', toneStyles.dot)} />
        <p className={cn('text-[11px] font-medium leading-snug', toneStyles.text)}>
          {interpretation}
        </p>
      </div>
    </div>
  );

  return href ? <Link to={href}>{content}</Link> : content;
}
