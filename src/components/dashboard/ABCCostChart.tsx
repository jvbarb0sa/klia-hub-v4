import { useMemo, useRef } from 'react';
import { formatCurrency } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Line, ComposedChart, Cell, ReferenceLine,
} from 'recharts';
import type { Cost } from '@/types';
import { ChartExportButton } from './ChartExportButton';
import { BarChart3 } from 'lucide-react';

interface ABCCostChartProps {
  costs: Cost[];
}

const CATEGORY_LABELS: Record<string, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  subcontract: 'Subempreitada',
  other: 'Outros',
};

export function ABCCostChart({ costs }: ABCCostChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartData = useMemo(() => {
    if (costs.length === 0) return [];

    // Group by vendor or category
    const grouped: Record<string, number> = {};
    for (const c of costs) {
      const key = c.vendor?.trim() || CATEGORY_LABELS[c.category] || c.category;
      grouped[key] = (grouped[key] || 0) + c.amount;
    }

    // Sort descending by amount (Pareto)
    const sorted = Object.entries(grouped)
      .sort(([, a], [, b]) => b - a)
      .map(([name, amount]) => ({ name, amount }));

    const total = sorted.reduce((s, d) => s + d.amount, 0);
    let cumulative = 0;

    return sorted.map((item) => {
      cumulative += item.amount;
      const cumulativePercent = Math.round((cumulative / total) * 100);
      const zone = cumulativePercent <= 80 ? 'A' : cumulativePercent <= 95 ? 'B' : 'C';
      return {
        ...item,
        cumulativePercent,
        zone,
      };
    });
  }, [costs]);

  if (chartData.length < 1) return null;

  const zoneColors = {
    A: 'hsl(var(--primary))',
    B: 'hsl(var(--navy))',
    C: 'hsl(var(--muted-foreground))',
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const data = payload[0]?.payload;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg px-4 py-3">
        <p className="text-[11px] font-semibold text-foreground mb-1.5">{label}</p>
        <p className="text-[11px] text-muted-foreground">
          Valor: {formatCurrency(data?.amount || 0)}
        </p>
        <p className="text-[11px] text-muted-foreground">
          Acumulado: {data?.cumulativePercent}%
        </p>
        <p className="text-[11px] font-semibold mt-1" style={{ color: zoneColors[data?.zone as keyof typeof zoneColors] }}>
          Classe {data?.zone}
        </p>
      </div>
    );
  };

  const countA = chartData.filter(d => d.zone === 'A').length;
  const countB = chartData.filter(d => d.zone === 'B').length;
  const countC = chartData.filter(d => d.zone === 'C').length;

  return (
    <div ref={chartRef} className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-3.5 w-3.5 text-foreground/40" />
          <h2 className="text-[14px] font-semibold text-foreground">Curva ABC de Custos</h2>
        </div>
        <div className="flex items-center gap-3">
          <ChartExportButton chartRef={chartRef} filename="curva-abc" title="Curva ABC de Custos" />
          {[
            { label: `A (${countA})`, color: zoneColors.A, desc: '≤80%' },
            { label: `B (${countB})`, color: zoneColors.B, desc: '80–95%' },
            { label: `C (${countC})`, color: zoneColors.C, desc: '>95%' },
          ].map((z) => (
            <div key={z.label} className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: z.color }} />
              <span className="text-[10px] text-muted-foreground font-medium">{z.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="px-2 pt-4 pb-2">
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              angle={-35}
              textAnchor="end"
              height={60}
              interval={0}
            />
            <YAxis
              yAxisId="amount"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
              width={50}
            />
            <YAxis
              yAxisId="percent"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => `${v}%`}
              domain={[0, 100]}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine yAxisId="percent" y={80} stroke="hsl(var(--primary))" strokeDasharray="4 3" strokeOpacity={0.3} />
            <ReferenceLine yAxisId="percent" y={95} stroke="hsl(var(--navy))" strokeDasharray="4 3" strokeOpacity={0.3} />
            <Bar yAxisId="amount" dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={40}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={zoneColors[entry.zone as keyof typeof zoneColors]} fillOpacity={0.8} />
              ))}
            </Bar>
            <Line
              yAxisId="percent"
              type="monotone"
              dataKey="cumulativePercent"
              stroke="hsl(var(--foreground))"
              strokeWidth={2}
              dot={{ r: 3, fill: 'hsl(var(--card))', stroke: 'hsl(var(--foreground))', strokeWidth: 1.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
