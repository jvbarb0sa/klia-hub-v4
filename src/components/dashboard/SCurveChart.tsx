import { useMemo, useRef } from 'react';
import { format, parseISO, eachMonthOfInterval, startOfMonth, differenceInCalendarMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Line, ComposedChart,
} from 'recharts';
import type { Project, Stage, Cost } from '@/types';
import { ChartExportButton } from './ChartExportButton';
import { TrendingUp } from 'lucide-react';

interface SCurveChartProps {
  project: Project;
  stages: Stage[];
  costs: Cost[];
}

export function SCurveChart({ project, stages, costs }: SCurveChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartData = useMemo(() => {
    const start = startOfMonth(parseISO(project.startDate));
    const end = startOfMonth(parseISO(project.deadline));
    if (start >= end) return [];

    const months = eachMonthOfInterval({ start, end });
    const totalMonths = months.length;
    const budget = project.budget;

    // Planned S-curve: sigmoid distribution of budget over months
    const planned: number[] = months.map((_, i) => {
      const t = i / (totalMonths - 1); // 0..1
      // Logistic S-curve
      const s = 1 / (1 + Math.exp(-10 * (t - 0.5)));
      return budget * s;
    });

    // Actual: cumulative costs by month
    const sorted = [...costs].sort((a, b) => a.date.localeCompare(b.date));
    let cumulative = 0;
    const actualByMonth: Record<string, number> = {};
    
    for (const c of sorted) {
      const key = format(startOfMonth(parseISO(c.date)), 'yyyy-MM');
      actualByMonth[key] = (actualByMonth[key] || 0) + c.amount;
    }

    // Physical progress: average stage progress distributed over time
    const totalProgress = stages.length > 0
      ? Math.round(stages.reduce((s, st) => s + st.progress, 0) / stages.length)
      : 0;

    cumulative = 0;
    return months.map((month, i) => {
      const key = format(month, 'yyyy-MM');
      cumulative += actualByMonth[key] || 0;

      // Physical planned: linear distribution
      const physicalPlanned = Math.round((i / (totalMonths - 1)) * 100);
      // Physical actual: proportional up to current month
      const now = new Date();
      const currentMonthIdx = differenceInCalendarMonths(now, start);
      const physicalActual = i <= currentMonthIdx ? Math.round((totalProgress * i) / Math.max(currentMonthIdx, 1)) : null;

      return {
        month: format(month, 'MMM yy', { locale: ptBR }),
        planejado: Math.round(planned[i]),
        realizado: cumulative,
        fisicoPlanejado: physicalPlanned,
        fisicoReal: physicalActual,
      };
    });
  }, [project, stages, costs]);

  if (chartData.length < 2) return null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg px-4 py-3">
        <p className="text-[11px] font-semibold text-foreground mb-1.5 capitalize">{label}</p>
        {payload.map((entry: any) => (
          <p key={entry.dataKey} className="text-[11px] text-muted-foreground">
            <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: entry.color }} />
            {entry.dataKey === 'planejado' ? 'Planejado' :
             entry.dataKey === 'realizado' ? 'Realizado' :
             entry.dataKey === 'fisicoPlanejado' ? 'Físico Plan.' : 'Físico Real'}:
            {' '}
            {entry.dataKey.startsWith('fisico') ? `${entry.value}%` : formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div ref={chartRef} className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="h-3.5 w-3.5 text-foreground/40" />
          <h2 className="text-[14px] font-semibold text-foreground">Curva S, Avanço Físico-Financeiro</h2>
        </div>
        <div className="flex items-center gap-4">
          <ChartExportButton chartRef={chartRef} filename="curva-s" title="Curva S, Avanço Físico-Financeiro" />
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[hsl(var(--primary))]" />
            <span className="text-[10px] text-muted-foreground font-medium">Realizado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-[1.5px] bg-muted-foreground/30" />
            <span className="text-[10px] text-muted-foreground font-medium">Planejado</span>
          </div>
        </div>
      </div>
      <div className="px-2 pt-4 pb-2">
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="fillSCurveRealizado" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              dy={8}
            />
            <YAxis
              yAxisId="financial"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
              width={50}
            />
            <YAxis
              yAxisId="physical"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => `${v}%`}
              domain={[0, 100]}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} />
            {/* Planned financial - dashed */}
            <Line
              yAxisId="financial"
              type="monotone"
              dataKey="planejado"
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="6 4"
              strokeOpacity={0.4}
              strokeWidth={2}
              dot={false}
            />
            {/* Actual financial - solid area */}
            <Area
              yAxisId="financial"
              type="monotone"
              dataKey="realizado"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#fillSCurveRealizado)"
              dot={false}
              activeDot={{ r: 4, stroke: 'hsl(var(--primary))', strokeWidth: 2, fill: 'hsl(var(--card))' }}
            />
            {/* Physical planned */}
            <Line
              yAxisId="physical"
              type="monotone"
              dataKey="fisicoPlanejado"
              stroke="hsl(var(--navy))"
              strokeDasharray="4 3"
              strokeOpacity={0.3}
              strokeWidth={2}
              dot={false}
            />
            {/* Physical actual */}
            <Line
              yAxisId="physical"
              type="monotone"
              dataKey="fisicoReal"
              stroke="hsl(var(--navy))"
              strokeWidth={2}
              dot={false}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
