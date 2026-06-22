import { useState, useMemo, useEffect, useCallback } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { formatCurrency } from '@/lib/utils';
import { EmptyState } from '@/components/EmptyState';
import { useIsMobile } from '@/hooks/use-mobile';
import { format, differenceInDays, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { EditCostDialog } from '@/components/EditCostDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Cost, CostCategory, CostStatus } from '@/types';
import { CostHeroPanel } from '@/components/costs/CostHeroPanel';
import { ProjectCostAccordion } from '@/components/costs/ProjectCostAccordion';
import { exportCostsPdf } from '@/components/costs/CostPdfExport';
import { useCostInsights } from '@/hooks/useCostInsights';
import { DollarSign, Search, X, Download, ChevronDown } from 'lucide-react';

const statusOptions: { value: CostStatus; label: string }[] = [
  { value: 'pending', label: 'Pendente' },
  { value: 'approved', label: 'Aprovado' },
  { value: 'paid', label: 'Pago' },
];

const categoryOptions: { value: CostCategory; label: string }[] = [
  { value: 'material', label: 'Material' },
  { value: 'labor', label: 'Mão de Obra' },
  { value: 'equipment', label: 'Equipamento' },
  { value: 'subcontract', label: 'Subcontrato' },
  { value: 'other', label: 'Outro' },
];

const InternalCosts = () => {
  const { projects, costs } = useProjectStore();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [editingCost, setEditingCost] = useState<Cost | null>(null);
  const [statusFilter, setStatusFilter] = useState<CostStatus | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CostCategory | null>(null);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [vendorFilter, setVendorFilter] = useState<string | null>(null);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [stalePendingOnly, setStalePendingOnly] = useState(false);
  const [overBudgetOnly, setOverBudgetOnly] = useState(false);

  const hasFilters =
    statusFilter !== null ||
    categoryFilter !== null ||
    search.length > 0 ||
    projectFilter !== null ||
    vendorFilter !== null ||
    stalePendingOnly ||
    overBudgetOnly;

  const insights = useCostInsights(costs, projects);

  const overBudgetProjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of projects) {
      if (!p.budget || p.budget <= 0) continue;
      const spent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
      if (spent / p.budget >= 0.8) ids.add(p.id);
    }
    return ids;
  }, [projects, costs]);

  const filteredCosts = useMemo(() => {
    const q = search.toLowerCase();
    const now = new Date();
    return costs.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (vendorFilter !== null) {
        const vendor = c.vendor?.trim() || '';
        if (vendorFilter === '' && vendor !== '') return false;
        if (vendorFilter !== '' && vendor !== vendorFilter) return false;
      }
      if (q && !c.description.toLowerCase().includes(q) && !(c.vendor || '').toLowerCase().includes(q)) return false;
      if (stalePendingOnly) {
        if (c.status !== 'pending') return false;
        if (differenceInDays(now, parseISO(c.date)) < insights.staleThresholdDays) return false;
      }
      if (overBudgetOnly && !overBudgetProjectIds.has(c.projectId)) return false;
      return true;
    });
  }, [costs, statusFilter, categoryFilter, search, vendorFilter, stalePendingOnly, overBudgetOnly, overBudgetProjectIds, insights.staleThresholdDays]);

  const projectsWithCosts = useMemo(() => {
    let base = projects;
    if (projectFilter) base = projects.filter((p) => p.id === projectFilter);

    const mapped = base.map((project) => {
      const projectCosts = filteredCosts.filter((c) => c.projectId === project.id);
      const pending = projectCosts.filter((c) => c.status === 'pending').reduce((s, c) => s + c.amount, 0);
      const approved = projectCosts.filter((c) => c.status === 'approved').reduce((s, c) => s + c.amount, 0);
      const paid = projectCosts.filter((c) => c.status === 'paid').reduce((s, c) => s + c.amount, 0);
      const total = pending + approved + paid;
      const budgetPct = project.budget > 0 ? (total / project.budget) * 100 : 0;
      return { project, costs: projectCosts, pending, approved, paid, total, budgetPct };
    });

    const hasContentFilters = statusFilter !== null || categoryFilter !== null || search.length > 0 || vendorFilter !== null;
    const visible = hasContentFilters ? mapped.filter((p) => p.costs.length > 0) : mapped;
    return visible.sort((a, b) => {
      if (a.costs.length > 0 && b.costs.length === 0) return -1;
      if (a.costs.length === 0 && b.costs.length > 0) return 1;
      if (a.costs.length > 0 && b.costs.length > 0) return b.total - a.total;
      return a.project.name.localeCompare(b.project.name);
    });
  }, [projects, filteredCosts, projectFilter, statusFilter, categoryFilter, search, vendorFilter]);

  useEffect(() => {
    if (projectsWithCosts.length > 0) {
      const firstWithCosts = projectsWithCosts.find((p) => p.costs.length > 0);
      if (projectFilter) {
        setExpandedProjects(new Set(projectsWithCosts.map((p) => p.project.id)));
      } else if (firstWithCosts && expandedProjects.size === 0) {
        setExpandedProjects(new Set([firstWithCosts.project.id]));
      }
    }
  }, [projectsWithCosts.length, projectFilter]);

  const totalFilteredCosts = filteredCosts.length;
  const totalProjectsWithCosts = projectsWithCosts.length;
  const projectCountWithCosts = projects.filter(p => costs.some(c => c.projectId === p.id)).length;
  const activeFilterCount = [
    statusFilter !== null,
    categoryFilter !== null,
    search.length > 0,
    projectFilter !== null,
    vendorFilter !== null,
    stalePendingOnly,
    overBudgetOnly,
  ].filter(Boolean).length;

  function toggleProject(id: string) {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearFilters() {
    setStatusFilter(null);
    setCategoryFilter(null);
    setSearch('');
    setProjectFilter(null);
    setVendorFilter(null);
    setStalePendingOnly(false);
    setOverBudgetOnly(false);
  }

  function exportCSV() {
    const header = 'Projeto,Descrição,Categoria,Fornecedor,Status,Valor,Data\n';
    const rows = filteredCosts.map((c) => {
      const proj = projects.find((p) => p.id === c.projectId);
      return `"${proj?.name || ''}","${c.description}","${c.category}","${c.vendor || ''}","${c.status}","${c.amount}","${c.date}"`;
    }).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `custos-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const handleVendorDrillDown = useCallback((vendor: string) => {
    setVendorFilter(prev => prev === vendor ? null : vendor);
    // Expand all projects when drilling down
    setExpandedProjects(new Set(projects.map(p => p.id)));
  }, [projects]);

  // Header summary derived from insights
  const headerSummary = useMemo(() => ({
    pending: insights.pendingAmount,
    approved: costs.filter(c => c.status === 'approved').reduce((s, c) => s + c.amount, 0),
    overBudget: insights.overBudgetProjects,
  }), [insights.pendingAmount, insights.overBudgetProjects, costs]);

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-4">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-xl font-semibold text-foreground tracking-tight">Custos e compras</h1>
          {costs.length > 0 ? (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
              <span className="font-mono-data">{formatCurrency(headerSummary.pending)}</span>
              <span>pendentes</span>
              <span className="text-border" aria-hidden>·</span>
              <span className="font-mono-data">{formatCurrency(headerSummary.approved)}</span>
              <span>aprovados</span>
              {headerSummary.overBudget > 0 && (
                <>
                  <span className="text-border" aria-hidden>·</span>
                  <span className="font-mono-data text-foreground">{headerSummary.overBudget}</span>
                  <span>{headerSummary.overBudget === 1 ? 'projeto' : 'projetos'} acima de 80% do orçamento</span>
                </>
              )}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-1">Nenhum lançamento ainda</p>
          )}
        </div>
        {costs.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs gap-1.5 h-10 sm:h-8">
                <Download className="h-3 w-3" /> Exportar <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={exportCSV} className="text-xs">
                Exportar CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportCostsPdf(costs, projects)} className="text-xs">
                Exportar PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5 space-y-6 overflow-y-auto">
      {/* Hero Panel */}
      {costs.length > 0 && (
        <div className="shrink-0">
          <CostHeroPanel
            costs={costs}
            projectCount={projectCountWithCosts}
            onVendorDrillDown={handleVendorDrillDown}
          />
        </div>
      )}

      {/* Filters — toolbar única, densa, sem chips coloridos */}
      {costs.length > 0 && (
        <div className="shrink-0 flex items-stretch h-9 rounded-[6px] border border-border bg-card overflow-hidden">
          {/* Search */}
          <div className="relative flex items-center flex-1 min-w-[220px] max-w-[420px] pl-2.5 bg-card">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0 pointer-events-none" />
            <Input
              type="text"
              placeholder="Buscar custo ou fornecedor"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-full border-0 bg-transparent text-xs px-2 placeholder:text-muted-foreground/75 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
            />
          </div>

          <div className="w-px bg-border/60" />

          {/* Project */}
          <Select value={projectFilter || '__all__'} onValueChange={(v) => setProjectFilter(v === '__all__' ? null : v)}>
            <SelectTrigger className="w-[170px] h-full text-xs bg-transparent border-0 rounded-none px-3 text-foreground focus:ring-0 focus:ring-offset-0 shadow-none hover:bg-muted/40 data-[state=open]:bg-muted/40">
              <SelectValue placeholder="Todos os projetos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Todos os projetos</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="w-px bg-border/60" />

          {/* Category */}
          <Select value={categoryFilter ?? '__all__'} onValueChange={(v) => setCategoryFilter(v === '__all__' ? null : (v as CostCategory))}>
            <SelectTrigger className="w-[150px] h-full text-xs bg-transparent border-0 rounded-none px-3 text-foreground focus:ring-0 focus:ring-offset-0 shadow-none hover:bg-muted/40 data-[state=open]:bg-muted/40">
              <SelectValue placeholder="Todas categorias" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Todas categorias</SelectItem>
              {categoryOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="w-px bg-border/60" />

          {/* Status — segmented inline */}
          <div className="flex items-center px-1 gap-0.5">
            {statusOptions.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setStatusFilter(active ? null : opt.value)}
                  className={`h-7 px-2.5 text-[11px] rounded-[4px] transition-colors ${
                    active
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {vendorFilter !== null && (
            <>
              <div className="w-px bg-border/60" />
              <button
                onClick={() => setVendorFilter(null)}
                className="h-full px-3 text-[11px] text-foreground flex items-center gap-1.5 bg-muted/30 hover:bg-muted/50"
              >
                <span className="text-muted-foreground">Fornecedor</span>
                <span className="truncate max-w-[120px]">{vendorFilter || 'Sem fornecedor'}</span>
                <X className="h-3 w-3 opacity-60" />
              </button>
            </>
          )}

          {/* Right cluster */}
          <div className="ml-auto flex items-center">
            <div className="w-px bg-border/60" />
            <span className="h-full flex items-center px-3 text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
              <span className="font-mono-data text-foreground">{totalFilteredCosts}</span>
              <span className="ml-1">{totalFilteredCosts === 1 ? 'custo' : 'custos'}</span>
              <span className="mx-1.5 text-border">·</span>
              <span className="font-mono-data text-foreground">{totalProjectsWithCosts}</span>
              <span className="ml-1">{totalProjectsWithCosts === 1 ? 'projeto' : 'projetos'}</span>
            </span>
            {hasFilters && (
              <>
                <div className="w-px bg-border/60" />
                <button
                  onClick={clearFilters}
                  className="h-full px-3 text-[11px] text-foreground hover:bg-muted/30 flex items-center gap-1.5"
                  title="Limpar filtros"
                >
                  <X className="h-3 w-3" />
                  <span>Limpar</span>
                  <span className="font-mono-data text-muted-foreground">({activeFilterCount})</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      {projectsWithCosts.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title={hasFilters ? 'Nenhum custo encontrado' : 'Nenhum custo registrado'}
          description={hasFilters ? 'Tente alterar os filtros ou a busca.' : 'Os custos aparecerão aqui quando forem adicionados aos projetos.'}
          actionLabel={hasFilters ? 'Limpar filtros' : 'Ver projetos'}
          onAction={hasFilters ? clearFilters : () => navigate('/internal/projects')}
        />
      ) : (
        <div className="space-y-5">
          {projectsWithCosts.map(({ project, costs: projectCosts, pending, approved, paid, total, budgetPct }, index) => (
            <ProjectCostAccordion
              key={project.id}
              project={project}
              costs={projectCosts}
              pending={pending}
              approved={approved}
              paid={paid}
              total={total}
              budgetPct={budgetPct}
              isExpanded={expandedProjects.has(project.id)}
              onToggle={() => toggleProject(project.id)}
              onEditCost={setEditingCost}
              isMobile={isMobile}
              index={index}
            />
          ))}
        </div>
      )}

      <EditCostDialog cost={editingCost} open={!!editingCost} onOpenChange={(open) => !open && setEditingCost(null)} />
      </div>
    </div>
  );
};

export default InternalCosts;
