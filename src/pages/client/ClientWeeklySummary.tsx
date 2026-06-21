import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { endOfWeek, format, isWithinInterval, startOfWeek, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity, ChevronLeft, ChevronRight, Calendar, ChevronDown, CheckCircle2, FileText, AlertCircle, ArrowUpRight, GanttChart, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useProjectStore,
  getStoreProjects,
  getStoreStages,
  getStoreDocuments,
  getProjectStages,
  getProjectUpdates,
} from '@/stores/projectStore';
import { supabase } from '@/integrations/supabase/client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

type Approval = { id: string; title: string; project_id: string; created_at: string };

function useWeekRange(offset: number) {
  return useMemo(() => {
    const ref = subWeeks(new Date(), offset);
    const start = startOfWeek(ref, { weekStartsOn: 1 });
    const end = endOfWeek(ref, { weekStartsOn: 1 });
    return { start, end };
  }, [offset]);
}

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

type TimelineEvent = {
  id: string;
  type: 'past_stage' | 'past_doc' | 'past_update' | 'current_stage' | 'future_stage';
  date: Date | null;
  title: string;
  subtitle: string;
  href?: string;
  progress?: number;
};

// Heurística Jony Ive / SaaS Premium: Bento Box Timeline Node
function TimelineNode({ event, index, isLast }: { event: TimelineEvent, index: number, isLast: boolean }) {
  const isPast = event.type.startsWith('past_');
  const isCurrent = event.type === 'current_stage';
  const isFuture = event.type === 'future_stage';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.5), ease: "easeOut" }}
      className="relative flex gap-4 group"
    >
      {/* Timeline Line & Node */}
      <div className="flex flex-col items-center mt-1">
        <div className={cn(
          "flex items-center justify-center w-6 h-6 rounded-full z-10 transition-all duration-300",
          isCurrent ? "bg-primary text-primary-foreground shadow-sm" : 
          isPast ? "bg-muted text-muted-foreground" : "bg-transparent border border-border text-muted-foreground/40"
        )}>
          {event.type.includes('doc') ? <FileText className="w-3 h-3" /> :
           event.type.includes('stage') && isPast ? <CheckCircle2 className="w-3 h-3" /> :
           event.type === 'past_update' ? <Activity className="w-3 h-3" /> :
           <div className={cn("w-1.5 h-1.5 rounded-full", isCurrent ? "bg-primary-foreground" : isPast ? "bg-muted-foreground" : "bg-border")} />}
        </div>
        {!isLast && (
          <div className={cn(
            "w-[1.5px] flex-1 my-1.5",
            isFuture ? "bg-border/40 border-dashed" : "bg-border"
          )} />
        )}
      </div>

      {/* Content */}
      <div className={cn("flex-1 pb-6", isFuture && "opacity-50")}>
        {event.date && (
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60 mb-1">
            {format(event.date, "dd MMM", { locale: ptBR })}
          </p>
        )}
        <Link 
          to={event.href || '#'} 
          className="block group-hover:bg-muted/50 p-2 -ml-2 rounded-lg transition-colors"
        >
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <h3 className={cn("text-[13px] leading-snug mb-0.5", isCurrent ? "text-foreground font-semibold" : "text-foreground font-medium")}>
                {event.title}
              </h3>
              <p className="text-[12px] text-muted-foreground font-normal">{event.subtitle}</p>
            </div>
          </div>
        </Link>
      </div>
    </motion.div>
  );
}

export default function ClientWeeklySummary() {
  useProjectStore();
  const [offset, setOffset] = useState(0);
  const { start, end } = useWeekRange(offset);
  const { start: prevStart, end: prevEnd } = useWeekRange(offset + 1);

  const projects = getStoreProjects();
  const activeProjects = projects.filter(p => !['completed', 'lost'].includes(p.status));
  const projectsById = new Map(projects.map(p => [p.id, p]));
  const allStages = getStoreStages();
  const allDocuments = getStoreDocuments();

  const { data: approvals = [] } = useQuery<Approval[]>({
    queryKey: ['weekly-summary-approvals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, title, project_id, created_at')
        .eq('status', 'pending');
      if (error) throw error;
      return (data ?? []) as Approval[];
    },
    staleTime: 30_000,
  });

  const inRange = (d: string | Date, s: Date, e: Date) => {
    const dt = typeof d === 'string' ? new Date(d) : d;
    return isWithinInterval(dt, { start: s, end: e });
  };

  const stagesCompleted = allStages
    .filter(s => s.status === 'completed' && s.endDate && inRange(s.endDate, start, end))
    .map(s => ({ stage: s, project: projectsById.get(s.projectId) }))
    .filter(x => x.project);

  const docsReleased = allDocuments
    .filter(d => projectsById.has(d.projectId) && inRange(d.uploadedAt, start, end))
    .map(d => ({ doc: d, project: projectsById.get(d.projectId)! }));

  const visibleUpdatesThisWeek = activeProjects
    .flatMap(p => getProjectUpdates(p.id).filter(u => u.isClientVisible && inRange(u.createdAt, start, end)).map(u => ({ u, p })));

  const prevStagesCompleted = allStages.filter(s => s.status === 'completed' && s.endDate && inRange(s.endDate, prevStart, prevEnd)).length;
  const prevDocsReleased = allDocuments.filter(d => projectsById.has(d.projectId) && inRange(d.uploadedAt, prevStart, prevEnd)).length;
  const prevUpdates = activeProjects.flatMap(p => getProjectUpdates(p.id).filter(u => u.isClientVisible && inRange(u.createdAt, prevStart, prevEnd))).length;

  const currentActivity = stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length;
  const prevActivity = prevStagesCompleted + prevDocsReleased + prevUpdates;
  const activityDiff = currentActivity - prevActivity;

  const stagesInProgress = activeProjects.flatMap(p =>
    getProjectStages(p.id).filter(s => s.status === 'in_progress').map(s => ({ stage: s, project: p })),
  );

  const pendingApprovals = approvals
    .map(a => ({ a, project: projectsById.get(a.project_id) }))
    .filter(x => x.project);

  const nextSteps = activeProjects
    .map(p => {
      const stages = getProjectStages(p.id).sort((a, b) => a.order - b.order);
      const next = stages.find(s => s.status === 'pending');
      return next ? { stage: next, project: p } : null;
    })
    .filter((x): x is { stage: ReturnType<typeof getProjectStages>[number]; project: typeof activeProjects[number] } => !!x);

  const isCurrentWeek = offset === 0;

  const total = currentActivity + stagesInProgress.length + pendingApprovals.length + nextSteps.length;
  const hasData = total > 0;

  const quickWeeks = useMemo(() => {
    return Array.from({ length: 8 }).map((_, i) => {
      const { start: s, end: e } = {
        start: startOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 }),
        end: endOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 })
      };
      return {
        offset: i,
        label: i === 0 ? 'Esta semana' : i === 1 ? 'Semana passada' : `Há ${i} semanas`,
        range: `${format(s, 'dd/MM/yy')} - ${format(e, 'dd/MM/yy')}`
      };
    });
  }, []);

  const timelineEvents: TimelineEvent[] = [
    ...stagesCompleted.map(s => ({
      id: `cs-${s.stage.id}`,
      type: 'past_stage' as const,
      date: new Date(s.stage.endDate!),
      title: `Etapa concluída: ${s.stage.name}`,
      subtitle: s.project!.name,
      href: `/client/projects/${s.project!.id}`,
    })),
    ...docsReleased.map(d => ({
      id: `d-${d.doc.id}`,
      type: 'past_doc' as const,
      date: new Date(d.doc.uploadedAt),
      title: `Documento liberado: ${d.doc.name}`,
      subtitle: d.project.name,
      href: `/client/documents`,
    })),
    ...visibleUpdatesThisWeek.map(u => ({
      id: `u-${u.u.id}`,
      type: 'past_update' as const,
      date: new Date(u.u.createdAt),
      title: u.u.title,
      subtitle: u.p.name,
      href: `/client/projects/${u.p.id}`,
    }))
  ].sort((a, b) => b.date!.getTime() - a.date!.getTime());

  const currentEvents: TimelineEvent[] = stagesInProgress.map(s => ({
    id: `is-${s.stage.id}`,
    type: 'current_stage' as const,
    date: null,
    title: s.stage.name,
    subtitle: s.project.name,
    href: `/client/projects/${s.project.id}`,
    progress: s.stage.progress,
  }));

  const futureEvents: TimelineEvent[] = nextSteps.map(s => ({
    id: `fs-${s.stage.id}`,
    type: 'future_stage' as const,
    date: s.stage.startDate ? new Date(s.stage.startDate) : null,
    title: s.stage.name,
    subtitle: s.project.name,
    href: `/client/projects/${s.project.id}`,
  }));

  const unifiedTimeline = [...timelineEvents, ...currentEvents, ...futureEvents];

  return (
    <div className="min-h-[calc(100dvh-52px)] w-full flex flex-col bg-background">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.div {...fadeUp} className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">
              Resumo da obra
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="font-medium text-foreground/80">{isCurrentWeek ? 'Tempo Real' : 'Histórico'}</span>
              {' · '}{format(start, "dd/MM/yyyy")} a {format(end, "dd/MM/yyyy")}
              {activityDiff !== 0 && (
                <> · <span className={cn("font-medium", activityDiff > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
                  {activityDiff > 0 ? `+${activityDiff}` : activityDiff} movimentações
                </span> vs sem. passada</>
              )}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-10 sm:h-8 gap-2 text-[12.5px] shadow-none"
                >
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline">Período</span>
                  <span className="sm:hidden">Filtrar</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-1" align="end">
                <div className="space-y-0.5">
                  <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">Semanas Recentes</p>
                  {quickWeeks.map((w) => (
                    <button
                      key={w.offset}
                      onClick={() => setOffset(w.offset)}
                      className={cn(
                        "w-full flex items-center justify-between px-2 py-1.5 rounded-[4px] transition-colors",
                        offset === w.offset ? "bg-accent text-foreground" : "hover:bg-muted text-muted-foreground"
                      )}
                    >
                      <span className="text-[13px] font-medium">{w.label}</span>
                      <span className="font-mono-data text-[10px]">{w.range}</span>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <div className="flex items-center bg-muted/50 p-0.5 rounded-[6px] border border-border">
              <button
                type="button"
                onClick={() => setOffset(o => o + 1)}
                className="inline-flex h-9 sm:h-7 w-9 sm:w-7 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-background hover:text-foreground hover:shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOffset(o => Math.max(0, o - 1))}
                disabled={offset === 0}
                className="inline-flex h-9 sm:h-7 w-9 sm:w-7 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-background hover:text-foreground hover:shadow-sm disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex flex-col w-full px-5 md:px-7 py-5 pb-24 md:pb-5">
          {!hasData && (
            <motion.div {...fadeUp} className="flex flex-col items-center justify-center py-32 px-6 text-center">
              <p className="text-[14px] font-medium text-foreground mb-2">Período sem movimentação</p>
              <p className="text-[13px] text-muted-foreground max-w-[300px] mx-auto mb-8">
                Nenhum evento ou progresso foi registrado nas obras selecionadas para esta semana.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOffset(o => o + 1)}
                className="h-8 text-[12px] rounded-full shadow-none"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1.5" />
                Semana anterior
              </Button>
            </motion.div>
          )}

          {hasData && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 w-full"
              style={{ alignContent: 'start' }}
            >
              {/* Left Column */}
              <div className="xl:col-span-8 flex flex-col gap-5">
                
                {/* KPI Strip - Unified Bento */}
                <div className="overflow-hidden rounded-[6px] border border-border bg-card">
                  <div className="divide-y divide-border sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-px sm:divide-y-0 sm:bg-border">
                    {[
                      { label: 'Eventos', value: total, icon: <Activity className="w-4 h-4" /> },
                      { label: 'Etapas Feitas', value: stagesCompleted.length, icon: <CheckCircle2 className="w-4 h-4" /> },
                      { label: 'Documentos', value: docsReleased.length, icon: <FileText className="w-4 h-4" /> },
                      { label: 'Aprovações', value: pendingApprovals.length, icon: <AlertCircle className="w-4 h-4" /> },
                    ].map((metric, i) => (
                      <div key={i} className="flex flex-col bg-card px-5 py-4 transition-colors hover:bg-accent/40">
                        <div className="flex items-center justify-between mb-3 text-muted-foreground">
                          <span className="text-[12px] font-medium tracking-wide">{metric.label}</span>
                          {metric.icon}
                        </div>
                        <span className="font-semibold text-[26px] tracking-tight text-foreground leading-none">{metric.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Priority Action Card */}
                {pendingApprovals.length > 0 && (
                  <div className="bg-primary/[0.03] border border-primary/20 rounded-[6px] overflow-hidden">
                    <div className="px-5 py-4">
                      <h2 className="text-[14px] font-semibold text-primary flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" /> Ações Pendentes
                      </h2>
                    </div>
                    <Separator className="bg-primary/10" />
                    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {pendingApprovals.map(({ a, project }) => (
                        <Link 
                          key={a.id}
                          to={`/client/projects/${a.project_id}?tab=approvals`}
                          className="flex flex-col gap-3 group bg-card border border-border/60 rounded-[6px] p-4 hover:shadow-md transition-all hover:border-primary/30"
                        >
                          <div>
                            <p className="text-[11px] text-muted-foreground font-mono mb-1 truncate">{project?.name}</p>
                            <h3 className="text-[14px] font-medium text-foreground leading-snug">{a.title}</h3>
                          </div>
                          <div className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary/10 text-primary text-[11.5px] font-medium group-hover:bg-primary group-hover:text-primary-foreground transition-colors w-fit px-4 mt-auto">
                            Revisar <ArrowRight className="h-3 w-3" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Active Projects Progress */}
                {activeProjects.length > 0 && (
                  <div className="overflow-hidden rounded-[6px] border border-border bg-card">
                    <div className="flex items-center gap-2 px-5 py-4">
                      <GanttChart className="h-4 w-4 text-muted-foreground" />
                      <h2 className="text-[14px] font-semibold text-foreground md:text-[15px]">
                        Andamento
                      </h2>
                    </div>
                    <Separator />
                    <div className="p-5 space-y-7">
                      {activeProjects.map(p => {
                        const pStages = getProjectStages(p.id);
                        const completed = pStages.filter(s => s.status === 'completed').length;
                        const totalStages = pStages.length;
                        const overallProgress = totalStages > 0 ? Math.round((completed / totalStages) * 100) : 0;
                        const inProgress = pStages.find(s => s.status === 'in_progress');

                        return (
                          <div key={p.id} className="flex flex-col gap-3">
                            <div className="flex justify-between items-baseline">
                              <Link to={`/client/projects/${p.id}`} className="text-[14px] font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1 group">
                                {p.name}
                                <ArrowUpRight className="w-3 h-3 opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-muted-foreground" />
                              </Link>
                              <span className="font-medium text-[14px] tracking-tight text-foreground">{overallProgress}%</span>
                            </div>
                            
                            <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                whileInView={{ width: `${overallProgress}%` }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: 0.1, ease: "easeOut" }}
                                className="h-full bg-primary rounded-full"
                              />
                            </div>
                            
                            {inProgress && (
                              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1.5">
                                <span className="relative flex h-1.5 w-1.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-40"></span>
                                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
                                </span>
                                Em execução: <span className="text-foreground font-medium">{inProgress.name}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Timeline */}
              {unifiedTimeline.length > 0 && (
                <div className="xl:col-span-4 flex flex-col pt-0">
                  <div className="overflow-hidden rounded-[6px] border border-border bg-card flex-1 flex flex-col">
                    <div className="flex items-center gap-2 px-5 py-4 shrink-0">
                      <List className="h-4 w-4 text-muted-foreground" />
                      <h2 className="text-[14px] font-semibold text-foreground md:text-[15px]">
                        Atividades Recentes
                      </h2>
                    </div>
                    <Separator />
                    <div className="flex-1 overflow-y-visible p-5 space-y-1">
                      {unifiedTimeline.map((event, index) => (
                        <TimelineNode 
                          key={event.id} 
                          event={event} 
                          index={index} 
                          isLast={index === unifiedTimeline.length - 1} 
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}