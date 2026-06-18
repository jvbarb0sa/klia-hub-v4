import { Link } from 'react-router-dom';
import { differenceInCalendarDays } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getProjectStages } from '@/stores/projectStore';
import { getProjectProgressWithChecklist, getStageProgressWithChecklist } from '@/stores/checklistStore';
import { getOperationalInsight } from '@/components/OperationalInsight';
import type { Project, Stage } from '@/types';
import { ArrowRight, ChevronRight, CheckCircle2, AlertTriangle, Clock, ShieldCheck, Flag } from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardProjectSpotlightProps {
  project: Project;
  otherProjects: Project[];
  now: Date;
  pendingApprovals?: number;
  approvalsHref?: string;
}

/* ── Progress Ring (Apple Activity-style) ── */
function ProgressRing({ progress, size = 44 }: { progress: number; size?: number }) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 drop-shadow-sm">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-foreground tabular-nums text-[12px] font-semibold">
        {progress}
      </span>
    </div>
  );
}

/* ── Insight line ── */
function InsightLine({ stages, progress, project }: { stages: Stage[]; progress: number; project: Project }) {
  const insight = getOperationalInsight(stages, progress, project);

  const iconMap: Record<string, React.ReactNode> = {
    positive: <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--status-success))]" />,
    warning: <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--status-warning))]" />,
    neutral: null,
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground text-[12px] font-medium">
      {iconMap[insight.tone]}
      {insight.text}
    </span>
  );
}

/* ── Next Action Inline ── */
type Approval = { id: string; title: string; project_id: string; created_at: string; stage_id: string | null };

function SpotlightNextAction({ approvals, project }: { approvals: Approval[]; project: Project }) {
  const now = new Date();
  const oldestApproval = [...approvals].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )[0];

  if (oldestApproval) {
    const days = differenceInCalendarDays(now, new Date(oldestApproval.created_at));
    const isUrgent = days >= 3;
    
    return (
      <Link
        to={`/client/projects/${oldestApproval.project_id}?tab=approvals`}
        className={`group flex items-center gap-4 mt-5 p-4 rounded-xl border ${
          isUrgent ? 'border-amber-500/30 bg-amber-500/5' : 'border-border/60 bg-secondary/30'
        } transition-all duration-300 hover:scale-[1.01] hover:bg-accent/40`}
      >
        <div className={`p-2 rounded-full ${isUrgent ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-primary/10 text-primary'}`}>
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
            Ação necessária
          </p>
          <p className="text-[14px] font-semibold text-foreground truncate">Aprovar “{oldestApproval.title}”</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] text-muted-foreground">
            {days <= 0 ? 'aberta hoje' : `há ${days}d`}
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary transition-transform group-hover:translate-x-1">
            Revisar <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </Link>
    );
  }

  // Se não houver aprovação, mas a obra estiver quase no fim
  const progress = getProjectProgressWithChecklist(project.id);
  if (progress >= 80 && progress < 100) {
    return (
      <Link
        to={`/client/projects/${project.id}`}
        className="group flex items-center gap-4 mt-5 p-4 rounded-xl border border-border/60 bg-secondary/30 transition-all duration-300 hover:scale-[1.01] hover:bg-accent/40"
      >
        <div className="p-2 rounded-full bg-primary/10 text-primary">
          <Flag className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
            Reta Final
          </p>
          <p className="text-[14px] font-semibold text-foreground truncate">A obra está quase pronta ({progress}%)</p>
        </div>
        <div className="flex items-center gap-1 text-[12px] font-semibold text-primary transition-transform group-hover:translate-x-1">
          Acompanhar <ArrowRight className="h-3 w-3" />
        </div>
      </Link>
    );
  }

  return null;
}

/* ── Main Spotlight Card ── */
function SpotlightCard({ project, now }: { project: Project; now: Date }) {
  const stages = getProjectStages(project.id);
  const progress = getProjectProgressWithChecklist(project.id);
  const daysLeft = differenceInCalendarDays(new Date(project.deadline), now);
  const currentStage = stages.find(s => s.status === 'in_progress');
  
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals-pending-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('id, title, project_id, created_at, stage_id')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Approval[];
    },
    staleTime: 30_000,
  });

  return (
    <div className="bg-card w-full rounded-2xl border border-border/60 shadow-sm transition-all duration-300 hover:shadow-md overflow-hidden relative">
      {/* Decoração sutil de fundo (Glassmorphism concept) */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none" />

      <div className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex-1 min-w-0 space-y-4">
            <div>
              <Link to={`/client/projects/${project.id}`} className="group inline-flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                <h3 className="truncate text-2xl md:text-[28px] font-bold tracking-tight text-foreground">
                  {project.name}
                </h3>
                <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </Link>
              
              {currentStage && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  <span className="text-[14px] font-medium text-muted-foreground">Etapa atual: <span className="text-foreground">{currentStage.name}</span></span>
                </div>
              )}
            </div>
            
            <InsightLine stages={stages} progress={progress} project={project} />
          </div>

          <div className="flex items-center gap-6 md:gap-8 shrink-0">
            <div className="flex flex-col items-center gap-1.5">
              <ProgressRing progress={progress} size={72} />
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Progresso
              </span>
            </div>
            
            <div className="w-px h-12 bg-border/60 hidden md:block" />
            
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5">
                {daysLeft < 0 ? (
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                ) : (
                  <Clock className="h-4 w-4 text-muted-foreground" />
                )}
                <span
                  className={`text-xl font-bold tracking-tight ${
                    daysLeft < 0
                      ? 'text-destructive'
                      : daysLeft < 30
                        ? 'text-[hsl(var(--status-warning))]'
                        : 'text-foreground'
                  }`}
                >
                  {daysLeft < 0 ? Math.abs(daysLeft) : daysLeft}
                </span>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-1">
                {daysLeft < 0 ? 'Dias atrasado' : 'Dias restantes'}
              </span>
            </div>
          </div>
        </div>

        <SpotlightNextAction approvals={approvals} project={project} />
      </div>
    </div>
  );
}

/* ── Compact card ── */
function CompactProjectCard({ project, now, index }: { project: Project; now: Date; index: number }) {
  const stages = getProjectStages(project.id);
  const progress = getProjectProgressWithChecklist(project.id);
  const daysLeft = differenceInCalendarDays(new Date(project.deadline), now);
  const currentStage = stages.find(s => s.status === 'in_progress');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.05 + index * 0.02 }}
    >
      <Link
        to={`/client/projects/${project.id}`}
        className="group block bg-card/50 backdrop-blur-sm border border-border/60 rounded-xl p-4 transition-all duration-300 hover:shadow-md hover:bg-card hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between mb-2">
          <h4 className="truncate text-[15px] font-bold text-foreground">{project.name}</h4>
          <span className="text-primary tabular-nums text-[13px] font-bold bg-primary/10 px-2 py-0.5 rounded-full">
            {progress}%
          </span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${currentStage ? 'bg-primary' : 'bg-muted-foreground'}`} aria-hidden />
            <span className="truncate text-muted-foreground">
              {currentStage ? currentStage.name : 'Aguardando'}
            </span>
          </div>
          <div className={`tabular-nums font-semibold ml-3 shrink-0 ${
            daysLeft < 0
              ? 'text-destructive'
              : daysLeft < 30
                ? 'text-[hsl(var(--status-warning))]'
                : 'text-muted-foreground'
          }`}>
            {daysLeft < 0 ? `${Math.abs(daysLeft)}d atr.` : `${daysLeft}d rest.`}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/* ── Export ── */
export function DashboardProjectSpotlight({ project, otherProjects, now }: DashboardProjectSpotlightProps) {
  return (
    <section className="space-y-4 w-full">
      <div className="flex items-center justify-between w-full px-1">
        <h2 className="text-[15px] font-semibold text-foreground tracking-tight">
          {otherProjects.length > 0 ? 'Obra em destaque' : 'Sua obra'}
        </h2>
        {otherProjects.length > 0 && (
          <Link
            to="/client/projects"
            className="group flex items-center gap-1 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todas <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      <SpotlightCard project={project} now={now} />

      {otherProjects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full pt-2">
          {otherProjects.map((p, i) => (
            <CompactProjectCard key={p.id} project={p} now={now} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

