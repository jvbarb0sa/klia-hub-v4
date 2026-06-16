import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { CostStatusSelect } from '@/components/CostStatusSelect';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { Cost, CostCategory, CostStatus } from '@/types';
import type { Project } from '@/types';
import { ChevronDown, ExternalLink, Pencil, Lightbulb } from 'lucide-react';

const costCategoryLabel: Record<string, string> = {
  material: 'Material',
  labor: 'Mão de Obra',
  equipment: 'Equipamento',
  subcontract: 'Subcontrato',
  other: 'Outro',
};

const categoryColor: Record<CostCategory, string> = {
  material: 'bg-[hsl(var(--chart-1)/0.1)] text-[hsl(var(--chart-1))]',
  labor: 'bg-[hsl(var(--chart-2)/0.1)] text-[hsl(var(--chart-2))]',
  equipment: 'bg-[hsl(var(--chart-4)/0.1)] text-[hsl(var(--chart-4))]',
  subcontract: 'bg-[hsl(var(--chart-3)/0.1)] text-[hsl(var(--chart-3))]',
  other: 'bg-secondary text-muted-foreground',
};

const statusColor: Record<CostStatus, string> = {
  pending: 'bg-[hsl(var(--status-warning)/0.12)] text-[hsl(var(--status-warning))] border-[hsl(var(--status-warning)/0.2)]',
  approved: 'bg-[hsl(var(--status-info)/0.12)] text-[hsl(var(--status-info))] border-[hsl(var(--status-info)/0.2)]',
  paid: 'bg-[hsl(var(--status-success)/0.12)] text-[hsl(var(--status-success))] border-[hsl(var(--status-success)/0.2)]',
};

const statusDot: Record<CostStatus, string> = {
  pending: 'bg-[hsl(var(--status-warning))]',
  approved: 'bg-[hsl(var(--status-info))]',
  paid: 'bg-[hsl(var(--status-success))]',
};

const statusLabels: Record<CostStatus, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  paid: 'Pago',
};

/* ── Insight generator ── */
function getCostInsight(costs: Cost[]): string | null {
  if (costs.length === 0) return null;
  const total = costs.reduce((s, c) => s + c.amount, 0);

  const byCategory: Record<string, number> = {};
  for (const c of costs) byCategory[c.category] = (byCategory[c.category] || 0) + c.amount;
  const sorted = Object.entries(byCategory).sort(([, a], [, b]) => b - a);
  if (sorted.length > 0) {
    const [topCat, topVal] = sorted[0];
    const pct = Math.round((topVal / total) * 100);
    if (pct >= 60) return `${costCategoryLabel[topCat]} = ${pct}% dos custos`;
  }

  const pendingCosts = costs.filter(c => c.status === 'pending');
  if (pendingCosts.length >= 3) {
    const now = new Date();
    const oldPending = pendingCosts.filter(c => (now.getTime() - new Date(c.date).getTime()) / 86400000 > 15);
    if (oldPending.length > 0) return `${oldPending.length} pendentes há +15d`;
  }

  const byVendor: Record<string, number> = {};
  for (const c of costs) { const v = c.vendor?.trim(); if (v) byVendor[v] = (byVendor[v] || 0) + c.amount; }
  const topVendor = Object.entries(byVendor).sort(([, a], [, b]) => b - a)[0];
  if (topVendor && Math.round((topVendor[1] / total) * 100) >= 50) {
    return `${topVendor[0]} = ${Math.round((topVendor[1] / total) * 100)}% gasto`;
  }

  return null;
}

/* ── Inline budget bar (compact, header) ── */
function InlineBudgetBar({ budget, spent }: { budget: number; spent: number }) {
  if (budget <= 0) return null;
  const spentPct = (spent / budget) * 100;
  const isOver = spent > budget;
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 w-[180px] shrink-0">
            <div className="flex-1 h-1 rounded-full bg-border/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${isOver ? 'bg-[hsl(var(--status-error))]' : 'bg-primary/70'}`}
                style={{ width: `${Math.min(spentPct, 100)}%` }}
              />
            </div>
            <span className={`text-[10px] font-mono-data tabular-nums shrink-0 w-[34px] text-right ${isOver ? 'text-[hsl(var(--status-error))] font-semibold' : 'text-muted-foreground'}`}>
              {spentPct.toFixed(0)}%
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-[10px]">
          Realizado: {formatCurrency(spent)} / Orçado: {formatCurrency(budget)}
          {isOver && <span className="text-[hsl(var(--status-error))] ml-1">acima do orçamento</span>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ── Cost columns ── */
function useCostColumns(onEdit: (cost: Cost) => void): ColumnDef<Cost, unknown>[] {
  return useMemo(() => [
    {
      accessorKey: 'description',
      header: 'Descrição',
      cell: ({ row }) => (
        <span className="text-sm text-foreground max-w-[260px] truncate block">{row.original.description}</span>
      ),
    },
    {
      accessorKey: 'category',
      header: 'Categoria',
      cell: ({ row }) => (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${categoryColor[row.original.category]}`}>
          {costCategoryLabel[row.original.category]}
        </span>
      ),
    },
    {
      accessorKey: 'vendor',
      header: 'Fornecedor',
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.vendor || '-'}</span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <CostStatusSelect costId={row.original.id} currentStatus={row.original.status} />
        </div>
      ),
    },
    {
      accessorKey: 'amount',
      header: 'Valor',
      cell: ({ row }) => (
        <span className="font-mono-data text-sm font-semibold text-foreground text-right block">
          {formatCurrency(row.original.amount)}
        </span>
      ),
    },
    {
      accessorKey: 'date',
      header: 'Data',
      cell: ({ row }) => (
        <span className="font-mono-data text-xs text-muted-foreground text-right block">
          {format(new Date(row.original.date), 'dd/MM/yy')}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={(e) => { e.stopPropagation(); onEdit(row.original); }}
          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1.5 rounded-md hover:bg-accent"
        >
          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      ),
    },
  ], [onEdit]);
}

/* ── Accordion item ── */
interface ProjectCostAccordionProps {
  project: Project;
  costs: Cost[];
  pending: number;
  approved: number;
  paid: number;
  total: number;
  budgetPct: number;
  isExpanded: boolean;
  onToggle: () => void;
  onEditCost: (cost: Cost) => void;
  isMobile: boolean;
  index: number;
}

export function ProjectCostAccordion({
  project, costs: projectCosts, pending, approved, paid, total, budgetPct,
  isExpanded, onToggle, onEditCost, isMobile, index,
}: ProjectCostAccordionProps) {
  const navigate = useNavigate();
  const columns = useCostColumns(onEditCost);
  const insight = getCostInsight(projectCosts);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="panel overflow-hidden"
    >
      {/* Header — single dense line */}
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
        className={`w-full px-4 md:px-5 py-3 text-left hover:bg-muted/20 transition-colors cursor-pointer ${isExpanded ? 'border-b border-border' : ''}`}
      >
        <div className="flex items-center gap-4">
          <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`} />

          {/* Name + count */}
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground truncate">{project.name}</span>
            <span className="text-[11px] text-muted-foreground shrink-0 font-mono-data tabular-nums">
              · {projectCosts.length} {projectCosts.length === 1 ? 'item' : 'itens'}
            </span>
            {insight && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[10px] text-muted-foreground truncate min-w-0">
                <Lightbulb className="h-2.5 w-2.5 text-primary/70 shrink-0" />
                <span className="truncate">{insight}</span>
              </span>
            )}
          </div>

          {/* Budget bar */}
          <InlineBudgetBar budget={project.budget} spent={total} />

          {/* Status totals inline */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {([
              { label: 'Pendente', value: pending, dot: statusDot.pending },
              { label: 'Aprovado', value: approved, dot: statusDot.approved },
              { label: 'Pago', value: paid, dot: statusDot.paid },
            ] as const).map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} aria-hidden />
                <span className="text-[10px] text-muted-foreground">{item.label}</span>
                <span className="font-mono-data text-xs font-medium text-foreground tabular-nums">{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>

          {/* Total + open */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-data text-sm font-semibold text-foreground tabular-nums">{formatCurrency(total)}</span>
            <button
              onClick={(e) => { e.stopPropagation(); navigate(`/internal/projects/${project.id}`); }}
              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Abrir projeto"
              title="Abrir projeto"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Insight on small screens (below the line) */}
        {insight && (
          <div className="xl:hidden mt-1.5 pl-8 flex items-center gap-1 text-[10px] text-muted-foreground">
            <Lightbulb className="h-2.5 w-2.5 text-primary/70 shrink-0" />
            <span className="truncate">{insight}</span>
          </div>
        )}
      </div>

      {/* Animated content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
            style={{ overflow: 'hidden' }}
          >
            {projectCosts.length === 0 ? (
              <div className="px-4 md:px-5 py-6 text-center">
                <p className="text-sm text-muted-foreground">Nenhum custo registrado neste projeto</p>
              </div>
            ) : isMobile ? (
              <div className="divide-y divide-border">
                {projectCosts.map((cost) => (
                  <div key={cost.id} className="px-4 py-3.5 active:bg-accent/30 transition-colors" onClick={() => onEditCost(cost)}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="text-sm font-medium text-foreground flex-1 leading-snug">{cost.description}</p>
                      <p className="font-mono-data text-sm font-semibold text-foreground shrink-0">
                        {formatCurrency(cost.amount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border ${statusColor[cost.status]}`}>
                        {statusLabels[cost.status]}
                      </span>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${categoryColor[cost.category]}`}>
                        {costCategoryLabel[cost.category]}
                      </span>
                      {cost.vendor && <span className="text-[10px] text-muted-foreground">· {cost.vendor}</span>}
                      <span className="font-mono-data text-[10px] text-muted-foreground ml-auto">
                        {format(new Date(cost.date), 'dd/MM/yy')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={projectCosts}
                pageSize={10}
                onRowClick={(cost) => onEditCost(cost)}
                emptyMessage="Nenhum custo neste projeto."
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
