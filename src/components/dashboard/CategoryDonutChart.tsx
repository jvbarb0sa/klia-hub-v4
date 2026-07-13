import { useMemo, useRef } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import type { Cost } from '@/types';
import { ChartExportButton } from './ChartExportButton';
import { PieChart as PieChartIcon } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  subcontract: 'Subempreitada',
  other: 'Outros',
};

const CATEGORY_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

interface CategoryDonutChartProps {
  costs: Cost[];
}

export function CategoryDonutChart({ costs }: CategoryDonutChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);

  const data = useMemo(() => {
    const grouped: Record<string, number> = {};
    for (const c of costs) {
      const cat = c.category || 'other';
      grouped[cat] = (grouped[cat] || 0) + c.amount;
    }
    const total = Object.values(grouped).reduce((s, v) => s + v, 0);
    return Object.entries(grouped)
      .sort(([, a], [, b]) => b - a)
      .map(([key, value]) => ({
        name: CATEGORY_LABELS[key] || key,
        value,
        percent: total > 0 ? Math.round((value / total) * 100) : 0,
      }));
  }, [costs]);

  if (data.length === 0) return null;

  const total = data.reduce((s, d) => s + d.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg px-4 py-3">
        <p className="text-[11px] font-semibold text-foreground mb-1">{d.name}</p>
        <p className="text-[11px] text-muted-foreground">{formatCurrency(d.value)}</p>
        <p className="text-[11px] text-muted-foreground">{d.percent}% do total</p>
      </div>
    );
  };

  return (
    <div ref={chartRef} className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <PieChartIcon className="h-3.5 w-3.5 text-foreground/40" />
          <h3 className="text-[13px] font-semibold text-foreground">Distribuição por Categoria</h3>
        </div>
        <ChartExportButton chartRef={chartRef} filename="distribuicao-categoria" title="Distribuição por Categoria" />
      </div>
      <div className="flex items-center gap-4 p-5">
        <div className="w-[160px] h-[160px] flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={72}
                paddingAngle={2}
                dataKey="value"
                strokeWidth={2}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-2">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
              <span className="text-[11px] text-muted-foreground flex-1 truncate">{d.name}</span>
              <span className="text-[11px] font-semibold text-foreground tabular-nums">{d.percent}%</span>
            </div>
          ))}
          <div className="pt-2 border-t border-border">
            <p className="text-[10px] text-muted-foreground">Total: <span className="font-semibold text-foreground">{formatCurrency(total)}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
