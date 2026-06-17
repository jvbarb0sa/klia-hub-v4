import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/AuthProvider';
import { useProjectStore, getStoreProjects, getProjectStages, getProjectUpdates, getStoreCalls, getStoreStages, getStoreDocuments } from '@/stores/projectStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { usePresence } from '@/hooks/usePresence';
import { usePendingApprovalsCount } from '@/hooks/usePendingApprovalsCount';
import { DashboardProjectSpotlight } from '@/components/client-dashboard/DashboardProjectSpotlight';
import { DashboardHeroCard } from '@/components/client-dashboard/DashboardHeroCard';
import { DashboardActivityFeed } from '@/components/client-dashboard/DashboardActivityFeed';
import { DashboardResponsibleCard } from '@/components/client-dashboard/DashboardResponsibleCard';
import { DashboardNextAction } from '@/components/client-dashboard/DashboardNextAction';
import { DashboardSkeleton } from '@/components/client-dashboard/DashboardSkeleton';
import { DigitalPassDialog } from '@/components/client-dashboard/DigitalPassDialog';
import { LoadingState } from '@/components/loading/LoadingState';
import { MiniGantt } from '@/components/dashboard/MiniGantt';
import { Separator } from '@/components/ui/separator';
import { GanttChart, ArrowRight, LayoutGrid, FolderOpen, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, isAfter, addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const heroMotion = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

const pageMotion = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
};

const emptyPanelLinks = [
  {
    title: 'Ver obras',
    subtitle: 'Acompanhe quando novos projetos forem vinculados.',
    href: '/client/projects',
    icon: LayoutGrid,
  },
  {
    title: 'Abrir documentos',
    subtitle: 'Todos os arquivos compartilhados aparecem aqui.',
    href: '/client/documents',
    icon: FolderOpen,
  },
  {
    title: 'Revisar aprovações',
    subtitle: 'Decisões pendentes e histórico de validações.',
    href: '/client/approvals',
    icon: ShieldCheck,
  },
] as const;

const ClientDashboard = () => {
  useProjectStore();
  useChecklistStore();
  const { profile, user } = useAuth();
  const onlineUsers = usePresence(user?.id);
  const [ready, setReady] = useState(false);

  const projects = getStoreProjects();
  const documents = getStoreDocuments();
  const activeProjects = projects.filter(p => !['completed', 'lost'].includes(p.status));
  const allStages = getStoreStages();

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const allUpdates = projects.flatMap(p => {
    const updates = getProjectUpdates(p.id).filter(u => u.isClientVisible);
    return updates.map(u => ({ ...u, projectName: p.name }));
  });
  const recentUpdates = allUpdates
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const now = new Date();
  const twoWeeksLater = addDays(now, 14);
  const allCalls = getStoreCalls();
  const upcomingCalls = allCalls
    .filter(c => c.status === 'scheduled' && isAfter(new Date(c.date), now) && !isAfter(new Date(c.date), twoWeeksLater))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  const deadlines = activeProjects
    .map(p => ({ name: p.name, id: p.id, deadline: p.deadline, daysLeft: differenceInCalendarDays(new Date(p.deadline), now) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const totalPendingApprovals = usePendingApprovalsCount();

  const completedStages = allStages
    .filter(s => s.status === 'completed' && activeProjects.some(p => {
      const pStages = getProjectStages(p.id);
      return pStages.some(ps => ps.id === s.id);
    }))
    .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime());

  const lastCompletedStage = completedStages[0];
  const lastCompletedProject = lastCompletedStage
    ? activeProjects.find(p => getProjectStages(p.id).some(s => s.id === lastCompletedStage.id))
    : null;

  const firstName = profile?.full_name?.split(' ')[0] || 'Usuário';
  const onlineCount = onlineUsers.size > 0 ? onlineUsers.size - 1 : 0;

  const avgProgress = activeProjects.length > 0
    ? Math.round(activeProjects.reduce((sum, p) => sum + getProjectProgressWithChecklist(p.id), 0) / activeProjects.length)
    : 0;

  const nearestDeadline = deadlines[0];

  const spotlightProject = activeProjects.length === 1
    ? activeProjects[0]
    : activeProjects.sort((a, b) => differenceInCalendarDays(new Date(a.deadline), now) - differenceInCalendarDays(new Date(b.deadline), now))[0];

  const otherProjects = activeProjects.filter(p => p.id !== spotlightProject?.id);

  const activityItems: { id: string; type: 'update' | 'stage' | 'call'; title: string; subtitle: string; date: string; tone: 'neutral' | 'positive' | 'info' }[] = [];

  recentUpdates.forEach(u => {
    activityItems.push({ id: u.id, type: 'update', title: u.title, subtitle: u.projectName, date: u.createdAt, tone: 'neutral' });
  });

  if (lastCompletedStage && lastCompletedProject) {
    activityItems.push({
      id: lastCompletedStage.id, type: 'stage',
      title: `Etapa concluída: ${lastCompletedStage.name}`,
      subtitle: lastCompletedProject.name, date: lastCompletedStage.endDate, tone: 'positive',
    });
  }

  upcomingCalls.forEach(c => {
    activityItems.push({
      id: c.id, type: 'call', title: c.title,
      subtitle: format(new Date(c.date), "dd MMM · HH:mm", { locale: ptBR }),
      date: c.date, tone: 'info',
    });
  });

  const sortedActivity = activityItems
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const approvalsHref = activeProjects.length === 1
    ? `/client/projects/${activeProjects[0]?.id}?tab=approvals`
    : '/client/approvals';

  if (!ready) {
    return (
      <div className="min-h-full w-full bg-background">
        <LoadingState audience="client" skeleton={<DashboardSkeleton />} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.header {...heroMotion} className="flex flex-wrap items-baseline justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold tracking-[-0.01em] leading-tight text-foreground md:text-[28px] md:tracking-[-0.02em] md:leading-none">
              Olá, {firstName}
            </h1>
            <p className="mt-2 text-[12px] leading-snug text-muted-foreground md:mt-3 md:text-[13px] md:leading-relaxed">
              <span className="md:hidden">
                {format(now, "EEE, dd MMM", { locale: ptBR })} · {activeProjects.length} {activeProjects.length === 1 ? 'obra ativa' : 'obras ativas'}
              </span>
              <span className="hidden md:inline">
                {format(now, "EEE, dd MMM", { locale: ptBR })} · {activeProjects.length} {activeProjects.length === 1 ? 'obra ativa' : 'obras ativas'}
                {totalPendingApprovals > 0 && <> · <span className="text-[hsl(var(--status-warning))]">{totalPendingApprovals} aprovação{totalPendingApprovals > 1 ? 'ões' : ''} pendente{totalPendingApprovals > 1 ? 's' : ''}</span></>}
                {nearestDeadline && nearestDeadline.daysLeft >= 0 && nearestDeadline.daysLeft <= 14 && (
                  <> · próx. prazo {nearestDeadline.daysLeft}d</>
                )}
                {nearestDeadline && nearestDeadline.daysLeft < 0 && (
                  <> · <span className="inline-flex items-center gap-1 text-[hsl(var(--status-risk))]"><AlertTriangle className="h-3 w-3" />{Math.abs(nearestDeadline.daysLeft)}d acima do prazo</span></>
                )}
              </span>
              {(totalPendingApprovals > 0 || (nearestDeadline && (nearestDeadline.daysLeft < 0 || nearestDeadline.daysLeft <= 14))) && (
                <span className="mt-1 block md:hidden">
                  {totalPendingApprovals > 0 && <span className="text-[hsl(var(--status-warning))]">{totalPendingApprovals} aprovação{totalPendingApprovals > 1 ? 'ões' : ''} pendente{totalPendingApprovals > 1 ? 's' : ''}</span>}
                  {totalPendingApprovals > 0 && nearestDeadline && (nearestDeadline.daysLeft < 0 || nearestDeadline.daysLeft <= 14) && ' · '}
                  {nearestDeadline && nearestDeadline.daysLeft >= 0 && nearestDeadline.daysLeft <= 14 && <>próx. prazo {nearestDeadline.daysLeft}d</>}
                  {nearestDeadline && nearestDeadline.daysLeft < 0 && (
                    <span className="inline-flex items-center gap-1 text-[hsl(var(--status-risk))]"><AlertTriangle className="h-3 w-3" />{Math.abs(nearestDeadline.daysLeft)}d acima do prazo</span>
                  )}
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center">
            <DigitalPassDialog projectId={spotlightProject?.id} />
          </div>
        </motion.header>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-7 md:gap-5 pb-24 md:pb-8">
        {spotlightProject ? (
          <motion.div {...pageMotion} className="w-full space-y-5">
            <DashboardNextAction />
            <DashboardHeroCard project={spotlightProject} />
            <div className="hidden md:block">
              <DashboardProjectSpotlight
                project={spotlightProject}
                otherProjects={otherProjects}
                now={now}
                pendingApprovals={totalPendingApprovals}
                approvalsHref={approvalsHref}
              />
            </div>
          </motion.div>
        ) : (
          <motion.section {...pageMotion} className="w-full space-y-2">
            <div className="flex w-full items-center justify-between">
              <h2 className="text-[15px] font-semibold text-foreground">
                Sua operação
              </h2>
            </div>
            <div className="overflow-hidden rounded-[6px] border border-border bg-card">
              <div className="flex items-start justify-between gap-6 border-b border-border/60 px-5 py-4">
                <div className="min-w-0">
                  <h3 className="text-[14px] font-semibold tracking-tight text-foreground md:text-[15px]">
                    Nenhuma obra ativa no momento
                  </h3>
                  <p className="mt-1 hidden max-w-[620px] text-[12px] leading-6 text-muted-foreground md:block">
                    O portal continua centralizando documentos, aprovações e histórico de relacionamento. Assim que uma nova obra for vinculada, ela aparece aqui com o mesmo HUD refinado.
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-muted-foreground md:hidden">
                    Assim que uma obra for vinculada, ela aparece aqui.
                  </p>
                </div>
                <div className="shrink-0 text-[11px] text-muted-foreground">
                  {documents.length} docs · {allCalls.length} chamadas
                </div>
              </div>
              <div className="divide-y divide-border md:grid md:grid-cols-3 md:gap-px md:divide-y-0 md:bg-border">
                {emptyPanelLinks.map(({ title, subtitle, href, icon: Icon }) => (
                  <Link
                    key={title}
                    to={href}
                    className="group flex items-center justify-between gap-3 bg-card px-5 py-3 transition-colors hover:bg-accent/40 md:block md:py-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-[13px] font-semibold text-foreground">{title}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:hidden" />
                    <div className="hidden items-center justify-between gap-3 md:flex">
                      <p className="mt-2 max-w-[32ch] text-[11px] leading-5 text-muted-foreground">
                        {subtitle}
                      </p>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.section>
        )}

        <motion.div {...pageMotion} className="w-full">
          <DashboardActivityFeed items={sortedActivity} />
        </motion.div>

        <motion.div {...pageMotion} className="w-full">
          <div className="overflow-hidden rounded-[6px] border border-border bg-card">
            <div className="flex items-center justify-between px-5 pb-3 pt-4 md:pb-3 md:pt-4">
              <div className="flex items-center gap-2">
                <GanttChart className="h-3.5 w-3.5 text-muted-foreground" />
                <h3 className="text-[14px] font-semibold text-foreground md:text-[15px]">Cronograma</h3>
              </div>
              <Link
                to="/client/timeline"
                className="flex min-h-[44px] items-center justify-center px-2 -mr-2 gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Ver tudo <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <Separator />
            <div className="px-5 py-4 md:py-5">
              {activeProjects.length > 0 ? (
                <MiniGantt
                  items={activeProjects.map(p => ({
                    id: p.id,
                    name: p.name,
                    startDate: p.startDate,
                    deadline: p.deadline,
                    progress: getProjectProgressWithChecklist(p.id),
                    status: p.status,
                  }))}
                />
              ) : (
                <div className="flex min-h-[96px] items-center justify-between gap-6 rounded-[6px] border border-dashed border-border bg-secondary/20 px-4 py-4">
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">Sem cronograma ativo para exibir</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Quando uma nova obra entrar em andamento, o cronograma consolidado volta a aparecer aqui.
                    </p>
                  </div>
                  <Link
                    to="/client/projects"
                    className="inline-flex shrink-0 items-center justify-center min-h-[44px] md:min-h-0 md:h-9 gap-1.5 rounded-[6px] border border-border px-3 py-2 text-[11px] font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    Abrir obras <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {spotlightProject && (
          <motion.div {...pageMotion} className="w-full">
            <DashboardResponsibleCard project={spotlightProject} />
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
