import { useMemo } from 'react';
import { formatCurrency } from '@/lib/utils';
import {
  ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
} from 'recharts';
import type { Cost } from '@/types';
import { subMonths, format, parseISO, startOfMonth } from 'date-fns';
import { AlertTriangle } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  subcontract: 'Subempreitada',
  other: 'Outros',
};

const statusDot: Record<string, string> = {
  pending: 'bg-[hsl(var(--status-warning))]',
  approved: 'bg-[hsl(var(--status-info))]',
  paid: 'bg-[hsl(var(--status-success))]',
};

/* ── KPI chip (denso, sem animação) ── */
function KpiChip({ label, value, dot, delta }: {
  label: string;
  value: number;
  dot?: string;
  delta?: number | null;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {delta != null && delta !== 0 && (
          <span className={`text-[10px] font-mono-data tabular-nums ${
            delta > 0 ? 'text-[hsl(var(--status-risk))]' : 'text-[hsl(var(--status-success))]'
          }`}>
            {delta > 0 ? '+' : ''}{delta}%
          </span>
        )}
      </div>
      <p className="font-mono-data text-lg font-semibold text-foreground tabular-nums">
        {formatCurrency(value)}
      </p>
    </div>
  );
}

/* ── Top Vendors (clickable drill-down) ── */
function TopVendors({ costs, onVendorClick }: { costs: Cost[]; onVendorClick?: (vendor: string) => void }) {
  const vendors = useMemo(() => {
    const grouped: Record<string, number> = {};
    for (const c of costs) {
      const key = c.vendor?.trim() || 'Sem fornecedor';
      grouped[key] = (grouped[key] || 0) + c.amount;
    }
    const sorted = Object.entries(grouped).sort(([, a], [, b]) => b - a).slice(0, 5);
    const max = sorted[0]?.[1] || 1;
    return sorted.map(([name, amount]) => ({ name, amount, pct: (amount / max) * 100 }));
  }, [costs]);

  if (vendors.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">Top Fornecedores</p>
      {vendors.map((v) => (
        <button
          key={v.name}
          className="flex items-center gap-2 w-full text-left group hover:bg-accent/30 rounded-md px-1 py-0.5 -mx-1 transition-colors"
          onClick={() => onVendorClick?.(v.name === 'Sem fornecedor' ? '' : v.name)}
        >
          <span className="text-[10px] text-muted-foreground group-hover:text-foreground truncate w-[90px] shrink-0 transition-colors">{v.name}</span>
          <div className="flex-1 h-[5px] rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full bg-primary/50 transition-all"
              style={{ width: `${v.pct}%` }}
            />
          </div>
          <span className="text-[10px] font-semibold text-foreground tabular-nums shrink-0 w-[70px] text-right">
            {formatCurrency(v.amount)}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ── Anomaly alerts ── */
function AnomalyAlerts({ costs }: { costs: Cost[] }) {
  const anomalies = useMemo(() => {
    // compute avg per category
    const categoryAmounts: Record<string, number[]> = {};
    for (const c of costs) {
      if (!categoryAmounts[c.category]) categoryAmounts[c.category] = [];
      categoryAmounts[c.category].push(c.amount);
    }
    const categoryAvg: Record<string, number> = {};
    for (const [cat, amounts] of Object.entries(categoryAmounts)) {
      categoryAvg[cat] = amounts.reduce((s, a) => s + a, 0) / amounts.length;
    }
    // find outliers (>2x avg and at least 3 items in category)
    return costs
      .filter(c => {
        const avg = categoryAvg[c.category];
        return avg > 0 && (categoryAmounts[c.category]?.length ?? 0) >= 3 && c.amount > avg * 2;
      })
      .slice(0, 3)
      .map(c => ({
        id: c.id,
        description: c.description,
        amount: c.amount,
        avg: categoryAvg[c.category],
        category: CATEGORY_LABELS[c.category] || c.category,
        ratio: Math.round(c.amount / categoryAvg[c.category]),
      }));
  }, [costs]);

  if (anomalies.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-2">
        <AlertTriangle className="h-3 w-3 text-[hsl(var(--status-warning))]" />
        Alertas de Anomalia
      </p>
      {anomalies.map((a) => (
        <div key={a.id} className="flex items-start gap-2 text-[10px] bg-[hsl(var(--status-warning)/0.06)] rounded-md px-2.5 py-1.5 border border-[hsl(var(--status-warning)/0.12)]">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground truncate">{a.description}</p>
            <p className="text-muted-foreground">{a.category} · {a.ratio}x acima da média</p>
          </div>
          <span className="font-mono-data font-semibold text-foreground shrink-0">{formatCurrency(a.amount)}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Monthly Trend Chart ── */
function MonthlyTrendChart({ costs }: { costs: Cost[] }) {
  const chartData = useMemo(() => {
    const now = new Date();
    const data: { month: string; gasto: number; acumulado: number }[] = [];
    let accumulated = 0;
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const key = format(monthStart, 'yyyy-MM');
      const label = format(monthStart, 'MMM').replace('.', '');
      const total = costs
        .filter(c => format(parseISO(c.date), 'yyyy-MM') === key)
        .reduce((s, c) => s + c.amount, 0);
      accumulated += total;
      data.push({ month: label, gasto: total, acumulado: accumulated });
    }
    return data;
  }, [costs]);

  if (chartData.every(d => d.gasto === 0)) return null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg px-3 py-2">
        <p className="text-[11px] font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} className="text-[10px] text-muted-foreground">
            {p.dataKey === 'gasto' ? 'Mensal' : 'Acumulado'}: {formatCurrency(p.value)}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-3">Tendência mensal</p>
      <ResponsiveContainer width="100%" height={150}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.4} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
            axisLine={false} tickLine={false} width={45}
            tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
          />
          <RechartsTooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="gasto" stroke="hsl(var(--primary))" strokeWidth={1.5} fill="hsl(var(--primary) / 0.08)" dot={{ r: 2, fill: 'hsl(var(--primary))', strokeWidth: 0 }} />
          <Area type="monotone" dataKey="acumulado" stroke="hsl(var(--foreground))" strokeWidth={1} strokeDasharray="3 3" fill="none" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex items-center gap-4 mt-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-[2px] rounded bg-primary" />
          <span className="text-[10px] text-muted-foreground">Mensal</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-[1px]" style={{ borderTop: '1px dashed hsl(var(--foreground))' }} />
          <span className="text-[10px] text-muted-foreground">Acumulado</span>
        </div>
      </div>
    </div>
  );
}

/* ── Main Hero ── */
interface CostHeroPanelProps {
  costs: Cost[];
  projectCount: number;
  onVendorDrillDown?: (vendor: string) => void;
}

export function CostHeroPanel({ costs, projectCount, onVendorDrillDown }: CostHeroPanelProps) {
  const globalPending = costs.filter(c => c.status === 'pending').reduce((s, c) => s + c.amount, 0);
  const globalApproved = costs.filter(c => c.status === 'approved').reduce((s, c) => s + c.amount, 0);
  const globalPaid = costs.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0);
  const globalTotal = globalPending + globalApproved + globalPaid;
  const paidPct = globalTotal > 0 ? (globalPaid / globalTotal) * 100 : 0;
  const approvedPct = globalTotal > 0 ? (globalApproved / globalTotal) * 100 : 0;
  const pendingPct = globalTotal > 0 ? (globalPending / globalTotal) * 100 : 0;

  // Delta mês atual vs anterior
  const monthDelta = useMemo(() => {
    const now = new Date();
    const months: number[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const key = format(monthStart, 'yyyy-MM');
      const total = costs
        .filter(c => format(parseISO(c.date), 'yyyy-MM') === key)
        .reduce((s, c) => s + c.amount, 0);
      months.push(total);
    }
    const current = months[months.length - 1];
    const prev = months[months.length - 2];
    return prev > 0 ? Math.round(((current - prev) / prev) * 100) : null;
  }, [costs]);

  return (
    <div className="panel overflow-hidden">
      <div className="p-4 md:p-5">
        {/* KPIs row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-3">
          <KpiChip label="Total Geral" value={globalTotal} delta={monthDelta} />
          <KpiChip label="Pendente" value={globalPending} dot={statusDot.pending} />
          <KpiChip label="Aprovado" value={globalApproved} dot={statusDot.approved} />
          <KpiChip label="Pago" value={globalPaid} dot={statusDot.paid} />
        </div>

        {/* Stacked bar */}
        {globalTotal > 0 && (
          <div className="h-1.5 rounded-full bg-secondary overflow-hidden flex mb-2">
            <div className="bg-[hsl(var(--status-success))] transition-all" style={{ width: `${paidPct}%` }} />
            <div className="bg-[hsl(var(--status-info))] transition-all" style={{ width: `${approvedPct}%` }} />
            <div className="bg-[hsl(var(--status-warning))] transition-all" style={{ width: `${pendingPct}%` }} />
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          <span className="font-mono-data text-foreground tabular-nums">{costs.length}</span> {costs.length === 1 ? 'custo' : 'custos'} em <span className="font-mono-data text-foreground tabular-nums">{projectCount}</span> {projectCount === 1 ? 'projeto' : 'projetos'}
        </p>

        {/* Row 2: Trend (2 cols) + Vendors + Anomalies stacked */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6 pt-4 mt-4 border-t border-border">
          <div className="lg:col-span-2 min-w-0">
            <MonthlyTrendChart costs={costs} />
          </div>
          <div className="space-y-5 min-w-0">
            <TopVendors costs={costs} onVendorClick={onVendorDrillDown} />
            <AnomalyAlerts costs={costs} />
          </div>
        </div>
      </div>
    </div>
  );
}
