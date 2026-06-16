import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { StageProgress } from '@/components/StageProgress';
import { OperationalInsight } from '@/components/OperationalInsight';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { ArrowLeft, FileDown, Loader2 } from 'lucide-react';
import { getClient } from '@/stores/clientStore';
import type { Project, Stage } from '@/types';

interface ProjectDetailHeroProps {
  project: Project;
  stages: Stage[];
  progress: number;
  currentStage: Stage | undefined;
  nextStage: Stage | undefined;
  daysLeft: number;
  generatingReport: boolean;
  onGenerateReport: () => void;
}

export function ProjectDetailHero({
  project, stages, progress, currentStage, nextStage, daysLeft,
  generatingReport, onGenerateReport,
}: ProjectDetailHeroProps) {
  const completed = stages.filter(s => s.status === 'completed').length;
  const deadlineLabel =
    daysLeft < 0 ? `${Math.abs(daysLeft)}d atraso`
    : daysLeft === 0 ? 'vence hoje'
    : `${daysLeft}d restantes`;
  const deadlineTone =
    daysLeft < 0 ? 'text-status-risk'
    : daysLeft < 30 ? 'text-status-warning'
    : 'text-muted-foreground';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/client/projects" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Obras
        </Link>
        <Button variant="outline" size="sm" onClick={onGenerateReport} disabled={generatingReport} className="h-10 sm:h-8 gap-1.5 border-border/80 shadow-sm text-foreground/90 font-bold hover:bg-accent/50">
          {generatingReport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-4 w-4" />}
          Relatório
        </Button>
      </div>

      <div className="rounded-[6px] border border-border bg-card p-4 md:p-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-[17px] md:text-lg font-semibold text-foreground tracking-tight truncate">{project.name}</h1>
              <StatusBadge status={project.status} audience="client" />
            </div>
            <p className="text-[12px] text-muted-foreground max-w-2xl line-clamp-2">{project.description}</p>
          </div>

          <div className="flex items-center gap-4 md:gap-6 font-mono-data text-[12px] shrink-0">
            <div>
              <span className="text-muted-foreground/70">progresso</span>{' '}
              <span className="text-foreground tabular-nums">{progress}%</span>
              <span className="text-muted-foreground/60"> · {completed}/{stages.length}</span>
            </div>
            <div>
              <span className="text-muted-foreground/70">etapa</span>{' '}
              <span className="text-foreground">{currentStage?.name || '—'}</span>
            </div>
            <div>
              <span className="text-muted-foreground/70">prazo</span>{' '}
              <span className={cn('tabular-nums', deadlineTone)}>{deadlineLabel}</span>
            </div>
          </div>
        </div>

        <StageProgress stages={stages} currentStageId={project.currentStageId} className="mb-4" />
        <OperationalInsight stages={stages} progress={progress} project={project} />

        <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-[12px]">
          <div>
            <span className="text-muted-foreground/60">Entrega prevista</span>
            <p className="font-mono-data text-foreground mt-0.5">
              {format(new Date(project.deadline), "dd MMM yyyy", { locale: ptBR })}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground/60">Próxima etapa</span>
            <p className="text-foreground mt-0.5 truncate">{nextStage?.name || 'Concluído'}</p>
          </div>
          <div>
            <span className="text-muted-foreground/60">Cliente</span>
            <p className="text-foreground mt-0.5 truncate">{getClient(project.clientId)?.name || '—'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
