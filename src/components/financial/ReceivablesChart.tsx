import { useMemo } from 'react';
import { format, parseISO, eachMonthOfInterval, startOfMonth, endOfMonth, isBefore, isAfter, isEqual } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { Installment, Payment } from '@/hooks/useProjectFinancial';

interface Props {
  installments: Installment[];
  payments: Payment[];
}

export function ReceivablesChart({ installments, payments }: Props) {
  const chartData = useMemo(() => {
    if (installments.length === 0 && payments.length === 0) return [];

    const allDates = [
      ...installments.map(i => parseISO(i.due_date)),
      ...payments.map(p => parseISO(p.date)),
    ];
    if (allDates.length === 0) return [];

    const minDate = allDates.reduce((a, b) => (isBefore(a, b) ? a : b));
    const maxDate = allDates.reduce((a, b) => (isAfter(a, b) ? a : b));
    const months = eachMonthOfInterval({ start: startOfMonth(minDate), end: endOfMonth(maxDate) });

    let cumulativePlanned = 0;
    let cumulativeReceived = 0;

    return months.map(month => {
      const monthEnd = endOfMonth(month);
      const monthStart = startOfMonth(month);

      // Sum installments due in or before this month
      const plannedThisMonth = installments
        .filter(i => {
          const d = parseISO(i.due_date);
          return (isBefore(d, monthEnd) || isEqual(d, monthEnd)) &&
                 (isAfter(d, startOfMonth(monthStart)) || isEqual(d, monthStart)) &&
                 // only count if not already counted (first occurrence in its month)
                 startOfMonth(d).getTime() === monthStart.getTime();
        })
        .reduce((s, i) => s + Number(i.amount), 0);

      const receivedThisMonth = payments
        .filter(p => {
          const d = parseISO(p.date);
          return startOfMonth(d).getTime() === monthStart.getTime();
        })
        .reduce((s, p) => s + Number(p.amount), 0);

      cumulativePlanned += plannedThisMonth;
      cumulativeReceived += receivedThisMonth;

      return {
        month: format(month, "MMM/yy", { locale: ptBR }),
        planejado: cumulativePlanned,
        recebido: cumulativeReceived,
        plannedMonth: plannedThisMonth,
        receivedMonth: receivedThisMonth,
      };
    });
  }, [installments, payments]);

  if (chartData.length === 0) {
    return (
      <div className="panel px-5 py-8 text-center">
        <TrendingUp className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-[13px] text-muted-foreground/60">Sem dados para gráfico de evolução</p>
        <p className="text-[11px] text-muted-foreground/40 mt-1">Adicione parcelas e registre pagamentos</p>
      </div>
    );
  }

  const totalPlanned = installments.reduce((s, i) => s + Number(i.amount), 0);
  const totalReceived = payments.reduce((s, p) => s + Number(p.amount), 0);
  const gap = totalPlanned - totalReceived;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg p-3 min-w-[180px]">
        <p className="text-[11px] font-semibold text-foreground mb-2 uppercase tracking-wider">{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 mb-1">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-[11px] text-muted-foreground">{entry.name}</span>
            </div>
            <span className="text-[11px] font-semibold font-mono tabular-nums text-foreground">
              {formatCurrency(entry.value)}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="panel">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">Evolução Financeira</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Recebimentos acumulados vs cronograma de parcelas</p>
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            <span className="text-muted-foreground">Planejado:</span>
            <span className="font-semibold font-mono tabular-nums">{formatCurrency(totalPlanned)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-muted-foreground">Recebido:</span>
            <span className="font-semibold font-mono tabular-nums">{formatCurrency(totalReceived)}</span>
          </div>
          {gap > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Gap:</span>
              <span className="font-semibold font-mono tabular-nums text-amber-600 dark:text-amber-400">{formatCurrency(gap)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="px-5 py-5">
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="gradPlanned" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0.15} />
                <stop offset="95%" stopColor="hsl(217, 91%, 60%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradReceived" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v)}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
              width={90}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="planejado"
              name="Planejado"
              stroke="hsl(217, 91%, 60%)"
              strokeWidth={2}
              fill="url(#gradPlanned)"
              dot={{ r: 3, fill: 'hsl(217, 91%, 60%)', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Area
              type="monotone"
              dataKey="recebido"
              name="Recebido"
              stroke="hsl(160, 84%, 39%)"
              strokeWidth={2.5}
              fill="url(#gradReceived)"
              dot={{ r: 3, fill: 'hsl(160, 84%, 39%)', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
