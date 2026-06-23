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

/* ── Progress Component removido em favor de barra horizontal no SpotlightCard ── */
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
        className={`group flex items-center gap-3.5 mt-5 p-3 md:p-4 rounded-[6px] border ${
          isUrgent ? 'border-amber-500/30 bg-amber-500/5' : 'border-border/60 bg-secondary/30'
        } transition-all duration-300 hover:bg-accent/40`}
      >
        <div className={`p-2 rounded-[6px] ${isUrgent ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-primary/10 text-primary'}`}>
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-mono-data uppercase tracking-[0.04em] text-muted-foreground mb-0.5">
            Ação necessária
          </p>
          <p className="text-[13px] font-medium text-foreground truncate">Aprovar “{oldestApproval.title}”</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[10px] font-mono-data text-muted-foreground">
            {days <= 0 ? 'aberta hoje' : `há ${days}d`}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary transition-transform group-hover:translate-x-1">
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
        className="group flex items-center gap-3.5 mt-5 p-3 md:p-4 rounded-[6px] border border-border/60 bg-secondary/30 transition-all duration-300 hover:bg-accent/40"
      >
        <div className="p-2 rounded-[6px] bg-primary/10 text-primary">
          <Flag className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-mono-data uppercase tracking-[0.04em] text-muted-foreground mb-0.5">
            Reta Final
          </p>
          <p className="text-[13px] font-medium text-foreground truncate">A obra está quase pronta ({progress}%)</p>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-medium text-primary transition-transform group-hover:translate-x-1">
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
    <div className="group relative bg-card border border-border/60 rounded-[6px] p-6 md:p-8 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
      {/* Subtle Glow */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-primary/5 blur-3xl transition-transform duration-500 group-hover:scale-110 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-8">
        
        {/* Left: Info */}
        <div className="flex-1 space-y-6">
          <div>
            <Link to={`/client/projects/${project.id}`} className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity">
              <h3 className="text-[24px] md:text-[32px] font-bold tracking-tight text-foreground leading-none">
                {project.name}
              </h3>
              <ChevronRight className="h-6 w-6 text-muted-foreground" />
            </Link>
            
            {currentStage && (
              <div className="mt-4 flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                </span>
                <span className="text-[14px] md:text-[15px] font-medium text-muted-foreground">
                  Etapa atual: <span className="text-foreground">{currentStage.name}</span>
                </span>
              </div>
            )}
            
            <div className="mt-3">
              <InsightLine stages={stages} progress={progress} project={project} />
            </div>
          </div>

          {/* Progress Bar */}
          <div className="max-w-md pt-3">
            <div className="flex items-center justify-between text-[11px] mb-2 font-mono-data uppercase tracking-[0.04em]">
              <span className="text-muted-foreground">Progresso da Obra</span>
              <span className="font-medium text-primary">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-secondary overflow-hidden rounded-full">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-primary rounded-full relative overflow-hidden"
              >
                <div 
                  className="absolute inset-0 w-[200%] h-full opacity-30" 
                  style={{ 
                    backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                    animation: 'shimmer 2s infinite linear' 
                  }} 
                />
              </motion.div>
            </div>
            <style>{`
              @keyframes shimmer {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(50%); }
              }
            `}</style>
          </div>
        </div>

        {/* Right: Metrics */}
        <div className="flex flex-row md:flex-col items-center md:items-end gap-4 shrink-0 mt-2 md:mt-0">
          <div className={`flex items-center gap-3.5 px-4 py-3 rounded-[6px] border ${
            daysLeft < 0 ? 'bg-destructive/5 border-destructive/20 text-destructive' : 
            daysLeft < 30 ? 'bg-amber-500/5 border-amber-500/20 text-amber-600 dark:text-amber-500' : 
            'bg-background border-border/60 text-foreground'
          }`}>
            <div className={`p-2.5 rounded-[6px] ${daysLeft < 0 ? 'bg-destructive/10' : daysLeft < 30 ? 'bg-amber-500/10' : 'bg-secondary'}`}>
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[20px] font-mono-data font-medium leading-none tracking-tight">
                {daysLeft < 0 ? Math.abs(daysLeft) : daysLeft}
              </div>
              <div className="text-[10px] font-mono-data uppercase tracking-[0.04em] text-muted-foreground mt-1">
                {daysLeft < 0 ? 'Dias Atrasado' : 'Dias Restantes'}
              </div>
            </div>
          </div>
        </div>

      </div>

      <SpotlightNextAction approvals={approvals} project={project} />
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
          <div className={`text-[12px] font-mono-data font-medium ml-3 shrink-0 ${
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

