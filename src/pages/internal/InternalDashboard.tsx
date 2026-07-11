import { differenceInDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingState } from '@/components/loading/LoadingState';
import { useProjectStore, getProjectStages } from '@/stores/projectStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { useAuth } from '@/components/AuthProvider';
import { usePresence } from '@/hooks/usePresence';
import { useOperationalSignals } from '@/hooks/useOperationalSignals';
import { usePendingApprovalsCount } from '@/hooks/usePendingApprovalsCount';
import { EmptyState } from '@/components/EmptyState';
import { CommandStrip, type CommandKpi } from '@/components/dashboard/CommandStrip';
import { CriticalMissions } from '@/components/dashboard/CriticalMissions';
import { ActiveBottlenecks } from '@/components/dashboard/ActiveBottlenecks';
import { PendingDecisions } from '@/components/dashboard/PendingDecisions';
import { InternalActivityFeed } from '@/components/dashboard/InternalActivityFeed';
import { FinancialChart } from '@/components/dashboard/FinancialChart';
import { DeadlineHeatmap, type DeadlineItem } from '@/components/dashboard/DeadlineHeatmap';
import { LayoutGrid, AlertTriangle, ClipboardCheck, Clock, Zap, ShieldCheck } from 'lucide-react';

const InternalDashboard = () => {
  useChecklistStore();
  const navigate = useNavigate();
  const { projects, costs, updates, calls, loading: storeLoading } = useProjectStore();
  const { user, profile } = useAuth();
  const onlineUsers = usePresence(user?.id);
  const signals = useOperationalSignals();
  const pendingApprovalsCount = usePendingApprovalsCount();

  const today = useMemo(() => new Date(), []);
  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Gestor';
  const onlineCount = onlineUsers.size;

  const data = useMemo(() => {
    const hasLoadedAllStores = !!projects && !!costs && !!updates && !!calls && !storeLoading;
    if (!hasLoadedAllStores) return { hasLoadedAllStores: false };

    const activeProjects = projects.filter(p => p.status === 'active' || p.status === 'risk');
    const riskProjects = projects.filter(p => p.status === 'risk');
    
    const overdueSignals = signals.filter(s => s.id.startsWith('overdue'));
    const overdueCount = overdueSignals.length;
    const totalActiveProjects = activeProjects.length;

    // Command Strip Items — com contexto real
    const kpis: CommandKpi[] = [
      {
        label: 'Obras em Risco',
        value: riskProjects.length,
        description: riskProjects.length === 0
          ? `${totalActiveProjects} obra${totalActiveProjects !== 1 ? 's' : ''} ativa${totalActiveProjects !== 1 ? 's' : ''} em andamento`
          : `De ${totalActiveProjects} ativa${totalActiveProjects !== 1 ? 's' : ''} — requer atenção imediata`,
        badge: riskProjects.length > 0 ? 'Ação necessária' : 'Tudo sob controle',
        tone: riskProjects.length > 0 ? 'critical' : 'positive',
        icon: riskProjects.length > 0 ? AlertTriangle : ShieldCheck,
        href: '/internal/projects',
      },
      {
        label: 'Decisões Pendentes',
        value: pendingApprovalsCount,
        description: pendingApprovalsCount === 0
          ? 'Nenhuma aprovação aguardando cliente'
          : `${pendingApprovalsCount} aprovação${pendingApprovalsCount !== 1 ? 'ões' : ''} aguardando resposta do cliente`,
        badge: pendingApprovalsCount > 0 ? 'Aguardando cliente' : 'Sem pendências',
        tone: pendingApprovalsCount > 0 ? 'attention' : 'default',
        icon: ClipboardCheck,
        href: '/internal/projects',
      },
      {
        label: 'Vencidos',
        value: overdueCount,
        description: overdueCount === 0
          ? 'Nenhuma parcela ou etapa vencida'
          : `${overdueCount} item${overdueCount !== 1 ? 'ns' : ''} com prazo expirado — impacto no cronograma`,
        badge: overdueCount > 0 ? 'Prazo expirado' : 'Em dia',
        tone: overdueCount > 0 ? 'critical' : 'positive',
        icon: Clock,
      },
      {
        label: 'Sinais de Atenção',
        value: signals.length,
        description: signals.length === 0
          ? 'Operação saudável, sem alertas ativos'
          : `${signals.length} alerta${signals.length !== 1 ? 's' : ''} operacional${signals.length !== 1 ? 'is' : ''} detectado${signals.length !== 1 ? 's' : ''}`,
        badge: signals.length > 3 ? 'Alta atividade' : signals.length > 0 ? 'Monitorar' : 'Normal',
        tone: signals.length > 3 ? 'critical' : signals.length > 0 ? 'attention' : 'positive',
        icon: Zap,
        href: '/internal/signals',
      },
    ];

    // Bottlenecks data
    const bottlenecks = activeProjects.map(p => {
      const stages = getProjectStages(p.id) || [];
      const blocked = stages.find(s => s.status === 'blocked');
      const daysLeft = p.deadline ? differenceInDays(new Date(p.deadline), today) : 0;
      return {
        id: p.id,
        name: p.name,
        priority: p.status === 'risk' ? 'Crítico' : daysLeft < 7 ? 'Atenção' : 'Normal',
        blockedStage: blocked?.name
      };
    }).filter(p => p.priority !== 'Normal' || p.blockedStage).slice(0, 5);

    // Decision items for refined PendingDecisions
    const decisionItems = signals
      .filter(s => s.category === 'approvals')
      .map(s => ({
        type: 'approval' as const,
        label: s.title,
        context: s.impact,
        href: s.href
      }));

    // Orçamento somado das obras ativas — base do gráfico "orçado vs. realizado".
    const totalBudget = activeProjects.reduce((sum, p) => sum + (p.budget ?? 0), 0);

    // Prazos das obras ativas, do mais urgente ao mais folgado.
    const deadlineItems: DeadlineItem[] = activeProjects
      .filter(p => p.deadline)
      .map(p => ({
        id: p.id,
        name: p.name,
        deadline: p.deadline,
        progress: getProjectProgressWithChecklist(p.id),
      }));

    return {
      hasLoadedAllStores: true,
      activeProjects,
      kpis,
      bottlenecks,
      decisionItems,
      totalBudget,
      deadlineItems,
    };
  }, [projects, costs, updates, calls, storeLoading, signals, pendingApprovalsCount, today]);

  if (storeLoading || !data.hasLoadedAllStores) {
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
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-8 pt-6 pb-5 border-b border-border bg-card">
        <header className="flex flex-col gap-1.5">
          <h1 className="t-hero font-semibold text-foreground">Olá, {firstName}</h1>
          <p className="section-label text-muted-foreground flex items-center gap-2">
            <span>{format(today, "EEEE, dd 'de' MMMM", { locale: ptBR })}</span>
            {onlineCount > 0 && (
              <>
                <span aria-hidden className="text-border">·</span>
                <span>
                  <span className="font-mono-data">{onlineCount}</span> online
                </span>
              </>
            )}
          </p>
        </header>
      </div>

      <div className="flex-1 flex flex-col min-h-0 px-4 md:px-8 py-5 space-y-8 pb-24 md:pb-8 overflow-y-auto">

      {/* 1. Command Strip */}
      <CommandStrip items={data.kpis} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Operations */}
        <div className="lg:col-span-8 space-y-8">
          {/* 2. Missões Críticas */}
          <CriticalMissions missions={signals} />

          {/* 3. Gargalos Ativos */}
          <ActiveBottlenecks bottlenecks={data.bottlenecks} />

          {/* 4. Evolução financeira — orçado vs. realizado.
              `costs` já vinha do store e era descartado; agora é exibido. */}
          <FinancialChart
            costs={costs}
            totalBudget={data.totalBudget ?? 0}
            projects={data.activeProjects ?? []}
          />
        </div>

        {/* Right Column: Context & History */}
        <div className="lg:col-span-4 space-y-8">
          {/* 4. Pendências de Decisão */}
          <section className="space-y-3">
            <div className="flex flex-col gap-0.5 ml-1">
              <h3 className="section-label">Aprovações Paradas</h3>
              <span className="text-[10px] text-muted-foreground font-medium">há 3 dias ou mais</span>
            </div>
            <div className="panel p-4">
              <PendingDecisions items={data.decisionItems} />
            </div>
          </section>

          {/* 5. Prazos das obras ativas, do mais urgente ao mais folgado */}
          <section className="space-y-3">
            <h3 className="section-label ml-1">Prazos</h3>
            <div className="panel p-4">
              <DeadlineHeatmap items={data.deadlineItems ?? []} />
            </div>
          </section>

          {/* 6. Atividade recente cross-projeto */}
          <InternalActivityFeed updates={updates} projects={projects} />
        </div>
      </div>
      </div>
    </div>
  );
};

export default InternalDashboard;
