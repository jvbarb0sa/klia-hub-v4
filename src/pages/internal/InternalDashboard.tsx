import { differenceInDays, format, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { lazy, Suspense, useMemo, useState } from 'react';
import { LoadingState } from '@/components/loading/LoadingState';

import { getProjectStages, getProjectSpent } from '@/stores/projectStore';
import { formatCurrency } from '@/lib/utils';
import { useProjectStore } from '@/stores/projectStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { getTeamMembers } from '@/stores/teamStore';
import { getClient } from '@/stores/clientStore';
import { getOperationalInsight } from '@/components/OperationalInsight';
import { EmptyState } from '@/components/EmptyState';
import { SmartKpiCard } from '@/components/dashboard/SmartKpiCard';
import { ProgressRing } from '@/components/dashboard/ProgressRing';
import { RadialGauge } from '@/components/dashboard/RadialGauge';
import { StageMiniBars } from '@/components/dashboard/StageMiniBars';
import { DeadlineHeatmap } from '@/components/dashboard/DeadlineHeatmap';
import { ActivityHeatmap } from '@/components/dashboard/ActivityHeatmap';
import { AIDiagnosticBlock } from '@/components/dashboard/AIDiagnosticBlock';
import { PendingDecisions, type DecisionItem } from '@/components/dashboard/PendingDecisions';
import { MiniGantt } from '@/components/dashboard/MiniGantt';
import { SignalsCenter } from '@/components/dashboard/SignalsCenter';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { usePresence } from '@/hooks/usePresence';
import { usePendingApprovalsCount } from '@/hooks/usePendingApprovalsCount';
import { relativeTime } from '@/lib/relativeTime';
import type { Project, Stage } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  ArrowRight, AlertTriangle, Calendar, ChevronRight, LayoutGrid,
  Activity, Users, DollarSign, TrendingUp, Target, Zap, CheckCircle2,
  Briefcase, Shield, Clock, Wallet, BarChart3,
  FileCheck, Brain, GanttChart, MapPin,
} from 'lucide-react';

/* Lazy: Leaflet (~83KB) só carrega quando o bloco do mapa entra em view. */
const ProjectMap = lazy(() =>
  import('@/components/ProjectMap').then(m => ({ default: m.ProjectMap }))
);

/* ── Motion variants ── */
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
};

type Priority = 'risk' | 'attention' | 'normal';

function getProjectPriority(project: Project, progress: number, stages: Stage[]): Priority {
  if (!project) return 'normal';
  if (project.status === 'risk') return 'risk';
  const deadline = project.deadline ? new Date(project.deadline) : null;
  if (deadline) {
    const daysLeft = differenceInDays(deadline, new Date());
    if (daysLeft < 0) return 'risk';
    if (daysLeft < 14) return 'attention';
  }
  const blocked = (stages || []).some(s => s?.status === 'blocked');
  if (blocked || project.status === 'cooling') return 'attention';
  return 'normal';
}

function getNextStep(project: Project, stages: Stage[], progress: number): string {
  if (!stages || stages.length === 0) return 'Definir etapas';
  if (progress === 0) return 'Iniciar primeira etapa';
  const blocked = stages.find(s => s?.status === 'blocked');
  if (blocked) return `Desbloquear: ${blocked.name}`;
  const inProg = stages.find(s => s?.status === 'in_progress');
  if (inProg) return `Avançar: ${inProg.name}`;
  if (progress === 100) return 'Finalizar projeto';
  const next = stages.find(s => s?.status === 'pending');
  if (next) return `Iniciar: ${next.name}`;
  return 'Revisar cronograma';
}

/* ── Priority Badge ── */
function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 'risk') {
    return <Badge variant="destructive" className="text-[9px] font-bold uppercase tracking-wider">Risco</Badge>;
  }
  if (priority === 'attention') {
    return <Badge className="text-[9px] font-bold uppercase tracking-wider bg-status-warning/10 text-status-warning border-status-warning/20 hover:bg-status-warning/15">Atenção</Badge>;
  }
  return <Badge variant="secondary" className="text-[9px] font-bold uppercase tracking-wider bg-status-success/10 text-status-success border-status-success/20">OK</Badge>;
}

/* ── Section Header ── */
function SectionHeader({ icon: Icon, title, action }: { icon: React.ElementType; title: string; action?: React.ReactNode }) {
  if (storeLoading || !hasLoadedAllStores) {
    return <LoadingState variant="dashboard" audience="internal" />;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={stagger}
      className="p-4 md:p-8 space-y-6 md:space-y-8 max-w-[1600px] mx-auto overflow-x-hidden md:overflow-x-visible pb-24 md:pb-8"
    >


    <div className="px-5 py-3.5 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
      </div>
      {action}
    </div>
  );
}

/* ── Main ── */
const InternalDashboard = () => {
  useChecklistStore();
  const navigate = useNavigate();
  const { projects, calls, costs, updates, loading: storeLoading } = useProjectStore();

  const { user, profile } = useAuth();
  const onlineUsers = usePresence(user?.id);
  const teamMembers = getTeamMembers();
  const pendingApprovalsCount = usePendingApprovalsCount();

  // Estabiliza `today` por sessão de render para não invalidar memos a cada paint.
  const today = useMemo(() => new Date(), []);
  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Gestor';

  // ── Limites de paginação client-side (incrementais) ──
  const [attentionLimit, setAttentionLimit] = useState(5);
  const [projectsLimit, setProjectsLimit] = useState(6);
  const [updatesLimit, setUpdatesLimit] = useState(5);
  const [todayCallsLimit, setTodayCallsLimit] = useState(5);
  const [decisionsLimit, setDecisionsLimit] = useState(5);

  type AttentionItem = { label: string; context: string; href: string; type: 'critical' | 'high' | 'medium' | 'low'; category: string };

  // ── Data calculations (memoizadas: re-rodam só quando store muda) ──
  const {
    activeProjects = [], riskProjects = [], pendingCosts = [], totalBudget = 0, totalSpent = 0,
    enrichedProjects = [], needsAttention = [], avgProgress = 0, onTimeCount = 0, belowExpected = 0,
    todayCalls = [], upcomingCalls = [], attentionItems = [], overloadedMembers = [], unassignedStages = [],
    recentUpdates = [], projectMap = new Map(), budgetPercent = 0, progressInterpretation = '', budgetInterpretation = '',
    decisionItems = [], ganttItems = [], heatmapItems = [], hasLoadedAllStores = false
  } = useMemo(() => {
    // Flag to check if critical stores are at least empty arrays (not null/undefined)
    const hasLoadedAllStores = !!projects && !!costs && !!updates && !!calls && !storeLoading;
    const activeProjects = (projects || []).filter(p => p.status === 'active' || p.status === 'risk');
    const riskProjects = (projects || []).filter(p => p.status === 'risk');
    const pendingCosts = (costs || []).filter(c => c.status === 'pending');
    const totalBudget = (projects || []).reduce((s, p) => s + (p.budget || 0), 0);
    const totalSpent = (projects || []).reduce((s, p) => s + getProjectSpent(p.id), 0);

    const enrichedProjects = (activeProjects || []).map(p => {
      const stages = getProjectStages(p.id) || [];
      const progress = getProjectProgressWithChecklist(p.id) || 0;
      const priority = getProjectPriority(p, progress, stages);
      const nextStep = getNextStep(p, stages, progress);
      const client = p.clientId ? getClient(p.clientId) : null;
      const daysLeft = p.deadline ? differenceInDays(new Date(p.deadline), today) : 0;
      const insight = getOperationalInsight(stages, progress, p);
      return { ...p, stages, progress, priority, nextStep, client, daysLeft, insight };
    }).sort((a, b) => {
      const order: Record<string, number> = { risk: 0, attention: 1, normal: 2 };
      const pA = order[a.priority] ?? 2;
      const pB = order[b.priority] ?? 2;
      return pA - pB;
    });

    const needsAttention = (enrichedProjects || []).filter(p => p.priority !== 'normal');
    const avgProgress = (activeProjects?.length || 0) > 0
      ? (enrichedProjects || []).reduce((s, p) => s + (p.progress || 0), 0) / (activeProjects?.length || 1)
      : 0;
    const onTimeCount = (enrichedProjects || []).filter(p => p.priority === 'normal').length;
    const belowExpected = (enrichedProjects || []).filter(p => p.priority === 'attention').length;

    const scheduledCalls = (calls || []).filter(c => c.status === 'scheduled');
    const todayCalls = scheduledCalls.filter(c => c.date && isToday(new Date(c.date)));
    const upcomingCalls = scheduledCalls
      .filter(c => c.date && !isToday(new Date(c.date)) && new Date(c.date) > today)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 3);

    const attentionItems: AttentionItem[] = [];
    const riskIds = new Set((riskProjects || []).map(r => r.id));
    
    // Nível: CRÍTICO (Ação imediata necessária)
    (riskProjects || []).forEach(p => {
      attentionItems.push({ label: `${p.name} em risco crítico`, context: 'Intervenção imediata necessária', href: `/internal/projects/${p.id}`, type: 'critical', category: 'Projetos' });
    });

    // Nível: ALTO (Atrasos e prazos estourados)
    (enrichedProjects || []).filter(p => p.daysLeft < 0).forEach(p => {
      if (!riskIds.has(p.id)) {
        attentionItems.push({ label: `${p.name} - prazo ultrapassado`, context: `${Math.abs(p.daysLeft)} dias de atraso`, href: `/internal/projects/${p.id}`, type: 'high', category: 'Prazos' });
      }
    });

    // Nível: MÉDIO (Financeiro e decisões)
    if ((pendingCosts || []).length > 0) {
      attentionItems.push({ label: `${(pendingCosts || []).length} custos aguardando aprovação`, context: formatCurrency((pendingCosts || []).reduce((s, c) => s + (c.amount || 0), 0)), href: '/internal/costs', type: 'medium', category: 'Financeiro' });
    }

    if ((pendingApprovalsCount || 0) > 0) {
      attentionItems.push({ label: `${pendingApprovalsCount || 0} aprovação(ões) pendente(s)`, context: 'Aguardando resposta do cliente', href: '/internal/projects', type: 'medium', category: 'Decisões' });
    }

    // Nível: BAIXO (Configuração e planejamento)
    (enrichedProjects || []).filter(p => (p.stages || []).length === 0).forEach(p => {
      attentionItems.push({ label: `${p.name} sem etapas definidas`, context: 'Cronograma não configurado', href: `/internal/projects/${p.id}`, type: 'low', category: 'Setup' });
    });

    // Ordenação final por severidade e depois por categoria
    attentionItems.sort((a, b) => {
      const severityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
      const sA = severityOrder[a.type] ?? 99;
      const sB = severityOrder[b.type] ?? 99;
      if (sA !== sB) return sA - sB;
      return a.category.localeCompare(b.category);
    });

    const stagesByLeader = new Map<string, number>();
    (enrichedProjects || []).forEach(p => {
      (p.stages || []).filter(s => s.status === 'in_progress').forEach(s => {
        if (s.leaderId) {
          stagesByLeader.set(s.leaderId, (stagesByLeader.get(s.leaderId) || 0) + 1);
        }
      });
    });
    const overloadedMembers = (teamMembers || []).filter(m => (stagesByLeader.get(m.id) || 0) > 3);
    const unassignedStages = (enrichedProjects || []).flatMap(p =>
      (p.stages || []).filter(s => s.status === 'in_progress' && !s.leaderId)
    );

    const recentUpdates = [...(updates || [])]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    const projectMap = new Map((projects || []).map(p => [p.id, p.name]));
    const budgetPercent = totalBudget > 0 ? Math.min(Math.round((totalSpent / totalBudget) * 100), 100) : 0;

    const progressInterpretation = avgProgress >= 60
      ? 'Acima do esperado'
      : avgProgress >= 30
      ? 'Dentro do planejado'
      : 'Abaixo do esperado';

    const budgetInterpretation = budgetPercent > 90
      ? 'Limite crítico atingido'
      : budgetPercent > 70
      ? 'Monitorar de perto'
      : 'Consumo sob controle';

    // Pré-slicar/ordenar dados pesados que ficam memoizados.
    const ganttItems = (enrichedProjects || []).slice(0, 6).map(p => ({
      id: p.id,
      name: p.name,
      startDate: p.startDate,
      deadline: p.deadline,
      progress: p.progress,
      status: p.status,
    }));

    const heatmapItems = (enrichedProjects || [])
      .map(p => ({
        id: p.id,
        name: p.name,
        deadline: p.deadline,
        progress: p.progress,
        daysLeft: p.daysLeft,
      }))
      .sort((a, b) => (a.daysLeft || 0) - (b.daysLeft || 0))
      .slice(0, 6);

    // Decisões pendentes consolidadas (eram calculadas 2× no JSX).
    const decisionItems: DecisionItem[] = [];
    if ((pendingApprovalsCount || 0) > 0) {
      decisionItems.push({ type: 'approval', label: `${pendingApprovalsCount || 0} aprovação(ões) pendente(s)`, context: 'Aguardando resposta do cliente', href: '/internal/projects' });
    }
    if ((pendingCosts || []).length > 0) {
      decisionItems.push({ type: 'cost', label: `${(pendingCosts || []).length} custos pendentes`, context: formatCurrency((pendingCosts || []).reduce((s, c) => s + (c.amount || 0), 0)), href: '/internal/costs' });
    }
    (enrichedProjects || []).forEach(p => {
      (p.stages || []).filter(s => s.status === 'blocked').forEach(s => {
        decisionItems.push({ type: 'blocked', label: `${s.name} bloqueada`, context: p.name, href: `/internal/projects/${p.id}` });
      });
    });

    return {
      activeProjects, riskProjects, pendingCosts, totalBudget, totalSpent,
      enrichedProjects, needsAttention, avgProgress, onTimeCount, belowExpected,
      todayCalls, upcomingCalls, attentionItems, overloadedMembers, unassignedStages,
      recentUpdates, projectMap, budgetPercent, progressInterpretation, budgetInterpretation,
      decisionItems, ganttItems, heatmapItems, hasLoadedAllStores
    };
  }, [projects, costs, updates, calls, teamMembers, today, pendingApprovalsCount]);

  if (!hasLoadedAllStores) {
    return (
      <div className="p-7 flex flex-col items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mb-4" />
        <p className="text-sm text-muted-foreground italic">Iniciando motor operacional...</p>
      </div>
    );
  }

  if (!projects || projects.length === 0) {
    return (
      <div className="p-7">
        <EmptyState
          icon={LayoutGrid}
          title="Nenhum projeto ainda"
          description="Comece criando seu primeiro projeto para visualizar o dashboard."
          actionLabel="Criar primeiro projeto"
          onAction={() => navigate('/internal/projects')}
        />
      </div>
    );
  }

  return (
    <div className="p-5 md:p-7 space-y-7 md:space-y-5">

      {/* ═══════════ 1. CONTEXT STRIP ═══════════ */}
      <motion.div
        className="flex items-center justify-between gap-4 pb-1"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">
            Painel operacional
          </h1>
          <p className="text-[12px] text-muted-foreground mt-0.5 truncate">
            {firstName} · {format(today, "EEEE, dd 'de' MMMM", { locale: ptBR })} · {(activeProjects?.length || 0)} obra{(activeProjects?.length || 0) !== 1 ? 's' : ''} ativa{(activeProjects?.length || 0) !== 1 ? 's' : ''}
            {(needsAttention?.length || 0) > 0 && ` · ${(needsAttention?.length || 0)} exige${(needsAttention?.length || 0) > 1 ? 'm' : ''} atenção`}
          </p>
        </div>
        <div className="hidden md:flex items-center gap-3 text-[11px] text-muted-foreground font-mono-data shrink-0">
          {onlineUsers && onlineUsers.size > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
              <span className="text-foreground font-semibold">{onlineUsers.size}</span> online
            </span>
          )}
          {(todayCalls?.length || 0) > 0 && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3 w-3" />
              <span className="text-foreground font-semibold">{(todayCalls?.length || 0)}</span> hoje
            </span>
          )}
        </div>
      </motion.div>

      {/* ═══════════ 2. SMART KPI CARDS ═══════════ */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={fadeUp}>
          <SmartKpiCard
            label="Obras Ativas"
            value={String(activeProjects?.length || 0)}
            rawValue={activeProjects?.length || 0}
            interpretation={onTimeCount === (activeProjects.length || 0) ? 'Todas no prazo' : `${onTimeCount} no prazo`}
            interpretationTone={onTimeCount === (activeProjects.length || 0) ? 'positive' : 'neutral'}
            href="/internal/projects"
            icon={<Briefcase />}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <SmartKpiCard
            label="Em Risco"
            value={String(riskProjects?.length || 0)}
            rawValue={riskProjects?.length || 0}
            interpretation={(riskProjects?.length || 0) === 0 ? 'Nenhuma obra crítica' : 'Requer ação imediata'}
            interpretationTone={(riskProjects?.length || 0) === 0 ? 'positive' : 'warning'}
            alert={(riskProjects?.length || 0) > 0}
            icon={<Shield />}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <SmartKpiCard
            label="Progresso Médio"
            value={`${Math.round(avgProgress)}%`}
            rawValue={Math.round(avgProgress)}
            suffix="%"
            interpretation={progressInterpretation}
            interpretationTone={avgProgress >= 50 ? 'positive' : avgProgress > 0 ? 'neutral' : 'warning'}
            icon={<BarChart3 />}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <SmartKpiCard
            label="Orçamento"
            value={`${budgetPercent}%`}
            rawValue={budgetPercent}
            suffix="%"
            interpretation={budgetInterpretation}
            interpretationTone={budgetPercent > 90 ? 'warning' : 'positive'}
            href="/internal/costs"
            icon={<Wallet />}
          />
        </motion.div>
      </motion.div>

      {/* ═══════════ 2.5 ACTIVITY HEATMAP (12 meses) ═══════════ */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <ActivityHeatmap projects={projects} updates={updates} />
      </motion.div>

      {/* ═══════════ 3. ATTENTION TODAY ═══════════ */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        {(attentionItems?.length || 0) > 0 ? (
          <div className="rounded-[6px] border border-border bg-card overflow-hidden">
            <SectionHeader
              icon={Zap}
              title="Atenção Hoje"
              action={
                <Badge variant="outline" className="text-[10px] font-semibold tabular-nums">
                  {(attentionItems?.length || 0)} {(attentionItems?.length || 0) === 1 ? 'item' : 'itens'}
                </Badge>
              }
            />
            <Separator />
            <div>
              {Object.entries(
                (attentionItems || []).slice(0, attentionLimit).reduce((acc, item) => {
                  const cat = item.category || 'Outros';
                  if (!acc[cat]) acc[cat] = [];
                  acc[cat].push(item);
                  return acc;
                }, {} as Record<string, AttentionItem[]>)
              ).map(([category, items]) => (
                <div key={category}>
                  <div className="bg-muted/30 px-5 py-1.5 border-b border-border/40">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                      {category}
                    </span>
                  </div>
                  {(items as AttentionItem[]).map((item, i) => (
                    <Link
                      key={`${category}-${i}`}
                      to={item.href}
                      className={`group flex items-center gap-3.5 px-5 py-3 hover:bg-accent/50 active:scale-[0.998] transition-all border-b border-border/40 last:border-b-0 ${
                        item.type === 'critical' ? 'bg-destructive/5' : ''
                      }`}
                    >
                      <div className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${
                        item.type === 'critical' ? 'bg-destructive animate-pulse' : 
                        item.type === 'high' ? 'bg-status-warning' : 
                        item.type === 'medium' ? 'bg-blue-500' : 
                        'bg-slate-400'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-[13px] font-semibold truncate ${
                            item.type === 'critical' ? 'text-destructive' : 'text-foreground'
                          }`}>
                            {item.label}
                          </p>
                          <Badge 
                            variant="outline" 
                            className={`text-[8px] h-3.5 px-1 uppercase tracking-tighter ${
                              item.type === 'critical' ? 'border-destructive/30 text-destructive bg-destructive/5' :
                              item.type === 'high' ? 'border-status-warning/30 text-status-warning bg-status-warning/5' :
                              item.type === 'medium' ? 'border-blue-500/30 text-blue-500 bg-blue-500/5' :
                              'border-slate-400/30 text-slate-400'
                            }`}
                          >
                            {item.type === 'critical' ? 'Crítico' : 
                             item.type === 'high' ? 'Alto' : 
                             item.type === 'medium' ? 'Médio' : 'Baixo'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{item.context}</p>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                    </Link>
                  ))}
                </div>
              ))}
              {(attentionItems?.length || 0) > attentionLimit && (
                <button
                  type="button"
                  onClick={() => setAttentionLimit(l => l + 5)}
                  className="w-full px-5 py-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/40 transition-colors border-t border-border/40"
                >
                  Mostrar mais (+{Math.min(5, (attentionItems?.length || 0) - attentionLimit)})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-[6px] border border-border bg-card">
            <CheckCircle2 className="h-3.5 w-3.5 text-status-success shrink-0" />
            <p className="text-[12px] text-muted-foreground flex-1">
              Sem pendências críticas no momento.
            </p>
          </div>
        )}
      </motion.div>

      {/* ═══════════ 4. OBRAS QUE EXIGEM AÇÃO ═══════════ */}
      <motion.div
        className="rounded-[6px] border border-border bg-card overflow-hidden"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <SectionHeader
          icon={Target}
          title="Obras que Exigem Ação"
          action={
            <Link
              to="/internal/projects"
              className="text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group"
            >
              Todos os projetos
              <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          }
        />
        <Separator />
        <motion.div variants={stagger} initial="hidden" animate="visible">
          {(enrichedProjects || []).slice(0, projectsLimit).map((p) => {
            const ringColor = p.priority === 'risk'
              ? 'hsl(var(--destructive))'
              : p.priority === 'attention'
              ? 'hsl(var(--status-warning))'
              : 'hsl(var(--status-success))';

            return (
              <motion.div key={p.id} variants={fadeUp}>
                <Link
                  to={`/internal/projects/${p.id}`}
                  className="group flex items-center gap-3.5 md:gap-4 px-4 md:px-5 py-4 md:py-4 hover:bg-accent/40 active:bg-accent/60 md:active:scale-[0.998] transition-all border-b border-border/30 last:border-b-0"
                >
                  {/* Progress ring */}
                  <ProgressRing value={p.progress} color={ringColor} />

                  {/* Name + Client + Insight + Stage bars */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
                      <p className="text-[14px] md:text-[13px] font-semibold text-foreground truncate leading-tight">{p.name}</p>
                      <PriorityBadge priority={p.priority} />
                    </div>
                    <p className="text-[12px] md:text-[11px] text-muted-foreground truncate mt-1 md:mt-0.5">{p.client?.company}</p>
                    {p.insight && (
                      <p className={`text-[12px] md:text-[10px] font-medium mt-1 md:mt-0.5 leading-snug ${
                        p.insight.tone === 'warning' ? 'text-status-warning'
                        : p.insight.tone === 'positive' ? 'text-status-success'
                        : 'text-muted-foreground'
                      }`}>
                        {p.insight.text}
                      </p>
                    )}
                    <StageMiniBars stages={p.stages} className="mt-2.5 md:mt-2 max-w-[220px]" />
                  </div>

                  {/* Next step */}
                  <div className="hidden lg:block min-w-0 max-w-[180px]">
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wider font-bold">Próximo</p>
                    <p className="text-[11px] text-foreground font-medium truncate mt-0.5">{p.nextStep}</p>
                  </div>

                  {/* Deadline */}
                  <div className="hidden xl:flex items-center gap-1.5 shrink-0">
                    <Clock className="h-3 w-3 text-muted-foreground/40" />
                    <span className={`text-[11px] font-semibold tabular-nums ${
                      p.daysLeft < 0 ? 'text-destructive' : p.daysLeft < 14 ? 'text-status-warning' : 'text-muted-foreground'
                    }`}>
                      {p.daysLeft < 0 ? `${Math.abs(p.daysLeft)}d atraso` : `${p.daysLeft}d`}
                    </span>
                  </div>

                  <ArrowRight className="hidden md:block h-3.5 w-3.5 text-muted-foreground/20 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              </motion.div>
            );
          })}
          {(enrichedProjects || []).length > projectsLimit && (
            <button
              type="button"
              onClick={() => setProjectsLimit(l => l + 6)}
              className="w-full px-5 py-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/40 transition-colors border-t border-border/30"
            >
              Mostrar mais (+{Math.min(6, (enrichedProjects || []).length - projectsLimit)})
            </button>
          )}
        </motion.div>
      </motion.div>

      {/* ═══════════ 5. DECISÃO + DIAGNÓSTICO + PRAZOS ═══════════ */}
      {/* ═══════════ CENTRAL DE SINAIS ═══════════ */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <SignalsCenter />
      </motion.div>

      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {/* ── DEADLINE HEATMAP ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden"
          variants={fadeUp}
        >
          <SectionHeader
            icon={Clock}
            title="Prazos Críticos"
            action={
              <Link to="/internal/projects" className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group">
                Ver todos <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            }
          />
          <Separator />
          <div className="px-4 py-3">
            <DeadlineHeatmap items={heatmapItems} />
          </div>
        </motion.div>

        {/* ── AI DIAGNOSTIC ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden"
          variants={fadeUp}
        >
          <SectionHeader
            icon={Brain}
            title="Diagnóstico do Dia"
            action={
              <Badge variant="outline" className="text-[9px] font-semibold text-muted-foreground">
                Auto
              </Badge>
            }
          />
          <Separator />
          <div className="px-4 py-3">
            <AIDiagnosticBlock
              projects={activeProjects}
              stages={(activeProjects || []).flatMap(p => getProjectStages(p.id) || [])}
              avgProgress={avgProgress}
              totalBudget={totalBudget}
              totalSpent={totalSpent}
            />
          </div>
        </motion.div>

        {/* ── PENDING DECISIONS ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden lg:col-span-2"
          variants={fadeUp}
        >
          <SectionHeader
            icon={FileCheck}
            title="Decisões Pendentes"
            action={
              <Badge variant="outline" className="text-[10px] font-semibold tabular-nums">
                {decisionItems.length}
              </Badge>
            }
          />
          <Separator />
          <div className="px-4 py-2">
            <PendingDecisions items={decisionItems.slice(0, decisionsLimit)} />
            {decisionItems.length > decisionsLimit && (
              <button
                type="button"
                onClick={() => setDecisionsLimit(l => l + 5)}
                className="w-full px-1 py-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                Mostrar mais (+{Math.min(5, decisionItems.length - decisionsLimit)})
              </button>
            )}
            {(pendingApprovalsCount || 0) === 0 && (pendingCosts || []).length === 0 && (
              <div className="py-4 text-center">
                <CheckCircle2 className="h-5 w-5 text-status-success/40 mx-auto mb-1.5" />
                <p className="text-[11px] text-muted-foreground">Nenhuma decisão pendente</p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* ═══════════ MINI-GANTT ═══════════ */}
      <motion.div
        className="rounded-[6px] border border-border bg-card overflow-hidden"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <SectionHeader
          icon={GanttChart}
          title="Cronograma das Obras"
          action={
            <Link to="/internal/projects" className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group">
              Ver Gantt <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          }
        />
        <Separator />
        <div className="px-5 py-4 pb-6">
          <MiniGantt items={ganttItems} />
        </div>
      </motion.div>

      {/* ═══════════ MAPA DAS OBRAS ═══════════ */}
      <motion.div
        className="rounded-[6px] border border-border bg-card overflow-hidden"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <SectionHeader
          icon={MapPin}
          title="Localização das Obras"
          action={
            <Badge variant="outline" className="text-[10px] font-semibold tabular-nums">
              {(projects || []).filter(p => p.latitude != null).length} localizadas
            </Badge>
          }
        />
        <Separator />
        <div className="p-0">
          <Suspense fallback={<div className="h-[340px] w-full bg-muted/30" aria-hidden />}>
            <ProjectMap
              projects={projects}
              height={340}
              onProjectClick={(id) => navigate(`/internal/projects/${id}`)}
            />
          </Suspense>
        </div>
      </motion.div>

      {/* ═══════════ GRID: Financial + Agenda ═══════════ */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {/* ── FINANCIAL COMMAND ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden"
          variants={fadeUp}
        >
          <SectionHeader
            icon={DollarSign}
            title="Resumo Financeiro"
            action={
              <Link to="/internal/costs" className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group">
                Detalhes <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            }
          />
          <Separator />
          <div className="px-5 py-5">
            <div className="flex items-center gap-5">
              <RadialGauge
                value={budgetPercent}
                size={90}
                strokeWidth={7}
                tone={budgetPercent > 90 ? 'danger' : budgetPercent > 70 ? 'warning' : 'default'}
              />
              <div className="flex-1 space-y-2.5">
                <div>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Orçamento total</p>
                  <p className="text-[15px] font-bold tabular-nums text-foreground mt-0.5">{formatCurrency(totalBudget)}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Realizado</p>
                  <p className={`text-[15px] font-bold tabular-nums mt-0.5 ${totalSpent > totalBudget ? 'text-destructive' : 'text-foreground'}`}>
                    {formatCurrency(totalSpent)}
                  </p>
                </div>
              </div>
            </div>

            {pendingCosts.length > 0 && (
              <Link
                to="/internal/costs"
                className="block rounded-[6px] border border-status-warning/20 bg-status-warning/5 px-3 py-2.5 mt-4 hover:bg-status-warning/10 active:scale-[0.985] transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-status-warning">
                      {(pendingCosts || []).length} custos pendentes
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {formatCurrency((pendingCosts || []).reduce((s, c) => s + (c.amount || 0), 0))}
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-status-warning">
                    Aprovar →
                  </span>
                </div>
              </Link>
            )}
          </div>
        </motion.div>

        {/* ── AGENDA + ACTIVITY ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Agenda */}
          <motion.div
            className="rounded-[6px] border border-border bg-card overflow-hidden"
            variants={fadeUp}
          >
            <SectionHeader icon={Calendar} title="Agenda" />
            <Separator />
            <div className="px-5 py-3 space-y-2.5">
              {(todayCalls?.length || 0) > 0 && (
                <div>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mb-1.5">Hoje</p>
                  {(todayCalls || []).slice(0, todayCallsLimit).map(c => (
                    <div key={c.id} className="flex items-center gap-2.5 py-1.5">
                      <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      </div>
                      <p className="text-[12px] font-medium text-foreground truncate flex-1">{c.title}</p>
                      <Badge variant="outline" className="text-[10px] tabular-nums px-1.5 py-0">
                        {c.date ? format(new Date(c.date), 'HH:mm') : '--:--'}
                      </Badge>
                    </div>
                  ))}
                  {(todayCalls?.length || 0) > todayCallsLimit && (
                    <button
                      type="button"
                      onClick={() => setTodayCallsLimit(l => l + 5)}
                      className="w-full mt-1 py-1 text-[10.5px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Mostrar mais (+{Math.min(5, (todayCalls?.length || 0) - todayCallsLimit)})
                    </button>
                  )}
                </div>
              )}
              {(upcomingCalls?.length || 0) > 0 && (
                <div>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mb-1.5">Próximos</p>
                  {(upcomingCalls || []).map(c => (
                    <div key={c.id} className="flex items-center gap-2.5 py-1.5">
                      <div className="h-6 w-6 rounded-md bg-secondary flex items-center justify-center shrink-0">
                        <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30" />
                      </div>
                      <p className="text-[12px] text-foreground truncate flex-1">{c.title}</p>
                      <Badge variant="outline" className="text-[10px] tabular-nums px-1.5 py-0">
                        {c.date ? format(new Date(c.date), "dd MMM", { locale: ptBR }) : '---'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              {(todayCalls?.length || 0) === 0 && (upcomingCalls?.length || 0) === 0 && (
                <div className="py-6 text-center">
                  <Calendar className="h-5 w-5 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-[12px] text-muted-foreground">Nenhum compromisso</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            className="rounded-[6px] border border-border bg-card overflow-hidden"
            variants={fadeUp}
          >
            <SectionHeader
              icon={Activity}
              title="Atividade Recente"
              action={
                <Link
                  to="/internal/timeline"
                  className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group"
                >
                  Tudo <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              }
            />
            <Separator />
            <div>
              {(recentUpdates?.length || 0) === 0 ? (
                <div className="px-5 py-6 text-center">
                  <Activity className="h-5 w-5 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-[12px] text-muted-foreground">Nenhuma atividade</p>
                </div>
              ) : (
                <div>
                  {(recentUpdates || []).slice(0, updatesLimit).map((u, i) => (
                    <div
                      key={u.id}
                      className={`flex items-start gap-3 px-5 py-2.5 ${i < Math.min((recentUpdates?.length || 0), updatesLimit) - 1 ? 'border-b border-border/30' : ''}`}
                    >
                      <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-medium text-foreground truncate">{u.title}</p>
                        <p className="text-[10.5px] text-muted-foreground mt-0.5">
                          {projectMap.get(u.projectId) || 'Projeto'}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-[9px] tabular-nums px-1.5 py-0 shrink-0 mt-0.5">
                        {relativeTime(u.createdAt)}
                      </Badge>
                    </div>
                  ))}
                  {(recentUpdates?.length || 0) > updatesLimit && (
                    <button
                      type="button"
                      onClick={() => setUpdatesLimit(l => l + 5)}
                      className="w-full px-5 py-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/40 transition-colors border-t border-border/30"
                    >
                      Mostrar mais (+{Math.min(5, recentUpdates.length - updatesLimit)})
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* ═══════════ GRID: Health + Team ═══════════ */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {/* ── OPERATIONS HEALTH ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden"
          variants={fadeUp}
        >
          <SectionHeader icon={TrendingUp} title="Saúde Operacional" />
          <Separator />
          <div className="px-5 py-4 space-y-1">
            <HealthMetric label="Obras ativas" value={String(activeProjects?.length || 0)} icon={<Briefcase className="h-3 w-3" />} />
            <HealthMetric label="No prazo" value={String(onTimeCount || 0)} tone="positive" icon={<CheckCircle2 className="h-3 w-3" />} />
            <HealthMetric label="Atenção" value={String(belowExpected || 0)} tone={(belowExpected || 0) > 0 ? 'warning' : 'positive'} icon={<AlertTriangle className="h-3 w-3" />} />
            <HealthMetric label="Em risco" value={String(riskProjects?.length || 0)} tone={(riskProjects?.length || 0) > 0 ? 'risk' : 'positive'} icon={<Shield className="h-3 w-3" />} />
            <HealthMetric label="Progresso médio" value={`${Math.round(avgProgress || 0)}%`} icon={<BarChart3 className="h-3 w-3" />} />
            {(pendingCosts?.length || 0) > 0 && (
              <HealthMetric label="Bloqueio financeiro" value={`${(pendingCosts?.length || 0)} pendentes`} tone="warning" icon={<Wallet className="h-3 w-3" />} />
            )}
          </div>
        </motion.div>

        {/* ── TEAM & LOAD ── */}
        <motion.div
          className="rounded-[6px] border border-border bg-card overflow-hidden"
          variants={fadeUp}
        >
          <SectionHeader
            icon={Users}
            title="Equipe"
            action={
              <Link to="/internal/team" className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group">
                Gerenciar <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            }
          />
          <Separator />
          <div className="px-5 py-4 space-y-1">
            <HealthMetric label="Profissionais cadastrados" value={String(teamMembers?.length || 0)} icon={<Users className="h-3 w-3" />} />
            <HealthMetric label="Online agora" value={String(onlineUsers?.size || 0)} tone="positive" icon={<Activity className="h-3 w-3" />} />
            {(overloadedMembers?.length || 0) > 0 && (
              <HealthMetric label="Sobrecarga" value={`${(overloadedMembers?.length || 0)} membros`} tone="warning" icon={<AlertTriangle className="h-3 w-3" />} />
            )}
            {(unassignedStages?.length || 0) > 0 && (
              <HealthMetric label="Etapas sem líder" value={String((unassignedStages?.length || 0))} tone="risk" icon={<Target className="h-3 w-3" />} />
            )}
            {(overloadedMembers?.length || 0) === 0 && (unassignedStages?.length || 0) === 0 && (
              <div className="flex items-center gap-2 pt-2">
                <div className="h-6 w-6 rounded-md bg-status-success/10 flex items-center justify-center">
                  <CheckCircle2 className="h-3 w-3 text-status-success" />
                </div>
                <p className="text-[11px] text-muted-foreground font-medium">Sem alertas de carga</p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

/* ── Health Metric Row ── */
function HealthMetric({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone?: 'positive' | 'warning' | 'risk';
  icon?: React.ReactNode;
}) {
  const toneConfig = {
    risk: { badge: 'bg-destructive/10 text-destructive border-destructive/20', iconColor: 'text-destructive' },
    warning: { badge: 'bg-status-warning/10 text-status-warning border-status-warning/20', iconColor: 'text-status-warning' },
    positive: { badge: 'bg-status-success/10 text-status-success border-status-success/20', iconColor: 'text-status-success' },
  };

  const config = tone ? toneConfig[tone] : null;

  return (
    <div className="flex items-center justify-between py-1.5 group">
      <div className="flex items-center gap-2.5">
        {icon && (
          <div className={`text-muted-foreground/40 ${config ? config.iconColor : ''}`}>
            {icon}
          </div>
        )}
        <p className="text-[11.5px] text-muted-foreground group-hover:text-foreground transition-colors">{label}</p>
      </div>
      {config ? (
        <Badge className={`text-[10px] font-semibold tabular-nums px-1.5 py-0 ${config.badge}`}>
          {value}
        </Badge>
      ) : (
        <span className="text-[12px] font-semibold tabular-nums text-foreground">{value}</span>
      )}
    </div>
  );
}

export default InternalDashboard;
