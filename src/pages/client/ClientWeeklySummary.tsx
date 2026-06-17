import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { endOfWeek, format, isWithinInterval, startOfWeek, subWeeks, startOfMonth, endOfMonth, eachWeekOfInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Activity, ChevronLeft, ChevronRight, Flag, TrendingUp, Calendar, ChevronDown, MessageSquare } from 'lucide-react';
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

function SummaryBlock({
  label,
  count,
  icon: Icon,
  empty,
  children,
  tone = 'default',
}: {
  label: string;
  count: number;
  icon: typeof CheckCircle2;
  empty: string;
  children: React.ReactNode;
  tone?: 'default' | 'priority';
}) {
  return (
    <section className="space-y-2">
      <header className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Icon className={cn('h-3.5 w-3.5', tone === 'priority' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')} />
          <h3 className="text-[12px] font-semibold tracking-tight text-foreground uppercase letter-spacing-wide" style={{ letterSpacing: '0.04em' }}>{label}</h3>
        </div>
        <span className="text-[10px] tabular-nums text-muted-foreground/60">
          {count.toString().padStart(2, '0')}
        </span>
      </header>
      <div className={cn(
        'overflow-hidden rounded-[6px] border bg-card',
        tone === 'priority' && count > 0
          ? 'border-amber-400/60 dark:border-amber-500/40 border-l-[3px] border-l-amber-500'
          : 'border-border',
      )}>
        {count === 0 ? (
          <p className="px-4 py-3 text-[11px] text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y divide-border/60">{children}</ul>
        )}
      </div>
    </section>
  );
}

function Row({
  primary,
  secondary,
  meta,
  href,
}: {
  primary: string;
  secondary?: string;
  meta?: string;
  href?: string;
}) {
  const content = (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-medium text-foreground">{primary}</p>
        {secondary && (
          <p className="truncate text-[11px] text-muted-foreground">{secondary}</p>
        )}
      </div>
      {meta && (
        <span className="text-[10px] tabular-nums text-muted-foreground/60 shrink-0">
          {meta}
        </span>
      )}
      {href && <ArrowRight className="h-3 w-3 text-muted-foreground/60 shrink-0" />}
    </div>
  );
  return (
    <li>
      {href ? (
        <Link to={href} className="block transition-colors hover:bg-accent/40">
          {content}
        </Link>
      ) : (
        content
      )}
    </li>
  );
}

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function ClientWeeklySummary() {
  useProjectStore();
  const [offset, setOffset] = useState(0); // 0 = current week, 1 = last week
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

  // Current window data
  const stagesCompleted = allStages
    .filter(s => s.status === 'completed' && s.endDate && inRange(s.endDate, start, end))
    .map(s => ({ stage: s, project: projectsById.get(s.projectId) }))
    .filter(x => x.project);

  const docsReleased = allDocuments
    .filter(d => projectsById.has(d.projectId) && inRange(d.uploadedAt, start, end))
    .map(d => ({ doc: d, project: projectsById.get(d.projectId)! }));

  const visibleUpdatesThisWeek = activeProjects
    .flatMap(p => getProjectUpdates(p.id).filter(u => u.isClientVisible && inRange(u.createdAt, start, end)).map(u => ({ u, p })));

  // Previous window data for comparison
  const prevStagesCompleted = allStages.filter(s => s.status === 'completed' && s.endDate && inRange(s.endDate, prevStart, prevEnd)).length;
  const prevDocsReleased = allDocuments.filter(d => projectsById.has(d.projectId) && inRange(d.uploadedAt, prevStart, prevEnd)).length;
  const prevUpdates = activeProjects.flatMap(p => getProjectUpdates(p.id).filter(u => u.isClientVisible && inRange(u.createdAt, prevStart, prevEnd))).length;

  const currentActivity = stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length;
  const prevActivity = prevStagesCompleted + prevDocsReleased + prevUpdates;
  const activityDiff = currentActivity - prevActivity;

  // Em andamento
  const stagesInProgress = activeProjects.flatMap(p =>
    getProjectStages(p.id).filter(s => s.status === 'in_progress').map(s => ({ stage: s, project: p })),
  );

  // Depende de você
  const pendingApprovals = approvals
    .map(a => ({ a, project: projectsById.get(a.project_id) }))
    .filter(x => x.project);

  // Próximos passos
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

  const total =
    stagesCompleted.length +
    docsReleased.length +
    visibleUpdatesThisWeek.length +
    stagesInProgress.length +
    pendingApprovals.length +
    nextSteps.length;

  const advancedCount = stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length;
  const hasData = total > 0;

  // Quick select generator (last 8 weeks)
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

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-4">
        <motion.div {...fadeUp} className="flex flex-col md:flex-row md:items-end justify-between gap-4 max-w-[1600px] mx-auto w-full">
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
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Resumo semanal</h1>
          <p className="text-[12px] text-muted-foreground">
            {format(start, "dd MMM", { locale: ptBR })} – {format(end, "dd MMM yyyy", { locale: ptBR })} · <span className="tabular-nums text-foreground">{total}</span> {total === 1 ? 'item' : 'itens'} no período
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
                      "w-full text-left px-2 py-2 rounded-md transition-colors",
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

          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-300 shadow-sm">
            <button
              type="button"
              onClick={() => setOffset(o => o + 1)}
              className="inline-flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="w-[1px] h-4 bg-slate-300 mx-0.5" />
            <button
              type="button"
              onClick={() => setOffset(o => Math.max(0, o - 1))}
              disabled={offset === 0}
              className="inline-flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Próxima semana"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        </motion.div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 md:px-8 md:py-6 space-y-6">
        <div className="max-w-[1600px] mx-auto space-y-6 pb-24 md:pb-8">
          {/* Empty State / Vácuo de Informação */}
      {!hasData && (
        <motion.div {...fadeUp} className="flex flex-col items-center justify-center border border-dashed border-border bg-card/30 rounded-[12px] py-16 md:py-24 px-6 text-center">
          <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-5">
            <Activity className="h-8 w-8 text-muted-foreground/60" />
          </div>
          <p className="text-[15px] font-semibold text-foreground mb-1">Sem atividades nesta janela</p>
          <p className="text-[13px] text-muted-foreground max-w-[360px] mx-auto leading-relaxed mb-6">
            Não houve movimentações registradas para o período selecionado.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setOffset(o => o + 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <ChevronLeft className="h-4 w-4" />
              Ver semana anterior
            </button>
            <Link
              to="/client/projects"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm font-medium hover:bg-accent transition-colors"
            >
              Ver meus projetos
            </Link>
          </div>
        </motion.div>
      )}

      {hasData && (
        <>
          {/* Hero Section: Priority Actions (Depende de você) */}
          {pendingApprovals.length > 0 && (
            <motion.div {...fadeUp} className="space-y-4">
              <div className="flex items-center gap-2 px-1">
                <ShieldCheck className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Ações Prioritárias
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingApprovals.map(({ a, project }) => (
                  <div key={a.id} className="group relative overflow-hidden rounded-xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/50 dark:bg-amber-900/10 hover:shadow-md transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-500 font-bold">{project?.name}</p>
                        <h3 className="text-base font-semibold text-foreground leading-snug">{a.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">Aprovação pendente desde {format(new Date(a.created_at), "dd 'de' MMMM", { locale: ptBR })}</p>
                      </div>
                      <Link 
                        to={`/client/projects/${a.project_id}?tab=approvals`}
                        className="flex-shrink-0 h-10 px-4 rounded-lg bg-amber-500 text-white text-sm font-semibold flex items-center gap-2 hover:bg-amber-600 transition-colors shadow-sm"
                      >
                        Revisar e Aprovar
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Contextual Grid for other items */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <SummaryBlock
                label="O que avançou"
                count={stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length}
                icon={CheckCircle2}
                empty="Nada concluído nesta janela."
              >
                {stagesCompleted.map(({ stage, project }) => (
                  <Row
                    key={`s-${stage.id}`}
                    primary={`Etapa concluída: ${stage.name}`}
                    secondary={project!.name}
                    meta={format(new Date(stage.endDate), "dd MMM", { locale: ptBR })}
                    href={`/client/projects/${project!.id}`}
                  />
                ))}
                {docsReleased.map(({ doc, project }) => (
                  <Row
                    key={`d-${doc.id}`}
                    primary={`Documento liberado: ${doc.name}`}
                    secondary={project.name}
                    meta={format(new Date(doc.uploadedAt), "dd MMM", { locale: ptBR })}
                    href="/client/documents"
                  />
                ))}
                {visibleUpdatesThisWeek.map(({ u, p }) => (
                  <Row
                    key={`u-${u.id}`}
                    primary={u.title}
                    secondary={p.name}
                    meta={format(new Date(u.createdAt), "dd MMM", { locale: ptBR })}
                    href={`/client/projects/${p.id}`}
                  />
                ))}
              </SummaryBlock>

              <CollapsibleBlock
                label="Em execução"
                count={stagesInProgress.length}
                icon={Activity}
                empty="Nenhuma etapa em execução no momento."
              >
                {stagesInProgress.map(({ stage, project }) => (
                  <Row
                    key={stage.id}
                    primary={stage.name}
                    secondary={project.name}
                    meta={`${stage.progress}%`}
                    href={`/client/projects/${project.id}`}
                  />
                ))}
              </CollapsibleBlock>
            </div>

            <div className="space-y-6">
              <CollapsibleBlock
                label="Próximas etapas"
                count={nextSteps.length}
                icon={Flag}
                empty="Sem próximas etapas planejadas."
              >
                {nextSteps.map(({ stage, project }) => (
                  <li key={stage.id} className="group list-none">
                    <div className="flex flex-col gap-2 px-4 py-3 hover:bg-accent/40 transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium text-foreground">{stage.name}</p>
                          <p className="truncate text-[11px] text-muted-foreground">{project.name}</p>
                        </div>
                        {stage.startDate && (
                          <span className="text-[10px] tabular-nums text-muted-foreground/60 shrink-0">
                            {format(new Date(stage.startDate), "dd MMM", { locale: ptBR })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/client/projects/${project.id}`}
                          className="text-[10px] font-bold text-primary flex items-center gap-1 hover:underline"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Tirar dúvida
                        </Link>
                        <span className="text-muted-foreground/20 text-[10px]">|</span>
                        <span className="text-[10px] text-muted-foreground italic">
                          Previsto: {stage.startDate ? format(new Date(stage.startDate), "dd MMM") : 'A definir'}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </CollapsibleBlock>
            </div>
          </div>
        </>
      )}
        </div>
      </div>
    </div>
  );
}

function CollapsibleBlock({
  label,
  count,
  icon: Icon,
  empty,
  children,
}: {
  label: string;
  count: number;
  icon: typeof CheckCircle2;
  empty: string;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section className="space-y-2">
      <header className="flex items-center justify-between px-0.5">
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 group"
        >
          <Icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
          <h3 className="text-[12px] font-semibold tracking-tight text-foreground uppercase letter-spacing-wide" style={{ letterSpacing: '0.04em' }}>{label}</h3>
          <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform", !isOpen && "-rotate-90")} />
        </button>
        <span className="text-[10px] tabular-nums text-muted-foreground/60">
          {count.toString().padStart(2, '0')}
        </span>
      </header>
      {isOpen && (
        <div className="overflow-hidden rounded-[6px] border bg-card border-border">
          {count === 0 ? (
            <p className="px-4 py-3 text-[11px] text-muted-foreground">{empty}</p>
          ) : (
            <ul className="divide-y divide-border/60">{children}</ul>
          )}
        </div>
      )}
    </section>
  );
}