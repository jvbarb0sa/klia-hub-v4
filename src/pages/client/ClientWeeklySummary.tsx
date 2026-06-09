import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { endOfWeek, format, isWithinInterval, startOfWeek, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Activity, ChevronLeft, ChevronRight, Flag, TrendingUp } from 'lucide-react';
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

  const inRange = (d: string | Date) => {
    const dt = typeof d === 'string' ? new Date(d) : d;
    return isWithinInterval(dt, { start, end });
  };

  // O que avançou
  const stagesCompleted = allStages
    .filter(s => s.status === 'completed' && s.endDate && inRange(s.endDate))
    .map(s => ({ stage: s, project: projectsById.get(s.projectId) }))
    .filter(x => x.project);

  const docsReleased = allDocuments
    .filter(d => projectsById.has(d.projectId) && inRange(d.uploadedAt))
    .map(d => ({ doc: d, project: projectsById.get(d.projectId)! }));

  const visibleUpdatesThisWeek = activeProjects
    .flatMap(p => getProjectUpdates(p.id).filter(u => u.isClientVisible && inRange(u.createdAt)).map(u => ({ u, p })));

  // Em andamento
  const stagesInProgress = activeProjects.flatMap(p =>
    getProjectStages(p.id).filter(s => s.status === 'in_progress').map(s => ({ stage: s, project: p })),
  );

  // Depende de você
  const pendingApprovals = approvals
    .map(a => ({ a, project: projectsById.get(a.project_id) }))
    .filter(x => x.project);

  // Próximos passos: primeira pending de cada obra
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

  const advancedCount = stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length;

  const hasData = total > 0;

  // Auto-switch to last week if current is empty and we haven't manually navigated yet
  // Using a separate effect would be better for persistence, but for now we can just show a suggestion
  
  const kpis = [
    { label: 'Depende de você', value: pendingApprovals.length, icon: ShieldCheck, tone: pendingApprovals.length > 0 ? 'priority' as const : 'neutral' as const, hint: pendingApprovals.length > 0 ? 'Aprovações pendentes' : 'Nada pendente' },
    { label: 'Avançou', value: advancedCount, icon: CheckCircle2, tone: 'positive' as const, hint: advancedCount === 0 ? 'Sem entregas na janela' : `${stagesCompleted.length} etapa(s) · ${docsReleased.length} doc(s)` },
    { label: 'Em andamento', value: stagesInProgress.length, icon: Activity, tone: 'neutral' as const, hint: stagesInProgress.length === 0 ? 'Sem execução ativa' : 'Etapas em execução' },
    { label: 'Próximas etapas', value: nextSteps.length, icon: Flag, tone: 'neutral' as const, hint: nextSteps.length === 0 ? 'Nada planejado' : 'Por obra ativa' },
  ];

  return (
    <div className="p-5 md:p-8 space-y-6 max-w-[1600px] mx-auto pb-24 md:pb-8">
      <motion.div {...fadeUp} className="flex items-end justify-between border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-muted-foreground/70 font-medium">
            <TrendingUp className="h-3 w-3" />
            <span>{periodLabel}</span>
          </div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Resumo semanal</h1>
          <p className="text-[12px] text-muted-foreground">
            {format(start, "dd MMM", { locale: ptBR })} – {format(end, "dd MMM yyyy", { locale: ptBR })} · <span className="tabular-nums text-foreground">{total}</span> {total === 1 ? 'item' : 'itens'} no período
          </p>
        </div>
        <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOffset(o => o + 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setOffset(o => Math.max(0, o - 1))}
              disabled={offset === 0}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Próxima semana"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
        </div>
      </motion.div>

      {/* Executive strip */}
      <motion.div {...fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(k => {
          const Icon = k.icon;
          const toneDot = k.tone === 'priority' ? 'bg-amber-500' : k.tone === 'positive' ? 'bg-emerald-500' : 'bg-muted-foreground/40';
          const toneText = k.tone === 'priority' ? 'text-amber-600 dark:text-amber-400' : k.tone === 'positive' ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground';
          return (
            <div
              key={k.label}
              className={cn(
                'rounded-[6px] border bg-card px-4 py-3.5',
                k.tone === 'priority' && k.value > 0 ? 'border-l-[3px] border-l-amber-500 border-amber-400/60 dark:border-amber-500/40' : 'border-border',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.04em] font-medium text-muted-foreground">{k.label}</p>
                <Icon className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
              </div>
              <p className="text-[26px] font-semibold tabular-nums tracking-tight leading-none mt-2 text-foreground">{k.value}</p>
              <div className="flex items-center gap-1.5 mt-2">
                <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', toneDot)} />
                <p className={cn('text-[11px] leading-snug', toneText)}>{k.hint}</p>
              </div>
            </div>
          );
        })}
      </motion.div>

      {/* Two-column layout: priority left, context right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <SummaryBlock
            label="Depende de você"
            count={pendingApprovals.length}
            icon={ShieldCheck}
            empty="Nada depende de você agora."
            tone="priority"
          >
            {pendingApprovals.map(({ a, project }) => (
              <Row
                key={a.id}
                primary={`Aprovação: ${a.title}`}
                secondary={project!.name}
                meta={format(new Date(a.created_at), "dd MMM", { locale: ptBR })}
                href={`/client/projects/${a.project_id}?tab=approvals`}
              />
            ))}
          </SummaryBlock>

          <SummaryBlock
          label="O que avançou"
          count={stagesCompleted.length + docsReleased.length + visibleUpdatesThisWeek.length}
          icon={CheckCircle2}
          empty="Nada concluído nesta janela. A obra segue em execução."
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
        </div>

        <div className="space-y-5">
          <SummaryBlock
          label="O que está em andamento"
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
          </SummaryBlock>

          <SummaryBlock
          label="Próximos passos"
          count={nextSteps.length}
          icon={Flag}
          empty="Sem próximas etapas planejadas."
        >
          {nextSteps.map(({ stage, project }) => (
            <Row
              key={stage.id}
              primary={stage.name}
              secondary={project.name}
              meta={stage.startDate ? format(new Date(stage.startDate), "dd MMM", { locale: ptBR }) : undefined}
              href={`/client/projects/${project.id}`}
            />
          ))}
          </SummaryBlock>
        </div>
      </div>
    </div>
  );
}