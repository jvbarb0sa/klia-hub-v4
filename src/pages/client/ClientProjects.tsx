import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { computeDeadline } from '@/lib/projectDeadline';
import { computeProjectProgress } from '@/lib/projectProgress';
import { useProjectStore, getProjectStages } from '@/stores/projectStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { Sparkline } from '@/components/dashboard/Sparkline';
import { ClientProjectCompactCard } from '@/components/clients/ClientProjectCompactCard';
import { ClientProjectListRow } from '@/components/clients/ClientProjectListRow';
import { ClientMiniGantt } from '@/components/clients/ClientMiniGantt';
import { useCountUp } from '@/hooks/useCountUp';
import { useHaptics } from '@/hooks/useHaptics';
import { Briefcase, Search, TrendingUp, Clock, Shield, BarChart3, AlertCircle, ChevronDown, LayoutGrid, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/loading/LoadingState';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';

const statusTabs = [
  { key: 'all', label: 'Todas', icon: Briefcase },
  { key: 'active', label: 'Em andamento', icon: TrendingUp },
  { key: 'pending', label: 'Pendências', icon: AlertCircle },
  { key: 'risk', label: 'Atenção', icon: Shield },
  { key: 'completed', label: 'Concluídas', icon: null },
] as const;

const container = {
  animate: { transition: { staggerChildren: 0.02 } },
};
const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

/* ── Dense KPI cell (Linear/Stripe rhythm, no ornamentation) ── */
function KpiChip({
  label,
  value,
  suffix,
  sparkData,
  sparkColor,
  tone,
  subValue,
}: {
  label: string;
  value: number | string;
  suffix?: string;
  sparkData?: number[];
  sparkColor?: string;
  tone?: 'warning' | 'positive' | 'neutral';
  subValue?: string;
}) {
  const numericValue = typeof value === 'number' ? value : 0;
  const animated = useCountUp(numericValue);
  const displayValue = typeof value === 'number' ? animated : value;
  
  const toneText =
    tone === 'warning' ? 'text-status-warning'
    : tone === 'positive' ? 'text-status-success'
    : 'text-foreground';

  return (
    <div className="group bg-card border border-border rounded-[6px] p-4 md:p-5 shadow-sm flex flex-col justify-between hover:border-border/80 hover:shadow-md transition-all">
      <div className="flex items-center justify-between min-w-0 w-full gap-2 mb-3">
        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap overflow-hidden text-ellipsis">
          {label}
        </p>
        {sparkData && sparkData.length >= 2 && (
          <div className="transition-transform group-hover:scale-110 opacity-70 group-hover:opacity-100">
            <Sparkline
              data={sparkData}
              width={48}
              height={16}
              color={sparkColor || 'hsl(var(--primary))'}
              className="shrink-0"
            />
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-1.5 overflow-hidden">
        <p className={`text-[28px] tracking-tight font-bold leading-none shrink-0 ${toneText}`}>
          {displayValue}<span className="text-[13px] font-medium text-muted-foreground ml-0.5">{suffix || ''}</span>
        </p>
        {subValue && (
          <span className="text-[11px] text-muted-foreground/60 truncate font-medium">
            {subValue}
          </span>
        )}
      </div>
    </div>
  );
}

const ClientProjects = () => {
  const { projects } = useProjectStore();
  useChecklistStore();
  const [tab, setTab] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showGantt, setShowGantt] = useState(true);
  const [ready, setReady] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const { trigger } = useHaptics();
  const hapticLight = () => trigger('light');
  const hapticSelection = () => trigger('light');

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const activeProjects = projects.filter(p => !['completed', 'lost'].includes(p.status));
  const riskProjects = projects.filter(p => p.status === 'risk');
  const avgProgress = activeProjects.length > 0
    ? Math.round(activeProjects.reduce((sum, p) => sum + computeProjectProgress(p.id).value, 0) / activeProjects.length)
    : 0;

  const today = new Date();
  const nearestDeadline = activeProjects
    .map(p => computeDeadline({ deadline: p.deadline, now: today }).daysLeft)
    .sort((a, b) => a - b)[0];

  /* ── Pending projects (blocked stages or overdue) ── */
  const pendingProjects = useMemo(() => projects.filter(p => {
    const stages = getProjectStages(p.id);
    const hasBlocked = stages.some(s => s.status === 'blocked');
    const isOverdue = computeDeadline({ deadline: p.deadline, now: today, isCompleted: p.status === 'completed' }).bucket === 'late';
    return hasBlocked || isOverdue || p.status === 'risk';
  }), [projects]);

  const tabCounts: Record<string, number> = {
    all: projects.length,
    active: projects.filter(p => ['active', 'cooling', 'paused'].includes(p.status)).length,
    pending: pendingProjects.length,
    risk: riskProjects.length,
    completed: projects.filter(p => ['completed', 'lost'].includes(p.status)).length,
  };

  /* ── Smart sorting: risk first, then overdue, then by deadline ── */
  const filtered = useMemo(() => {
    const base = projects
      .filter(p => {
        if (tab === 'active') return ['active', 'cooling', 'paused'].includes(p.status);
        if (tab === 'risk') return p.status === 'risk';
        if (tab === 'pending') return pendingProjects.some(pp => pp.id === p.id);
        if (tab === 'completed') return ['completed', 'lost'].includes(p.status);
        return true;
      })
      .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.address?.toLowerCase().includes(search.toLowerCase()));

    return base.sort((a, b) => {
      const riskOrder = (p: typeof a) => p.status === 'risk' ? 0 : 1;
      const rDiff = riskOrder(a) - riskOrder(b);
      if (rDiff !== 0) return rDiff;

      const dA = computeDeadline({ deadline: a.deadline, now: today }).daysLeft;
      const dB = computeDeadline({ deadline: b.deadline, now: today }).daysLeft;
      const overdueOrder = (d: number) => d < 0 ? 0 : 1;
      const oDiff = overdueOrder(dA) - overdueOrder(dB);
      if (oDiff !== 0) return oDiff;

      return dA - dB;
    });
  }, [projects, tab, search, pendingProjects]);

  /* ── Gantt items ── */
  const ganttItems = useMemo(() => activeProjects.map(p => ({
    id: p.id,
    name: p.name,
    startDate: p.startDate,
    deadline: p.deadline,
    progress: getProjectProgressWithChecklist(p.id),
    status: p.status,
  })), [activeProjects]);

  /* Spark data — derived sequences, kept minimal */
  const sparkActive = (() => {
    const b = Math.max(1, activeProjects.length - 1);
    return [b, b, b + 1, b, activeProjects.length, activeProjects.length, activeProjects.length];
  })();

  const sparkProgress = (() => {
    const p = avgProgress;
    return [Math.max(0, p - 12), Math.max(0, p - 8), Math.max(0, p - 5), Math.max(0, p - 2), p, p, p];
  })();

  const visibleTabs = statusTabs.filter(t => t.key === 'all' || tabCounts[t.key] > 0);

  if (!ready) return <LoadingState variant="cards" audience="client" />;

  return (
    <div className="min-h-full w-full flex flex-col bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        {/* ═══ HEADER (editorial, sem hero inflado) ═══ */}
        <motion.div {...fadeUp} className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">
            Minhas Obras
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {projects.length} {projects.length === 1 ? 'obra vinculada' : 'obras vinculadas'}
            {activeProjects.length > 0 && ` · ${activeProjects.length} em andamento`}
          </p>
        </div>
        {activeProjects.length > 0 && (
          <button
            onClick={() => {
              hapticLight();
              setShowGantt(v => !v);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[6px] text-[13px] font-semibold transition-all shadow-sm",
              showGantt
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-background border border-border text-foreground hover:bg-accent"
            )}
          >
            <BarChart3 className="h-4 w-4" />
            Cronograma
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showGantt ? "rotate-180" : "")} />
          </button>
        )}
        </motion.div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        <PullToRefresh onRefresh={async () => {
          // Simulate fetching fresh data
          await new Promise(r => setTimeout(r, 1000));
        }}>
          <div className="flex flex-col px-5 md:px-7 py-5 pb-24 md:pb-8">
            <motion.div variants={container} initial="initial" animate="animate" className="space-y-5">
        {/* ═══ KPI STRIP — denso, sem cards aninhados ═══ */}
        <motion.div
          variants={fadeUp}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4"
        >
          <KpiChip
            label="Ativas"
            value={activeProjects.length}
            sparkData={sparkActive}
            sparkColor="hsl(var(--foreground))"
          />
          <KpiChip
            label="Progresso médio"
            value={avgProgress}
            suffix="%"
            sparkData={sparkProgress}
            sparkColor="hsl(var(--primary))"
            tone={avgProgress >= 50 ? 'positive' : 'neutral'}
          />
          <KpiChip
            label={nearestDeadline !== undefined && nearestDeadline < 0 ? 'Atraso Crítico' : 'Próxima Entrega'}
            value={nearestDeadline !== undefined ? (nearestDeadline < 0 ? `+${Math.abs(nearestDeadline)}` : nearestDeadline) : 0}
            suffix={nearestDeadline !== undefined ? 'd' : ''}
            tone={nearestDeadline !== undefined && nearestDeadline < 0 ? 'warning' : 'neutral'}
            subValue={nearestDeadline !== undefined && nearestDeadline < 0 ? 'dias de atraso' : 'faltam'}
          />
          <KpiChip
            label="Ação Requerida"
            value={tabCounts.pending}
            tone={tabCounts.pending > 0 ? 'warning' : 'positive'}
            subValue={tabCounts.pending > 0 ? 'obras travadas' : 'fluxo normal'}
          />
        </motion.div>

        {/* ═══ Mini Gantt (colapsível) ═══ */}
        <AnimatePresence initial={false}>
          {showGantt && ganttItems.length > 0 && (
            <motion.div
              key="gantt"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="border border-border rounded-[6px] bg-card p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Visão temporal
                  </p>
                  <span className="text-[10px] text-muted-foreground">
                    {ganttItems.length} {ganttItems.length === 1 ? 'obra' : 'obras'}
                  </span>
                </div>
                <ClientMiniGantt items={ganttItems} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══ Filtros ═══ */}
        <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3">
          <div className={cn("relative w-full sm:max-w-xs transition-all duration-300", isSearchFocused ? "scale-[1.02] sm:scale-100 shadow-md sm:max-w-sm z-10" : "")}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar obra…"
              value={search}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onChange={e => setSearch(e.target.value)}
              className={cn("pl-9 h-12 md:h-10 text-[16px] md:text-[13px] bg-card border-border placeholder:text-muted-foreground rounded-[6px] transition-all duration-300", isSearchFocused ? "border-primary/50 ring-1 ring-primary/20" : "")}
            />
          </div>
          <div className="flex items-center overflow-x-auto hide-scrollbar gap-1 p-1 bg-muted/40 border border-border rounded-[6px] relative sm:w-max max-w-[100vw] snap-x h-12 md:h-10">
            {visibleTabs.map(t => {
              const isActive = tab === t.key;
              const isPendingHot = t.key === 'pending' && tabCounts[t.key] > 0;
              const isRiskHot = t.key === 'risk' && tabCounts[t.key] > 0;
              
              return (
                <button
                  key={t.key}
                  onClick={() => {
                    if (!isActive) {
                      hapticSelection();
                      setTab(t.key);
                    }
                  }}
                  className={cn(
                    "relative px-4 h-full text-[12px] rounded-md font-semibold transition-colors whitespace-nowrap active:scale-[0.97] flex items-center justify-center gap-2 isolate snap-start",
                    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                    (isPendingHot || isRiskHot) && !isActive ? "ring-1 ring-status-warning/30" : ""
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeFilterTab"
                      className="absolute inset-0 bg-card rounded-md shadow-sm border border-border/50 -z-10"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  {t.icon && <t.icon className={cn("h-3.5 w-3.5", (isPendingHot || isRiskHot) ? "text-status-warning" : "")} />}
                  {t.label}
                  <span className={cn(
                    "flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold transition-colors",
                    isActive ? "bg-muted/80 text-foreground" : 
                    (isPendingHot || isRiskHot) ? "bg-status-warning/20 text-status-warning" : "bg-muted/50 text-muted-foreground"
                  )}>
                    {tabCounts[t.key]}
                  </span>
                  {(isPendingHot || isRiskHot) && !isActive && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-status-warning rounded-full border-2 border-background animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-1 p-1 bg-muted/40 border border-border rounded-[6px] ml-auto shrink-0 relative isolate h-10">
            <motion.div
              layoutId="viewModeIndicator"
              className="absolute bg-card rounded-md shadow-sm border border-border/50 -z-10"
              initial={false}
              animate={{
                left: viewMode === 'grid' ? 4 : 40,
                width: 32,
                height: 32,
              }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
            <button
              onClick={() => {
                if (viewMode !== 'grid') {
                  hapticLight();
                  setViewMode('grid');
                }
              }}
              className={cn(
                "w-8 h-full rounded-md transition-colors flex items-center justify-center",
                viewMode === 'grid' ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (viewMode !== 'list') {
                  hapticLight();
                  setViewMode('list');
                }
              }}
              className={cn(
                "w-8 h-full rounded-md transition-colors flex items-center justify-center",
                viewMode === 'list' ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* ═══ Grid/List de obras ═══ */}
        <motion.div variants={fadeUp} layout>
          {filtered.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {viewMode === 'grid' ? (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="grid gap-4"
                  style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}
                >
                  <AnimatePresence>
                    {filtered.map((project, i) => (
                      <ClientProjectCompactCard key={project.id} project={project} index={i} />
                    ))}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-3"
                >
                  <AnimatePresence>
                    {filtered.map((project, i) => (
                      <ClientProjectListRow key={project.id} project={project} index={i} />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          ) : projects.length === 0 ? (
            <div className="border border-dashed border-border rounded-[6px] py-16 text-center">
              <Briefcase className="h-6 w-6 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">Nenhuma obra vinculada</p>
              <p className="text-xs text-muted-foreground max-w-[360px] mx-auto">
                As obras vinculadas à sua conta aparecerão aqui quando forem atribuídas pela equipe.
              </p>
            </div>
          ) : (
            <div className="border border-dashed border-border rounded-[6px] py-12 text-center">
              <p className="text-xs text-muted-foreground">
                Nenhuma obra encontrada para este filtro.
              </p>
            </div>
          )}
        </motion.div>
            </motion.div>
          </div>
        </PullToRefresh>
      </div>
    </div>
  );
};

export default ClientProjects;
