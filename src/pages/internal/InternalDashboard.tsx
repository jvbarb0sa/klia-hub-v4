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
  return (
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

  const today = useMemo(() => new Date(), []);
  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Gestor';

  const [attentionLimit, setAttentionLimit] = useState(5);
  const [projectsLimit, setProjectsLimit] = useState(6);
  const [updatesLimit, setUpdatesLimit] = useState(5);
  const [todayCallsLimit, setTodayCallsLimit] = useState(5);
  const [decisionsLimit, setDecisionsLimit] = useState(5);

  type AttentionItem = { label: string; context: string; href: string; type: 'critical' | 'high' | 'medium' | 'low'; category: string };

  const {
    activeProjects, riskProjects, pendingCosts, totalBudget, totalSpent,
    enrichedProjects, needsAttention, avgProgress, onTimeCount, belowExpected,
    todayCalls, upcomingCalls, attentionItems, overloadedMembers, unassignedStages,
    recentUpdates, projectMap, budgetPercent, progressInterpretation, budgetInterpretation,
    decisionItems, ganttItems, heatmapItems, hasLoadedAllStores
  } = useMemo(() => {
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
    
    (riskProjects || []).forEach(p => {
      attentionItems.push({ label: `${p.name} em risco crítico`, context: 'Intervenção imediata necessária', href: `/internal/projects/${p.id}`, type: 'critical', category: 'Projetos' });
    });

    (enrichedProjects || []).filter(p => p.daysLeft < 0).forEach(p => {
      if (!riskIds.has(p.id)) {
        attentionItems.push({ label: `${p.name} - prazo ultrapassado`, context: `${Math.abs(p.daysLeft)} dias de atraso`, href: `/internal/projects/${p.id}`, type: 'high', category: 'Prazos' });
      }
    });

    if ((pendingCosts || []).length > 0) {
      attentionItems.push({ label: `${(pendingCosts || []).length} custos aguardando aprovação`, context: formatCurrency((pendingCosts || []).reduce((s, c) => s + (c.amount || 0), 0)), href: '/internal/costs', type: 'medium', category: 'Financeiro' });
    }

    if ((pendingApprovalsCount || 0) > 0) {
      attentionItems.push({ label: `${pendingApprovalsCount || 0} aprovação(ões) pendente(s)`, context: 'Aguardando resposta do cliente', href: '/internal/projects', type: 'medium', category: 'Decisões' });
    }

    (enrichedProjects || []).filter(p => (p.stages || []).length === 0).forEach(p => {
      attentionItems.push({ label: `${p.name} sem etapas definidas`, context: 'Cronograma não configurado', href: `/internal/projects/${p.id}`, type: 'low', category: 'Setup' });
    });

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
  }, [projects, costs, updates, calls, teamMembers, today, pendingApprovalsCount, storeLoading]);

  if (storeLoading || !hasLoadedAllStores) {
    return <LoadingState variant="dashboard" audience="internal" />;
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
    <motion.div
      initial="hidden"
      animate="visible"
      variants={stagger}
      className="p-4 md:p-8 space-y-6 md:space-y-8 max-w-[1600px] mx-auto overflow-x-hidden md:overflow-x-visible pb-24 md:pb-8"
    >
      <div className="flex items-center justify-between gap-4 pb-1">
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
      </div>

      {/* ═══════════ 2. SMART KPI CARDS ═══════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
            interpretation={(riskProjects?.length || 0) === 0 ? 'Nenhuma obra' : 'Intervenção necessária'}
            interpretationTone={(riskProjects?.length || 0) === 0 ? 'positive' : 'warning'}
            href="/internal/projects"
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
      </div>

      {/* ═══════════ 2.5 ACTIVITY HEATMAP (12 meses) ═══════════ */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <ActivityHeatmap projects={projects} updates={updates} />
      </motion.div>

      {/* ═══════════ 3. TOP GRID: ATENÇÃO + HEATMAP + DIAGNÓSTICO ═══════════ */}
      <motion.div className="grid grid-cols-1 lg:grid-cols-3 gap-5" variants={stagger}>
        <motion.div variants={fadeUp} className="lg:col-span-2 space-y-5">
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
            <div className="divide-y divide-border">
              {attentionItems.slice(0, attentionLimit).map((item, i) => (
                <Link key={i} to={item.href} className="flex items-center justify-between px-5 py-3 hover:bg-muted/40 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn("h-1.5 w-1.5 rounded-full", item.type === 'critical' ? 'bg-status-risk' : item.type === 'high' ? 'bg-status-warning' : 'bg-muted-foreground/40')} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground truncate">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{item.context}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </Link>
              ))}
              {(attentionItems?.length || 0) > attentionLimit && (
                <button onClick={() => setAttentionLimit(l => l + 5)} className="w-full px-5 py-2.5 text-[11px] text-primary font-medium hover:bg-muted/40 text-left">
                  Ver mais {(attentionItems?.length || 0) - attentionLimit}
                </button>
              )}
              {(attentionItems?.length || 0) === 0 && (
                <div className="px-5 py-6 text-center">
                  <p className="text-[12px] text-muted-foreground">Tudo em dia!</p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SignalsCenter />
            <AIDiagnosticBlock />
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="space-y-5">
          <div className="rounded-[6px] border border-border bg-card overflow-hidden">
            <SectionHeader icon={GanttChart} title="Cronograma Recente" action={<Link to="/internal/timeline" className="text-[10px] font-semibold text-muted-foreground hover:text-foreground">Timeline</Link>} />
            <Separator />
            <div className="p-5">
              <MiniGantt items={ganttItems} />
            </div>
          </div>

          <div className="rounded-[6px] border border-border bg-card overflow-hidden">
            <SectionHeader icon={MapPin} title="Proximidade de Prazos" />
            <Separator />
            <div className="p-5">
              <DeadlineHeatmap items={heatmapItems} />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* ═══════════ 4. BOTTOM GRID: DECISIONS + TEAM ═══════════ */}
      <motion.div className="grid grid-cols-1 lg:grid-cols-3 gap-5" variants={stagger}>
        <motion.div variants={fadeUp} className="lg:col-span-2">
          <div className="rounded-[6px] border border-border bg-card overflow-hidden h-full">
            <SectionHeader icon={Brain} title="Decisões Pendentes" />
            <Separator />
            <PendingDecisions items={decisionItems} limit={decisionsLimit} setLimit={setDecisionsLimit} />
          </div>
        </motion.div>

        <motion.div variants={fadeUp}>
          <div className="rounded-[6px] border border-border bg-card overflow-hidden h-full">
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
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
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