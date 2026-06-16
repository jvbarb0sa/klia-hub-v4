import { useState, useMemo, useCallback } from 'react';
import { format, parseISO, isAfter, isBefore, startOfDay, subDays, subMonths, startOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { useProjectStore, getProjectStages, getProjectCosts, getProjectSpent } from '@/stores/projectStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { formatCurrency } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SCurveChart } from '@/components/dashboard/SCurveChart';
import { ABCCostChart } from '@/components/dashboard/ABCCostChart';
import { CategoryDonutChart } from '@/components/dashboard/CategoryDonutChart';
import { MonthlyCostStackedChart } from '@/components/dashboard/MonthlyCostStackedChart';
import { AnalyticsProjectTable } from '@/components/dashboard/AnalyticsProjectTable';
import { SCurveDiagnostic } from '@/components/dashboard/SCurveDiagnostic';
import { ABCDetailTable } from '@/components/dashboard/ABCDetailTable';
import { SmartKpiCard } from '@/components/dashboard/SmartKpiCard';
import { AnalyticsInsightsPanel } from '@/components/dashboard/AnalyticsInsightsPanel';
import { ProjectRadarChart } from '@/components/dashboard/ProjectRadarChart';
import { EmptyState } from '@/components/EmptyState';
import { cn } from '@/lib/utils';
import {
  Calendar as CalendarIcon, BarChart3, CheckCircle2, Clock, Scale,
  TrendingUp, Wallet, AlertTriangle, X, Activity, Zap, Target, Sparkles,
} from 'lucide-react';
import { AIAnalyticsTab } from '@/components/dashboard/AIAnalyticsTab';

type PeriodPreset = 'all' | '7d' | '30d' | '90d' | 'ytd' | 'custom';

const PERIOD_PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: 'all', label: 'Todo período' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'ytd', label: 'Este ano' },
  { value: 'custom', label: 'Personalizado' },
];

const InternalAnalytics = () => {
  useChecklistStore();
  const { projects, costs } = useProjectStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [drilldownKpi, setDrilldownKpi] = useState<string | null>(null);

  // Period presets logic
  const effectiveDates = useMemo(() => {
    const now = new Date();
    switch (periodPreset) {
      case '7d': return { from: subDays(now, 7), to: now };
      case '30d': return { from: subDays(now, 30), to: now };
      case '90d': return { from: subDays(now, 90), to: now };
      case 'ytd': return { from: startOfYear(now), to: now };
      case 'custom': return { from: dateFrom, to: dateTo };
      default: return { from: undefined, to: undefined };
    }
  }, [periodPreset, dateFrom, dateTo]);

  const handlePresetChange = (preset: PeriodPreset) => {
    setPeriodPreset(preset);
    if (preset !== 'custom') { setDateFrom(undefined); setDateTo(undefined); }
  };

  const selectedProject = selectedProjectId !== 'all'
    ? projects.find(p => p.id === selectedProjectId)
    : null;

  const projectCosts = selectedProjectId === 'all'
    ? costs
    : costs.filter(c => c.projectId === selectedProjectId);

  const filteredCosts = useMemo(() => {
    return projectCosts.filter(c => {
      const costDate = startOfDay(parseISO(c.date));
      if (effectiveDates.from && isBefore(costDate, startOfDay(effectiveDates.from))) return false;
      if (effectiveDates.to && isAfter(costDate, startOfDay(effectiveDates.to))) return false;
      return true;
    });
  }, [projectCosts, effectiveDates]);

  const filteredStages = selectedProject ? getProjectStages(selectedProject.id) : [];

  // KPI calculations
  const totalBudget = selectedProject ? selectedProject.budget : projects.reduce((s, p) => s + p.budget, 0);
  const totalSpent = filteredCosts.reduce((s, c) => s + c.amount, 0);
  const balance = totalBudget - totalSpent;
  const progress = selectedProject
    ? getProjectProgressWithChecklist(selectedProject.id)
    : projects.length > 0 ? Math.round(projects.reduce((s, p) => s + getProjectProgressWithChecklist(p.id), 0) / projects.length) : 0;
  const budgetUsed = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const deviation = budgetUsed - progress;
  const pendingCosts = filteredCosts.filter(c => c.status === 'pending').length;
  const paidCosts = filteredCosts.filter(c => c.status === 'paid').length;

  // KPI interpretations
  const balanceTone: 'positive' | 'warning' | 'neutral' = balance > totalBudget * 0.3 ? 'positive' : balance > 0 ? 'warning' : 'warning';
  const deviationTone: 'positive' | 'warning' | 'neutral' = deviation <= 0 ? 'positive' : deviation <= 10 ? 'warning' : 'warning';
  const progressTone: 'positive' | 'warning' | 'neutral' = progress >= 50 ? 'positive' : progress >= 25 ? 'neutral' : 'warning';

  // Drilldown data
  const drilldownData = useMemo(() => {
    if (!drilldownKpi) return null;
    const activeProjects = selectedProjectId === 'all' ? projects : projects.filter(p => p.id === selectedProjectId);

    switch (drilldownKpi) {
      case 'budget': return {
        title: 'Detalhamento do Orçamento',
        items: activeProjects.map(p => {
          const spent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
          const pct = p.budget > 0 ? Math.round((spent / p.budget) * 100) : 0;
          return { name: p.name, value: formatCurrency(p.budget), sub: `${pct}% consumido`, pct };
        }),
      };
      case 'spent': return {
        title: 'Realizado por Projeto',
        items: activeProjects.map(p => {
          const spent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
          return { name: p.name, value: formatCurrency(spent), sub: `de ${formatCurrency(p.budget)}`, pct: p.budget > 0 ? Math.round((spent / p.budget) * 100) : 0 };
        }).sort((a, b) => b.pct - a.pct),
      };
      case 'progress': return {
        title: 'Avanço Físico por Projeto',
        items: activeProjects.map(p => {
          const prog = getProjectProgressWithChecklist(p.id);
          return { name: p.name, value: `${prog}%`, sub: p.status, pct: prog };
        }).sort((a, b) => a.pct - b.pct),
      };
      case 'pending': return {
        title: 'Custos Pendentes por Projeto',
        items: activeProjects.map(p => {
          const pending = costs.filter(c => c.projectId === p.id && c.status === 'pending');
          const total = pending.reduce((s, c) => s + c.amount, 0);
          return { name: p.name, value: `${pending.length} itens`, sub: formatCurrency(total), pct: pending.length };
        }).filter(i => i.pct > 0).sort((a, b) => b.pct - a.pct),
      };
      default: return null;
    }
  }, [drilldownKpi, projects, costs, selectedProjectId]);

  if (projects.length === 0) {
    return (
      <div className="p-7">
        <EmptyState
          icon={BarChart3}
          title="Sem dados para análise"
          description="Crie projetos e registre custos para visualizar os dashboards analíticos."
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-4">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">Análises</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5 font-mono-data">
            <span className="tabular-nums text-foreground">{projects.length}</span> projetos
            <span className="text-border"> · </span>
            <span className="tabular-nums text-foreground">{filteredCosts.length}</span> custos no período
          </p>
        </div>
        <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
          <SelectTrigger className="w-[220px] h-10 sm:h-8 text-[13px]">
            <SelectValue placeholder="Selecione um projeto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os projetos</SelectItem>
            {projects.map(p => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5 space-y-5 overflow-y-auto">
      {/* Period presets + custom date */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground mr-1">Período</span>
        {PERIOD_PRESETS.map(p => (
          <button
            key={p.value}
            onClick={() => handlePresetChange(p.value)}
            className={cn(
              'h-7 px-2.5 rounded-[6px] text-[11px] font-medium transition-colors border',
              periodPreset === p.value
                ? 'bg-foreground text-background border-foreground'
                : 'bg-card text-muted-foreground border-border hover:bg-accent'
            )}
          >
            {p.label}
          </button>
        ))}
        {periodPreset === 'custom' && (
          <div className="flex items-center gap-2 ml-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-7 text-[11px] gap-1.5 rounded-[6px]", !dateFrom && "text-muted-foreground")}>
                  <CalendarIcon className="h-3 w-3" />
                  {dateFrom ? format(dateFrom, "dd/MM/yy") : "Início"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
              </PopoverContent>
            </Popover>
            <span className="text-[10px] text-muted-foreground">→</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-7 text-[11px] gap-1.5 rounded-[6px]", !dateTo && "text-muted-foreground")}>
                  <CalendarIcon className="h-3 w-3" />
                  {dateTo ? format(dateTo, "dd/MM/yy") : "Fim"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList className="h-10 w-full justify-start gap-1 overflow-x-auto rounded-[6px] border border-border bg-card p-1">
          <TabsTrigger
            value="overview"
            className="h-10 sm:h-8 gap-1.5 rounded-[4px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger
            value="performance"
            className="h-10 sm:h-8 gap-1.5 rounded-[4px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
          >
            <Activity className="h-3.5 w-3.5" />
            Performance
          </TabsTrigger>
          <TabsTrigger
            value="scurve"
            className="h-10 sm:h-8 gap-1.5 rounded-[4px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Curva S
          </TabsTrigger>
          <TabsTrigger
            value="abc"
            className="h-10 sm:h-8 gap-1.5 rounded-[4px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
          >
            <Scale className="h-3.5 w-3.5" />
            Curva ABC
          </TabsTrigger>
          <TabsTrigger
            value="ai"
            className="h-10 sm:h-8 gap-1.5 rounded-[4px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Análise IA
          </TabsTrigger>
        </TabsList>

        {/* ─── OVERVIEW TAB ─── */}
        <TabsContent value="overview" className="space-y-5">
          {/* KPIs - clickable for drill-down */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
            <div className="cursor-pointer" onClick={() => setDrilldownKpi('budget')}>
              <SmartKpiCard
                label="Orçamento Total"
                value={formatCurrency(totalBudget)}
                rawValue={totalBudget}
                prefix="R$ "
                interpretation="Clique para detalhar"
                interpretationTone="neutral"
                icon={<Wallet className="h-4 w-4" />}
              />
            </div>
            <div className="cursor-pointer" onClick={() => setDrilldownKpi('spent')}>
              <SmartKpiCard
                label="Realizado"
                value={formatCurrency(totalSpent)}
                rawValue={totalSpent}
                prefix="R$ "
                interpretation={`${budgetUsed}% do orçamento consumido`}
                interpretationTone={budgetUsed > 90 ? 'warning' : 'neutral'}
                alert={budgetUsed > 90}
                icon={<Target className="h-4 w-4" />}
              />
            </div>
            <SmartKpiCard
              label="Saldo Restante"
              value={formatCurrency(balance)}
              rawValue={balance}
              prefix="R$ "
              interpretation={balance > 0 ? `${100 - budgetUsed}% disponível` : 'Orçamento excedido'}
              interpretationTone={balanceTone}
              alert={balance <= 0}
              icon={<Wallet className="h-4 w-4" />}
            />
            <div className="cursor-pointer" onClick={() => setDrilldownKpi('progress')}>
              <SmartKpiCard
                label="Avanço Físico"
                value={`${progress}%`}
                rawValue={progress}
                suffix="%"
                interpretation={progress >= 80 ? 'Fase final' : progress >= 50 ? 'Em andamento' : 'Fase inicial'}
                interpretationTone={progressTone}
                icon={<CheckCircle2 className="h-4 w-4" />}
              />
            </div>
            <SmartKpiCard
              label="Desvio Custo×Físico"
              value={`${deviation > 0 ? '+' : ''}${deviation}pp`}
              rawValue={deviation}
              prefix={deviation > 0 ? '+' : ''}
              suffix="pp"
              interpretation={
                deviation > 10 ? 'Custo muito acima do avanço' :
                deviation > 0 ? 'Custo levemente acima' :
                'Custo alinhado ou abaixo'
              }
              interpretationTone={deviationTone}
              alert={deviation > 10}
              icon={<AlertTriangle className="h-4 w-4" />}
            />
            <div className="cursor-pointer" onClick={() => setDrilldownKpi('pending')}>
              <SmartKpiCard
                label="Custos Pendentes"
                value={String(pendingCosts)}
                rawValue={pendingCosts}
                interpretation={`${paidCosts} pagos de ${filteredCosts.length} total`}
                interpretationTone={pendingCosts > 5 ? 'warning' : 'neutral'}
                icon={<Clock className="h-4 w-4" />}
              />
            </div>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <CategoryDonutChart costs={filteredCosts} />
            <MonthlyCostStackedChart costs={filteredCosts} />
          </div>

          {/* Project table: only in "all projects" mode */}
          {selectedProjectId === 'all' && (
            <AnalyticsProjectTable projects={projects} costs={filteredCosts} />
          )}
        </TabsContent>

        {/* ─── PERFORMANCE TAB (NEW) ─── */}
        <TabsContent value="performance" className="space-y-5">
          <AnalyticsInsightsPanel
            projects={projects}
            costs={costs}
            selectedProjectId={selectedProjectId}
          />

          {/* Radar chart */}
          <ProjectRadarChart projects={projects} costs={costs} selectedProjectId={selectedProjectId} />

          {/* S-curve diagnostic for selected project */}
          {selectedProject && (
            <SCurveDiagnostic project={selectedProject} costs={filteredCosts} />
          )}
        </TabsContent>

        {/* ─── S-CURVE TAB ─── */}
        <TabsContent value="scurve" className="space-y-5">
          {selectedProject ? (
            <>
              <SCurveChart project={selectedProject} stages={filteredStages} costs={filteredCosts} />
              <SCurveDiagnostic project={selectedProject} costs={filteredCosts} />
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {projects.map(p => (
                  <SCurveChart
                    key={p.id}
                    project={p}
                    stages={getProjectStages(p.id)}
                    costs={costs.filter(c => c.projectId === p.id)}
                  />
                ))}
              </div>
              {projects.length === 0 && (
                <div className="panel px-5 py-8 text-center">
                  <TrendingUp className="h-5 w-5 text-muted-foreground mx-auto mb-2" />
                  <p className="text-[13px] text-muted-foreground">Nenhum projeto disponível</p>
                </div>
              )}
            </>
          )}
        </TabsContent>

        {/* ─── ABC TAB ─── */}
        <TabsContent value="abc" className="space-y-5">
          <ABCCostChart costs={filteredCosts} />
          <ABCDetailTable costs={filteredCosts} />
        </TabsContent>

        {/* ─── AI TAB ─── */}
        <TabsContent value="ai" className="space-y-5">
          <AIAnalyticsTab
            projects={selectedProjectId === 'all' ? projects : projects.filter(p => p.id === selectedProjectId)}
            costs={filteredCosts}
            selectedProjectId={selectedProjectId}
          />
        </TabsContent>
      </Tabs>

      {/* Drilldown Dialog */}
      <Dialog open={!!drilldownKpi && !!drilldownData} onOpenChange={(v) => { if (!v) setDrilldownKpi(null); }}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[16px]">{drilldownData?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 mt-2">
            {drilldownData?.items.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-3 p-3 rounded-[6px] border border-border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[14px] font-semibold font-mono-data text-foreground">{item.value}</p>
                </div>
                <div className="w-16 shrink-0">
                  <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        item.pct > 90 ? 'bg-destructive' : item.pct > 70 ? 'bg-[hsl(var(--status-warning))]' : 'bg-primary',
                      )}
                      style={{ width: `${Math.min(100, item.pct)}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
            {drilldownData?.items.length === 0 && (
              <p className="text-[13px] text-muted-foreground text-center py-6">Nenhum item encontrado.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
};

export default InternalAnalytics;
