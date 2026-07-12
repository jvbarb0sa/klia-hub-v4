import { useMemo, useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { getProjectSpent } from '@/stores/projectStore';
import type { Project, Cost } from '@/types';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ArrowUpDown, Layers } from 'lucide-react';

interface AnalyticsProjectTableProps {
  projects: Project[];
  costs: Cost[];
}

type SortKey = 'name' | 'budget' | 'spent' | 'used' | 'progress' | 'deviation';

export function AnalyticsProjectTable({ projects, costs }: AnalyticsProjectTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('deviation');
  const [sortAsc, setSortAsc] = useState(false);

  const rows = useMemo(() => {
    return projects.map(p => {
      const spent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
      const used = p.budget > 0 ? Math.round((spent / p.budget) * 100) : 0;
      const progress = getProjectProgressWithChecklist(p.id);
      const deviation = used - progress; // positive = over budget relative to progress
      return { id: p.id, name: p.name, budget: p.budget, spent, used, progress, deviation };
    });
  }, [projects, costs]);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });
  }, [rows, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  if (projects.length === 0) {
    return (
      <div className="panel overflow-hidden flex flex-col items-center justify-center py-10">
        <Layers className="h-6 w-6 text-muted-foreground/30 mb-2" />
        <p className="text-[13px] font-medium text-foreground">Nenhum projeto encontrado</p>
        <p className="text-[11px] text-muted-foreground mt-1">Não há dados de orçamento disponíveis no momento.</p>
      </div>
    );
  }

  const SortableHead = ({ label, field }: { label: string; field: SortKey }) => (
    <TableHead
      className="cursor-pointer hover:text-foreground text-[11px] font-semibold uppercase tracking-wider select-none"
      onClick={() => handleSort(field)}
    >
      <span className="flex items-center gap-1">
        {label}
        <ArrowUpDown className="h-3 w-3 opacity-40" />
      </span>
    </TableHead>
  );

  return (
    <div className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center gap-2.5">
        <Layers className="h-3.5 w-3.5 text-foreground/40" />
        <h3 className="text-[13px] font-semibold text-foreground">Resumo por Projeto</h3>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHead label="Projeto" field="name" />
            <SortableHead label="Orçamento" field="budget" />
            <SortableHead label="Realizado" field="spent" />
            <SortableHead label="% Usado" field="used" />
            <SortableHead label="Avanço" field="progress" />
            <SortableHead label="Desvio" field="deviation" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map(row => (
            <TableRow key={row.id}>
              <TableCell className="text-[12px] font-medium text-foreground">{row.name}</TableCell>
              <TableCell className="text-[12px] tabular-nums text-muted-foreground">{formatCurrency(row.budget)}</TableCell>
              <TableCell className="text-[12px] tabular-nums text-muted-foreground">{formatCurrency(row.spent)}</TableCell>
              <TableCell className="text-[12px] tabular-nums">{row.used}%</TableCell>
              <TableCell className="text-[12px] tabular-nums">{row.progress}%</TableCell>
              <TableCell>
                <span className={`text-[12px] font-semibold tabular-nums ${
                  row.deviation > 10 ? 'text-destructive' :
                  row.deviation > 0 ? 'text-[hsl(var(--status-warning))]' :
                  'text-[hsl(var(--status-success))]'
                }`}>
                  {row.deviation > 0 ? '+' : ''}{row.deviation}pp
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
