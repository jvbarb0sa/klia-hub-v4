import { useMemo, useRef } from 'react';
import { format, parseISO, startOfMonth, eachMonthOfInterval, isBefore, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { ChartExportButton } from './ChartExportButton';
import { EmptyState } from '@/components/EmptyState';
import { TrendingUp } from 'lucide-react';
import type { Cost, Project } from '@/types';

interface FinancialChartProps {
  costs: Cost[];
  totalBudget: number;
  projects: Project[];
}

export function FinancialChart({ costs, totalBudget, projects }: FinancialChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);

  const { chartData, totalSpent, budgetPct, todayLabel } = useMemo(() => {
    if (costs.length === 0) return { chartData: [], totalSpent: 0, budgetPct: 0, todayLabel: '' };

    const sorted = [...costs].sort((a, b) => a.date.localeCompare(b.date));
    const allDates = [
      ...projects.map((p: any) => p.startDate),
      ...projects.map((p: any) => p.deadline),
      ...sorted.map((c: any) => c.date),
    ].filter(Boolean).sort();

    if (allDates.length === 0) return { chartData: [], totalSpent: 0, budgetPct: 0, todayLabel: '' };

    const startDate = startOfMonth(parseISO(allDates[0]));
    const endDate = parseISO(allDates[allDates.length - 1]);
    const months = eachMonthOfInterval({ start: startDate, end: endDate });
    const monthCount = months.length;

    const now = new Date();
    const currentLabel = format(startOfMonth(now), 'MMM yy', { locale: ptBR });

    let cumulative = 0;
    const data = months.map((month, idx) => {
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
      const monthCosts = sorted.filter((c: any) => {
        const costDate = parseISO(c.date);
        return !isAfter(costDate, monthEnd) && !isBefore(costDate, month);
      });
      cumulative += monthCosts.reduce((s: number, c: any) => s + c.amount, 0);

      const planejado = monthCount > 1
        ? (totalBudget / (monthCount - 1)) * idx
        : totalBudget;

      return {
        month: format(month, 'MMM yy', { locale: ptBR }),
        realizado: cumulative,
        planejado: Math.round(Math.min(planejado, totalBudget)),
        orcamento: totalBudget,
      };
    });

    const spent = cumulative;
    const pct = totalBudget > 0 ? Math.round((spent / totalBudget) * 100) : 0;

    return { chartData: data, totalSpent: spent, budgetPct: pct, todayLabel: currentLabel };
  }, [costs, totalBudget, projects]);

  // Antes retornava null aqui — o que deixaria o painel que o envolve como uma
  // casca vazia só com título (o "painel fantasma"). Um empty state é informação.
  if (chartData.length < 2) {
    return (
      <div className="panel overflow-hidden mb-7">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4 md:py-3.5">
          <TrendingUp className="h-4 w-4 shrink-0 text-foreground/40 md:h-3.5 md:w-3.5" />
          <h2 className="text-[15px] font-semibold text-foreground md:text-[14px]">Evolução Financeira</h2>
        </div>
        <EmptyState
          icon={TrendingUp}
          title="Ainda sem histórico financeiro"
          description="A curva aparece a partir de dois meses de custos lançados."
        />
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const realizado = payload.find((p: any) => p.dataKey === 'realizado')?.value ?? 0;
    const planejado = payload.find((p: any) => p.dataKey === 'planejado')?.value ?? 0;
    const pct = totalBudget > 0 ? Math.round((realizado / totalBudget) * 100) : 0;
    return (
      <div className="panel px-4 py-3 min-w-[180px]">
        <p className="text-[11px] font-semibold text-foreground mb-2 capitalize">{label}</p>
        <div className="space-y-1.5">
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-navy" />
            Realizado: <span className="font-semibold text-foreground">{formatCurrency(realizado)}</span>
          </p>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-status-warning" />
            Planejado: <span className="font-semibold text-foreground">{formatCurrency(planejado)}</span>
          </p>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="inline-block w-2 h-[1.5px] bg-muted-foreground/40" />
            Orçamento: <span className="font-semibold text-foreground">{formatCurrency(totalBudget)}</span>
          </p>
        </div>
        <div className="mt-2 pt-2 border-t border-border">
          <p className="text-[10px] font-semibold text-muted-foreground">
            {pct}% do orçamento consumido
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="panel overflow-hidden mb-7" ref={chartRef}>
      <div className="px-5 py-4 md:py-3.5 border-b border-border flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TrendingUp className="h-4 w-4 md:h-3.5 md:w-3.5 text-foreground/40 shrink-0" />
          <h2 className="text-[15px] md:text-[14px] font-semibold text-foreground truncate">Evolução Financeira</h2>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {/* Summary KPIs (desktop) */}
          <div className="hidden sm:flex items-center gap-3 mr-2">
            <span className="text-[11px] text-muted-foreground">
              Realizado: <span className="font-semibold text-foreground">{formatCurrency(totalSpent)}</span>
            </span>
            <span className={`text-[11px] font-semibold ${budgetPct > 90 ? 'text-destructive' : budgetPct > 70 ? 'text-status-warning' : 'text-status-success'}`}>
              {budgetPct}%
            </span>
          </div>
          {/* Legend (desktop) */}
          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-navy" />
              <span className="text-[10px] font-semibold text-navy">Realizado</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-status-warning" />
              <span className="text-[10px] font-semibold text-status-warning">Planejado</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-[1.5px] bg-muted-foreground/30" />
              <span className="text-[10px] text-muted-foreground/70 font-medium">Orçamento</span>
            </div>
          </div>
          <ChartExportButton chartRef={chartRef} filename="evolucao-financeira" title="Evolução Financeira" />
        </div>
      </div>
      {/* Mobile KPI strip — gráfico nunca aparece sem número */}
      <div className="sm:hidden px-5 py-3.5 border-b border-border grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10.5px] uppercase tracking-wider text-muted-foreground font-semibold">Realizado</span>
          <span className="text-[15px] font-semibold text-foreground tabular-nums leading-tight">{formatCurrency(totalSpent)}</span>
        </div>
        <div className="flex flex-col gap-1 items-end text-right">
          <span className="text-[10.5px] uppercase tracking-wider text-muted-foreground font-semibold">% Orçamento</span>
          <span className={`text-[15px] font-semibold tabular-nums leading-tight ${budgetPct > 90 ? 'text-destructive' : budgetPct > 70 ? 'text-status-warning' : 'text-status-success'}`}>
            {budgetPct}%
          </span>
        </div>
      </div>
      <div className="px-2 pt-4 pb-2">
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="fillRealizado" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--navy))" stopOpacity={0.25} />
                <stop offset="100%" stopColor="hsl(var(--navy))" stopOpacity={0.06} />
              </linearGradient>
              <linearGradient id="fillPlanejado" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))', opacity: 0.7 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))', opacity: 0.7 }}
              tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
              width={50}
            />
            <Tooltip content={<CustomTooltip />} />
            {/* Today marker */}
            {todayLabel && (
              <ReferenceLine
                x={todayLabel}
                stroke="hsl(var(--foreground))"
                strokeDasharray="4 4"
                strokeOpacity={0.2}
                strokeWidth={2}
                label={{ value: 'Hoje', position: 'top', fontSize: 9, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              />
            )}
            {/* Mobile-only inline legend */}
            {/* Budget ceiling */}
            <ReferenceLine
              y={totalBudget}
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="6 4"
              strokeOpacity={0.3}
              strokeWidth={2}
            />
            {/* Planned curve */}
            <Area
              type="natural"
              dataKey="planejado"
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="4 3"
              strokeOpacity={0.6}
              fill="url(#fillPlanejado)"
              dot={false}
              activeDot={false}
            />
            {/* Actual curve */}
            <Area
              type="natural"
              dataKey="realizado"
              stroke="hsl(var(--navy))"
              strokeWidth={2}
              fill="url(#fillRealizado)"
              dot={{ r: 2, fill: 'hsl(var(--navy))', strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: 'hsl(var(--navy))', strokeWidth: 2, fill: 'hsl(var(--card))' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
