import { useMemo } from 'react';
import { formatCurrency } from '@/lib/utils';
import type { Cost } from '@/types';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ListOrdered } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  subcontract: 'Subempreitada',
  other: 'Outros',
};

interface ABCDetailTableProps {
  costs: Cost[];
}

export function ABCDetailTable({ costs }: ABCDetailTableProps) {
  const { rows, summary } = useMemo(() => {
    if (costs.length === 0) return { rows: [], summary: { a: 0, b: 0, c: 0, aPercent: 0, bPercent: 0, cPercent: 0 } };

    const grouped: Record<string, number> = {};
    for (const c of costs) {
      const key = c.vendor?.trim() || CATEGORY_LABELS[c.category] || c.category;
      grouped[key] = (grouped[key] || 0) + c.amount;
    }

    const sorted = Object.entries(grouped).sort(([, a], [, b]) => b - a);
    const total = sorted.reduce((s, [, v]) => s + v, 0);

    let cumulative = 0;
    const rows = sorted.map(([name, amount]) => {
      const percent = total > 0 ? (amount / total) * 100 : 0;
      cumulative += percent;
      const zone = cumulative <= 80 ? 'A' : cumulative <= 95 ? 'B' : 'C';
      return { name, amount, percent, cumulativePercent: cumulative, zone };
    });

    const aItems = rows.filter(r => r.zone === 'A');
    const bItems = rows.filter(r => r.zone === 'B');
    const cItems = rows.filter(r => r.zone === 'C');

    const summary = {
      a: aItems.length,
      b: bItems.length,
      c: cItems.length,
      aPercent: Math.round(aItems.reduce((s, r) => s + r.percent, 0)),
      bPercent: Math.round(bItems.reduce((s, r) => s + r.percent, 0)),
      cPercent: Math.round(cItems.reduce((s, r) => s + r.percent, 0)),
    };

    return { rows, summary };
  }, [costs]);

  if (rows.length === 0) return null;

  const zoneBadge = (zone: string) => {
    const styles = {
      A: 'bg-[hsl(var(--chart-1))]/10 text-[hsl(var(--chart-1))]',
      B: 'bg-[hsl(var(--chart-3))]/10 text-[hsl(var(--chart-3))]',
      C: 'bg-muted text-muted-foreground',
    }[zone] || '';
    return (
      <span className={`inline-flex items-center justify-center w-6 h-5 rounded text-[10px] font-semibold ${styles}`}>
        {zone}
      </span>
    );
  };

  return (
    <div className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ListOrdered className="h-3.5 w-3.5 text-foreground/40" />
          <h3 className="text-[13px] font-semibold text-foreground">Detalhamento ABC</h3>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-medium">
          <span>Classe A: {summary.a} itens ({summary.aPercent}%)</span>
          <span>B: {summary.b} itens ({summary.bPercent}%)</span>
          <span>C: {summary.c} itens ({summary.cPercent}%)</span>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-[11px]">Classe</TableHead>
            <TableHead className="text-[11px]">Item</TableHead>
            <TableHead className="text-[11px] text-right">Valor</TableHead>
            <TableHead className="text-[11px] text-right">% Individual</TableHead>
            <TableHead className="text-[11px] text-right">% Acumulado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(row => (
            <TableRow key={row.name}>
              <TableCell>{zoneBadge(row.zone)}</TableCell>
              <TableCell className="text-[12px] font-medium text-foreground">{row.name}</TableCell>
              <TableCell className="text-[12px] tabular-nums text-muted-foreground text-right">{formatCurrency(row.amount)}</TableCell>
              <TableCell className="text-[12px] tabular-nums text-muted-foreground text-right">{row.percent.toFixed(1)}%</TableCell>
              <TableCell className="text-[12px] tabular-nums text-muted-foreground text-right">{row.cumulativePercent.toFixed(1)}%</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
