import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { endOfWeek, format, isWithinInterval, startOfWeek, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Activity, ChevronLeft, ChevronRight, Flag, Calendar, ChevronDown, MessageSquare, FileText, CheckCircle2 } from 'lucide-react';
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
  icon: any;
  href?: string;
  progress?: number;
};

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
      <div className="flex flex-col items-center">
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 border transition-all duration-300",
          isCurrent && "bg-foreground border-foreground text-background shadow-sm",
          isPast && "bg-card border-border text-muted-foreground",
          isFuture && "bg-transparent border-dashed border-border text-muted-foreground/40"
        )}>
          <event.icon className={cn("h-3.5 w-3.5")} />
        </div>
        {!isLast && (
          <div className={cn(
            "w-[1px] flex-1 my-1.5",
            isFuture ? "bg-border/50 border-dashed border-l" : "bg-border"
          )} />
        )}
      </div>

      {/* Content */}
      <div className={cn(
        "flex-1 pb-6",
        isFuture && "opacity-60"
      )}>
        {event.date && (
          <p className="font-mono-data text-[10px] text-muted-foreground/70 mb-1.5">
            {format(event.date, "dd MMM yyyy", { locale: ptBR })}
          </p>
        )}
        <Link 
          to={event.href || '#'} 
          className={cn(
            "block p-4 rounded-[6px] border transition-all duration-200",
            isCurrent ? "bg-accent/50 border-border hover:bg-accent hover:border-foreground/20" : 
            isPast ? "bg-card border-transparent hover:border-border hover:bg-accent/30" :
            "bg-transparent border-transparent hover:bg-secondary/20"
          )}
        >
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <h3 className={cn("text-[14px] font-semibold leading-tight mb-1", isCurrent ? "text-foreground" : "text-foreground/80")}>
                {event.title}
              </h3>
              <p className="text-[12px] text-muted-foreground">{event.subtitle}</p>
              
              {isCurrent && event.progress !== undefined && (
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1 flex-1 max-w-[120px] bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      whileInView={{ width: `${event.progress}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                      className="h-full bg-foreground"
                    />
                  </div>
                  <span className="font-mono-data text-[10px] text-foreground">{event.progress}%</span>
                </div>
              )}
            </div>
            {event.href && (
              <ArrowRight className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5 transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
            )}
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
      icon: CheckCircle2,
      href: `/client/projects/${s.project!.id}`,
    })),
    ...docsReleased.map(d => ({
      id: `d-${d.doc.id}`,
      type: 'past_doc' as const,
      date: new Date(d.doc.uploadedAt),
      title: `Documento liberado: ${d.doc.name}`,
      subtitle: d.project.name,
      icon: FileText,
      href: `/client/documents`,
    })),
    ...visibleUpdatesThisWeek.map(u => ({
      id: `u-${u.u.id}`,
      type: 'past_update' as const,
      date: new Date(u.u.createdAt),
      title: u.u.title,
      subtitle: u.p.name,
      icon: MessageSquare,
      href: `/client/projects/${u.p.id}`,
    }))
  ].sort((a, b) => b.date!.getTime() - a.date!.getTime());

  const currentEvents: TimelineEvent[] = stagesInProgress.map(s => ({
    id: `is-${s.stage.id}`,
    type: 'current_stage' as const,
    date: null,
    title: s.stage.name,
    subtitle: s.project.name,
    icon: Activity,
    href: `/client/projects/${s.project.id}`,
    progress: s.stage.progress,
  }));

  const futureEvents: TimelineEvent[] = nextSteps.map(s => ({
    id: `fs-${s.stage.id}`,
    type: 'future_stage' as const,
    date: s.stage.startDate ? new Date(s.stage.startDate) : null,
    title: s.stage.name,
    subtitle: s.project.name,
    icon: Flag,
    href: `/client/projects/${s.project.id}`,
  }));

  const unifiedTimeline = [...timelineEvents, ...currentEvents, ...futureEvents];

  return (
    <div className="flex-1 h-full w-full flex flex-col bg-background">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              {isCurrentWeek ? 'Tempo Real' : 'Histórico'}
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Resumo da obra
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              {format(start, "dd/MM/yyyy")} a {format(end, "dd/MM/yyyy")}
              {activityDiff !== 0 && (
                <> · <span className={cn("font-mono font-semibold", activityDiff > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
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
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-background">
        <div className="w-full px-5 md:px-7 py-8 pb-24">
          {!hasData && (
            <motion.div {...fadeUp} className="flex flex-col items-center justify-center border border-dashed border-border bg-card/30 rounded-[6px] py-20 px-6 text-center">
              <Activity className="h-8 w-8 text-muted-foreground/30 mb-4" />
              <p className="text-[14px] font-semibold text-foreground mb-1">Sem registros no período</p>
              <p className="text-[13px] text-muted-foreground max-w-[300px] mx-auto mb-6">
                Nenhuma movimentação foi gravada nesta janela de datas.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOffset(o => o + 1)}
                className="h-8 text-[12px]"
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
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Column: KPI, Action, Progress */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-8">
                
                {/* KPI Strip - Monocromático, Seco */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Movimentações', value: total, icon: Activity },
                    { label: 'Etapas Feitas', value: stagesCompleted.length, icon: CheckCircle2 },
                    { label: 'Documentos', value: docsReleased.length, icon: FileText },
                    { label: 'Aprovações', value: pendingApprovals.length, icon: ShieldCheck },
                  ].map((metric, i) => (
                    <div 
                      key={i}
                      className="bg-card border border-border rounded-[6px] p-4 flex flex-col justify-between group"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <metric.icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <span className="font-mono-data text-[24px] font-semibold tracking-tight leading-none text-foreground">{metric.value}</span>
                        <p className="text-[11px] font-medium text-muted-foreground mt-1.5">{metric.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Priority Action Card - Corporativo, Urgente */}
                {pendingApprovals.length > 0 && (
                  <div className="rounded-[6px] border border-status-warning/40 bg-status-warning/5 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <ShieldCheck className="h-4 w-4 text-status-warning" />
                      <h2 className="text-[13px] font-bold text-foreground">
                        Ações Pendentes ({pendingApprovals.length})
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {pendingApprovals.map(({ a, project }) => (
                        <div key={a.id} className="bg-card rounded-[6px] p-3 border border-border flex flex-col gap-3">
                          <div>
                            <p className="text-[11px] text-muted-foreground font-medium mb-1 truncate">{project?.name}</p>
                            <h3 className="text-[13px] font-semibold text-foreground leading-snug">{a.title}</h3>
                          </div>
                          <Link 
                            to={`/client/projects/${a.project_id}?tab=approvals`}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] bg-foreground text-background text-[12px] font-medium hover:bg-foreground/90 transition-colors w-full"
                          >
                            Revisar <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Active Projects Progress - Linear fino */}
                {activeProjects.length > 0 && (
                  <div>
                    <h2 className="text-[13px] font-bold text-foreground mb-4">
                      Andamento
                    </h2>
                    <div className="space-y-5">
                      {activeProjects.map(p => {
                        const pStages = getProjectStages(p.id);
                        const completed = pStages.filter(s => s.status === 'completed').length;
                        const totalStages = pStages.length;
                        const overallProgress = totalStages > 0 ? Math.round((completed / totalStages) * 100) : 0;
                        const inProgress = pStages.find(s => s.status === 'in_progress');

                        return (
                          <div key={p.id} className="flex flex-col gap-2">
                            <div className="flex justify-between items-baseline">
                              <Link to={`/client/projects/${p.id}`} className="text-[14px] font-semibold text-foreground hover:underline">
                                {p.name}
                              </Link>
                              <span className="font-mono-data text-[12px] font-medium text-muted-foreground">{overallProgress}%</span>
                            </div>
                            
                            <div className="h-1 w-full bg-secondary rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                whileInView={{ width: `${overallProgress}%` }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: 0.1, ease: "easeOut" }}
                                className="h-full bg-foreground"
                              />
                            </div>
                            
                            {inProgress && (
                              <p className="text-[11px] text-muted-foreground">Em execução: <span className="font-medium text-foreground">{inProgress.name}</span></p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Timeline - Minimalista */}
              {unifiedTimeline.length > 0 && (
                <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
                  <h2 className="text-[13px] font-bold text-foreground mb-4">
                    Atividades Recentes
                  </h2>
                  <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-1">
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
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}