import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { endOfWeek, format, isWithinInterval, startOfWeek, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Activity, ChevronLeft, ChevronRight, Flag, TrendingUp, Calendar, ChevronDown, MessageSquare, FileText, CheckCircle2 } from 'lucide-react';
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
  color: string;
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
      className="relative flex gap-4 md:gap-6 group"
    >
      {/* Timeline Line & Node */}
      <div className="flex flex-col items-center">
        <div className={cn(
          "w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 shadow-sm border-2 transition-all duration-500",
          isCurrent && "bg-background border-primary text-primary shadow-[0_0_15px_rgba(59,130,246,0.3)] dark:shadow-[0_0_15px_rgba(96,165,250,0.3)]",
          isPast && "bg-emerald-50 border-emerald-500 text-emerald-600 dark:bg-emerald-500/10 dark:border-emerald-400 dark:text-emerald-400",
          isFuture && "bg-secondary/50 border-border text-muted-foreground border-dashed"
        )}>
          <event.icon className={cn("h-4 w-4", isCurrent && "animate-pulse")} />
        </div>
        {!isLast && (
          <div className={cn(
            "w-px flex-1 mt-2 mb-2",
            isFuture ? "bg-border/50 border-dashed border-l" : "bg-gradient-to-b from-border to-border"
          )} />
        )}
      </div>

      {/* Content */}
      <div className={cn(
        "flex-1 pb-8",
        isFuture && "opacity-60"
      )}>
        {event.date && (
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1.5 ml-1">
            {format(event.date, "dd MMM", { locale: ptBR })}
          </p>
        )}
        <Link 
          to={event.href || '#'} 
          className={cn(
            "block p-4 md:p-5 rounded-[6px] border transition-all duration-300",
            isCurrent ? "bg-primary/5 border-primary/20 hover:border-primary/40 hover:bg-primary/10 shadow-sm hover:shadow" : 
            isPast ? "bg-card border-border hover:border-border/80 hover:bg-accent/40 shadow-sm hover:shadow" :
            "bg-transparent border-dashed border-border hover:bg-secondary/20"
          )}
        >
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <h3 className={cn("text-[14px] md:text-[15px] font-semibold leading-tight mb-1", isCurrent ? "text-foreground" : "text-foreground/90")}>
                {event.title}
              </h3>
              <p className="text-[12px] text-muted-foreground">{event.subtitle}</p>
              
              {isCurrent && event.progress !== undefined && (
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-1.5 flex-1 max-w-[120px] bg-primary/20 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      whileInView={{ width: `${event.progress}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                      className="h-full bg-primary"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-primary">{event.progress}%</span>
                </div>
              )}
            </div>
            {event.href && (
              <ArrowRight className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-1 transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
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
  const periodLabel = isCurrentWeek
    ? 'Esta semana'
    : offset === 1
      ? 'Semana passada'
      : `${offset} semanas atrás`;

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
        range: `${format(s, 'dd/MM')} - ${format(e, 'dd/MM')}`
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
      color: 'emerald',
      href: `/client/projects/${s.project!.id}`,
    })),
    ...docsReleased.map(d => ({
      id: `d-${d.doc.id}`,
      type: 'past_doc' as const,
      date: new Date(d.doc.uploadedAt),
      title: `Documento liberado: ${d.doc.name}`,
      subtitle: d.project.name,
      icon: FileText,
      color: 'blue',
      href: `/client/documents`,
    })),
    ...visibleUpdatesThisWeek.map(u => ({
      id: `u-${u.u.id}`,
      type: 'past_update' as const,
      date: new Date(u.u.createdAt),
      title: u.u.title,
      subtitle: u.p.name,
      icon: MessageSquare,
      color: 'indigo',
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
    color: 'amber',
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
    color: 'slate',
    href: `/client/projects/${s.project.id}`,
  }));

  const unifiedTimeline = [...timelineEvents, ...currentEvents, ...futureEvents];

  return (
    <div className="min-h-full w-full flex flex-col bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.header {...fadeUp} className="flex flex-col md:flex-row md:items-end justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-muted-foreground/70 font-medium">
              <TrendingUp className="h-3 w-3" />
              <span>{periodLabel}</span>
              {activityDiff !== 0 && (
                <span className={cn(
                  "ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold",
                  activityDiff > 0 ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
                )}>
                {activityDiff > 0 ? `+${activityDiff}` : activityDiff} em relação à anterior
              </span>
            )}
          </div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Resumo da sua obra</h1>
          <p className="text-[12px] text-muted-foreground">
            {format(start, "dd MMM", { locale: ptBR })} – {format(end, "dd MMM yyyy", { locale: ptBR })}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-9 gap-2 text-[13px] font-semibold border-slate-400/50 hover:border-slate-500 hover:bg-slate-50 transition-all text-slate-800 shadow-sm"
              >
                <Calendar className="h-4 w-4 text-slate-600" />
                Selecionar Período
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-2" align="end">
              <div className="space-y-1">
                <p className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">Semanas Recentes</p>
                {quickWeeks.map((w) => (
                  <button
                    key={w.offset}
                    onClick={() => setOffset(w.offset)}
                    className={cn(
                      "w-full text-left px-2 py-2 rounded-[6px] transition-colors",
                      offset === w.offset ? "bg-primary/10 text-primary" : "hover:bg-accent"
                    )}
                  >
                    <p className="text-xs font-semibold">{w.label}</p>
                    <p className="text-[10px] text-muted-foreground">{w.range}</p>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-[6px] border border-slate-300 shadow-sm">
            <button
              type="button"
              onClick={() => setOffset(o => o + 1)}
              className="inline-flex h-10 w-10 sm:h-7 sm:w-7 items-center justify-center rounded-[4px] text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="w-[1px] h-4 bg-slate-300 mx-0.5" />
            <button
              type="button"
              onClick={() => setOffset(o => Math.max(0, o - 1))}
              disabled={offset === 0}
              className="inline-flex h-10 w-10 sm:h-7 sm:w-7 items-center justify-center rounded-[4px] text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Próxima semana"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        </motion.header>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50/50 dark:bg-background/90">
        <div className="max-w-[1200px] mx-auto px-5 md:px-7 py-8 md:py-10 pb-24">
          {!hasData && (
            <motion.div {...fadeUp} className="flex flex-col items-center justify-center border border-dashed border-border bg-card/50 rounded-[6px] py-20 md:py-32 px-6 text-center shadow-sm">
              <div className="h-20 w-20 bg-muted/40 rounded-full flex items-center justify-center mb-6">
                <Activity className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <p className="text-[17px] font-semibold text-foreground mb-2">Sem atividades nesta janela</p>
              <p className="text-[14px] text-muted-foreground max-w-[400px] mx-auto leading-relaxed mb-8">
                Não houve movimentações registradas para o período selecionado. Tente voltar algumas semanas.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setOffset(o => o + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Ver semana anterior
                </button>
                <Link
                  to="/client/projects"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] border border-border bg-card text-foreground text-sm font-semibold hover:bg-accent transition-colors shadow-sm"
                >
                  Ver meus projetos
                </Link>
              </div>
            </motion.div>
          )}

          {hasData && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left Column: KPI, Action, Progress */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
                
                {/* Hero Metrics (KPI Cards) */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Movimentações', value: total, icon: Activity, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                    { label: 'Etapas Feitas', value: stagesCompleted.length, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                    { label: 'Documentos', value: docsReleased.length, icon: FileText, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                    { label: 'Aprovações', value: pendingApprovals.length, icon: ShieldCheck, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                  ].map((metric, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                      className="bg-card border border-border rounded-[6px] p-4 shadow-sm flex flex-col justify-between group hover:border-border/80 hover:shadow-md transition-all"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className={cn("h-8 w-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110", metric.bg)}>
                          <metric.icon className={cn("h-4 w-4", metric.color)} />
                        </div>
                      </div>
                      <div>
                        <span className="text-[28px] font-bold text-foreground leading-none tracking-tight">{metric.value}</span>
                        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-1">{metric.label}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Priority Action Card */}
                {pendingApprovals.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="relative overflow-hidden rounded-[6px] border border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 p-6 shadow-[0_4px_24px_rgba(245,158,11,0.15)]"
                  >
                    <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-amber-400/20 blur-3xl animate-pulse" />
                    <div className="flex items-center gap-2 mb-4 relative z-10">
                      <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      <h2 className="text-[14px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                        Ação Necessária
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                      {pendingApprovals.map(({ a, project }) => (
                        <div key={a.id} className="bg-white/60 dark:bg-black/20 backdrop-blur-sm rounded-[6px] p-4 border border-amber-200/50 dark:border-amber-900/50 flex flex-col justify-between gap-4">
                          <div>
                            <p className="text-[10px] uppercase tracking-widest text-amber-600/80 font-bold mb-1">{project?.name}</p>
                            <h3 className="text-[15px] font-semibold text-amber-950 dark:text-amber-100 leading-snug">{a.title}</h3>
                          </div>
                          <Link 
                            to={`/client/projects/${a.project_id}?tab=approvals`}
                            className="inline-flex h-9 items-center justify-center gap-2 rounded-[6px] bg-amber-500 text-white text-[12px] font-bold hover:bg-amber-600 transition-colors shadow-sm w-full"
                          >
                            Analisar e Aprovar <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Active Projects Progress */}
                {activeProjects.length > 0 && (
                  <div className="bg-card border border-border rounded-[6px] p-6 shadow-sm flex-1">
                    <div className="flex items-center gap-2 mb-6">
                      <Flag className="h-4 w-4 text-muted-foreground" />
                      <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
                        Progresso dos Projetos
                      </h2>
                    </div>
                    <div className="space-y-6">
                      {activeProjects.map(p => {
                        // Estimate overall project progress based on its stages
                        const pStages = getProjectStages(p.id);
                        const completed = pStages.filter(s => s.status === 'completed').length;
                        const totalStages = pStages.length;
                        const overallProgress = totalStages > 0 ? Math.round((completed / totalStages) * 100) : 0;
                        const inProgress = pStages.find(s => s.status === 'in_progress');

                        return (
                          <div key={p.id} className="space-y-2.5">
                            <div className="flex justify-between items-end">
                              <div>
                                <Link to={`/client/projects/${p.id}`} className="text-[15px] font-bold text-foreground hover:text-primary transition-colors">
                                  {p.name}
                                </Link>
                                {inProgress && (
                                  <p className="text-[12px] text-muted-foreground mt-0.5">Etapa atual: <span className="font-semibold text-foreground/80">{inProgress.name}</span></p>
                                )}
                              </div>
                              <span className="text-[16px] font-bold tracking-tighter text-primary">{overallProgress}%</span>
                            </div>
                            <div className="h-2.5 w-full bg-secondary rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                whileInView={{ width: `${overallProgress}%` }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                                className="h-full bg-primary"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Timeline */}
              {unifiedTimeline.length > 0 && (
                <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
                  <div className="bg-card border border-border rounded-[6px] p-6 shadow-sm flex-1 flex flex-col max-h-[800px]">
                    <div className="flex items-center gap-2 mb-6 shrink-0">
                      <Activity className="h-4 w-4 text-primary" />
                      <h2 className="text-[13px] font-bold uppercase tracking-wider text-primary">
                        Linha do Tempo
                      </h2>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-3 -mr-3 space-y-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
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