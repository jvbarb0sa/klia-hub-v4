import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { differenceInCalendarDays } from 'date-fns';
import { ArrowRight, Sparkles, ShieldCheck, CheckCircle2, Flag } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getStoreProjects, getProjectStages } from '@/stores/projectStore';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';

type Recommendation = {
  icon: typeof ShieldCheck;
  label: string;
  title: string;
  why: string;
  href: string;
  cta: string;
  meta?: string;
  tone: 'urgent' | 'info' | 'calm';
};

function pickRecommendation(approvals: Array<{ id: string; title: string; project_id: string; created_at: string; stage_id: string | null }>): Recommendation | null {
  const projects = getStoreProjects();
  const projectsById = new Map(projects.map(p => [p.id, p]));
  const now = new Date();

  // 1) Pending approval (oldest first → most overdue)
  const oldestApproval = [...approvals].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )[0];

  if (oldestApproval) {
    const project = projectsById.get(oldestApproval.project_id);
    const stages = project ? getProjectStages(project.id) : [];
    const stage = stages.find(s => s.id === oldestApproval.stage_id);
    const nextStage = stage
      ? stages.sort((a, b) => a.order - b.order).find(s => s.order > stage.order)
      : undefined;
    const days = differenceInCalendarDays(now, new Date(oldestApproval.created_at));

    return {
      icon: ShieldCheck,
      label: 'Próxima ação recomendada',
      title: `Aprovar “${oldestApproval.title}”`,
      why: nextStage
        ? `Sua decisão libera a próxima etapa: ${nextStage.name}.`
        : project
          ? `Sua decisão destrava o avanço da obra ${project.name}.`
          : 'Sua decisão destrava o avanço da obra.',
      href: `/client/projects/${oldestApproval.project_id}?tab=approvals`,
      cta: 'Decidir agora',
      meta: days <= 0 ? 'aberta hoje' : `aguardando há ${days}d`,
      tone: days >= 3 ? 'urgent' : 'info',
    };
  }

  // 2) Stage near completion → acompanhar
  const activeProjects = projects.filter(p => !['completed', 'lost'].includes(p.status));
  const nearComplete = activeProjects
    .map(p => ({ project: p, progress: getProjectProgressWithChecklist(p.id) }))
    .filter(x => x.progress >= 80 && x.progress < 100)
    .sort((a, b) => b.progress - a.progress)[0];

  if (nearComplete) {
    const stages = getProjectStages(nearComplete.project.id);
    const current = stages.find(s => s.id === nearComplete.project.currentStageId) ?? stages[0];
    return {
      icon: Flag,
      label: 'Próxima ação recomendada',
      title: `Acompanhar a reta final de ${nearComplete.project.name}`,
      why: current
        ? `A etapa “${current.name}” está em ${nearComplete.progress}%. Reveja a timeline para antecipar a próxima decisão.`
        : `A obra está em ${nearComplete.progress}%. Reveja a timeline para antecipar a próxima decisão.`,
      href: `/client/projects/${nearComplete.project.id}`,
      cta: 'Ver obra',
      tone: 'calm',
    };
  }

  return null;
}

export function DashboardNextAction() {
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals-pending-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, title, project_id, created_at, stage_id')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  const rec = pickRecommendation(approvals as never);

  if (!rec) {
    return (
      <section className="space-y-2 w-full">
        <h2 className="text-[15px] font-semibold text-foreground">
          Próxima ação recomendada
        </h2>
        <div className="flex items-center gap-3 rounded-[6px] border border-border bg-card px-5 py-4">
          <CheckCircle2 className="h-4 w-4 text-[hsl(var(--status-success))]" />
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-foreground">Nada depende de você agora.</p>
            <p className="text-[11px] text-muted-foreground">A KL segue tocando a obra. Você será avisado quando precisar decidir algo.</p>
          </div>
        </div>
      </section>
    );
  }

  const Icon = rec.icon;
  const accent =
    rec.tone === 'urgent'
      ? 'border-l-[hsl(var(--status-warning))]'
      : rec.tone === 'info'
        ? 'border-l-foreground/70'
        : 'border-l-border';

  return (
    <section className="space-y-2 w-full">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-[15px] font-semibold text-foreground inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3" /> Próxima ação recomendada
        </h2>
        {rec.meta && (
          <span className="text-[10px] text-muted-foreground/60">{rec.meta}</span>
        )}
      </div>

      <Link
        to={rec.href}
        className={`group block rounded-[6px] border border-border/50 border-l-2 ${accent} bg-card/60 backdrop-blur-md px-5 py-4 transition-colors hover:bg-accent/40`}
      >
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-foreground">{rec.title}</p>
            <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{rec.why}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background transition-opacity group-hover:opacity-90">
            {rec.cta} <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </Link>
    </section>
  );
}