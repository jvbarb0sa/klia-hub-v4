import { cn } from '@/lib/utils';
import type { AgendaInsights } from '@/hooks/useAgendaInsights';

interface InsightsBarProps {
  insights: AgendaInsights;
  periodLabel: string;
  executive: boolean;
  onToggleExecutive: () => void;
  onFocusOverdue?: () => void;
  onFocusPending?: () => void;
}

/**
 * Faixa de leitura agregada (Fase 4).
 * Sem cores decorativas; só tipografia, mono-data e contraste.
 */
export function InsightsBar({
  insights,
  periodLabel,
  executive,
  onToggleExecutive,
  onFocusOverdue,
  onFocusPending,
}: InsightsBarProps) {
  return (
    <div className="border-b border-border bg-card/40">
      <div className="px-5 md:px-8 h-9 flex items-center gap-6 overflow-x-auto whitespace-nowrap">
        <Stat label="Período" value={periodLabel} valueClassName="capitalize" />
        <Sep />
        <Stat label="Atividades" value={String(insights.total)} mono />

        {insights.overdue > 0 && (
          <>
            <Sep />
            <button
              type="button"
              onClick={onFocusOverdue}
              className="group inline-flex items-baseline gap-1.5 outline-none"
              aria-label="Filtrar prazos críticos"
            >
              <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                Atrasadas
              </span>
              <span className="font-mono-data tabular-nums text-[12.5px] font-semibold text-[hsl(var(--status-error))]">
                {insights.overdue}
              </span>
            </button>
          </>
        )}

        {insights.pendingDecisions > 0 && (
          <>
            <Sep />
            <button
              type="button"
              onClick={onFocusPending}
              className="group inline-flex items-baseline gap-1.5 outline-none"
              aria-label="Filtrar decisões pendentes"
            >
              <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                Decisões pendentes
              </span>
              <span className="font-mono-data tabular-nums text-[12.5px] font-semibold text-foreground">
                {insights.pendingDecisions}
              </span>
            </button>
          </>
        )}

        {insights.peakLabel && insights.peakCount > 1 && (
          <>
            <Sep />
            <Stat label="Pico" value={`${insights.peakLabel} · ${insights.peakCount}`} mono />
          </>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleExecutive}
            aria-pressed={executive}
            className={cn(
              'h-7 px-2.5 rounded-[6px] text-[11.5px] font-semibold tracking-tight',
              'border transition-colors',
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

function Stat({
  label,
  value,
  mono,
  valueClassName,
}: {
  label: string;
  value: string;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="inline-flex items-baseline gap-1.5">
      <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground">
        {label}
      </span>
      <span
        className={cn(
          'text-[12.5px] font-semibold text-foreground',
          mono && 'font-mono-data tabular-nums',
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

function Sep() {
  return <span className="text-muted-foreground/30 select-none">·</span>;
}