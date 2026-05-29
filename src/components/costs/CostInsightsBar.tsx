import { cn, formatCurrency } from '@/lib/utils';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { CostInsights } from '@/hooks/useCostInsights';

interface CostInsightsBarProps {
  insights: CostInsights;
  executive: boolean;
  onToggleExecutive: () => void;
  onFocusStalePending?: () => void;
  onFocusOverBudget?: () => void;
  onFocusTopVendor?: (vendor: string) => void;
}

/**
 * Faixa agregada de custos — mesma linguagem editorial da agenda.
 * Tipografia, mono-data, contraste. Sem cores decorativas.
 */
export function CostInsightsBar({
  insights,
  executive,
  onToggleExecutive,
  onFocusStalePending,
  onFocusOverBudget,
  onFocusTopVendor,
}: CostInsightsBarProps) {
  const delta = insights.monthDeltaPct;
  const deltaPositive = delta !== null && delta > 0;
  const deltaNegative = delta !== null && delta < 0;

  return (
    <div className="border border-border rounded-[6px] bg-card/40">
      <div className="px-4 h-9 flex items-center gap-6 overflow-x-auto whitespace-nowrap">
        <Stat label="Mês" value={formatCurrency(insights.monthAmount)} mono />

        {delta !== null && (
          <div className="inline-flex items-baseline gap-1">
            {deltaPositive && <ArrowUpRight className="h-3 w-3 text-[hsl(var(--status-error))] self-center" />}
            {deltaNegative && <ArrowDownRight className="h-3 w-3 text-[hsl(var(--status-success))] self-center" />}
            <span className={cn(
              'font-mono-data tabular-nums text-[12.5px] font-semibold',
              deltaPositive && 'text-[hsl(var(--status-error))]',
              deltaNegative && 'text-[hsl(var(--status-success))]',
              !deltaPositive && !deltaNegative && 'text-foreground',
            )}>
              {delta > 0 ? '+' : ''}{delta.toFixed(0)}%
            </span>
            <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
              vs mês anterior
            </span>
          </div>
        )}

        {insights.pendingCount > 0 && (
          <>
            <Sep />
            <Stat label="Pendentes" value={formatCurrency(insights.pendingAmount)} mono />
          </>
        )}

        {insights.stalePendingCount > 0 && (
          <>
            <Sep />
            <button
              type="button"
              onClick={onFocusStalePending}
              className="group inline-flex items-baseline gap-1.5 outline-none"
              aria-label={`Filtrar pendentes há mais de ${insights.staleThresholdDays} dias`}
            >
              <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                Pendentes +{insights.staleThresholdDays}d
              </span>
              <span className="font-mono-data tabular-nums text-[12.5px] font-semibold text-[hsl(var(--status-error))]">
                {insights.stalePendingCount}
              </span>
            </button>
          </>
        )}

        {insights.overBudgetProjects > 0 && (
          <>
            <Sep />
            <button
              type="button"
              onClick={onFocusOverBudget}
              className="group inline-flex items-baseline gap-1.5 outline-none"
              aria-label="Projetos acima de 80% do orçamento"
            >
              <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                Acima de 80%
              </span>
              <span className="font-mono-data tabular-nums text-[12.5px] font-semibold text-foreground">
                {insights.overBudgetProjects}
              </span>
            </button>
          </>
        )}

        {insights.topVendor && (
          <>
            <Sep />
            <button
              type="button"
              onClick={() => onFocusTopVendor?.(insights.topVendor!.name)}
              className="group inline-flex items-baseline gap-1.5 outline-none max-w-[280px]"
              aria-label={`Filtrar por ${insights.topVendor.name}`}
              title={insights.topVendor.name}
            >
              <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                Maior fornecedor
              </span>
              <span className="text-[12.5px] font-semibold text-foreground truncate max-w-[140px]">
                {insights.topVendor.name}
              </span>
              <span className="font-mono-data tabular-nums text-[12.5px] text-muted-foreground">
                {formatCurrency(insights.topVendor.amount)}
              </span>
            </button>
          </>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleExecutive}
            aria-pressed={executive}
            className={cn(
              'h-7 px-2.5 rounded-[6px] text-[11.5px] font-semibold tracking-tight border transition-colors',
              executive
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/40',
            )}
          >
            Modo executivo
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="inline-flex items-baseline gap-1.5">
      <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
        {label}
      </span>
      <span className={cn('text-[12.5px] font-semibold text-foreground', mono && 'font-mono-data tabular-nums')}>
        {value}
      </span>
    </div>
  );
}

function Sep() {
  return <span className="text-muted-foreground/30 select-none">·</span>;
}