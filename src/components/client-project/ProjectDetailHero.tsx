import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { StageProgress } from '@/components/StageProgress';
import { OperationalInsight } from '@/components/OperationalInsight';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { ArrowLeft, FileDown, Loader2, QrCode } from 'lucide-react';
import { getClient } from '@/stores/clientStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import QRCode from 'react-qr-code';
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

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/client/projects" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Obras
        </Link>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-10 w-10 sm:h-8 sm:w-8 p-0 rounded-full border-border/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] text-foreground/80 hover:text-foreground hover:bg-accent transition-all duration-200">
                <QrCode className="h-[18px] w-[18px] sm:h-4 sm:w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[280px] p-5 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] border-border/60 bg-background/85 backdrop-blur-2xl rounded-[16px]">
              <div className="flex flex-col items-center text-center space-y-5">
                <div className="p-3.5 bg-white rounded-[14px] shadow-sm border border-border/40">
                  <QRCode value={currentUrl} size={150} style={{ height: "auto", maxWidth: "100%", width: "100%" }} />
                </div>
                <div className="space-y-1.5 px-1">
                  <h4 className="font-semibold text-[15px] leading-tight text-foreground tracking-tight">Leve a obra com você</h4>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    Aponte a câmera do celular para baixar relatórios ou enviar fotos de onde estiver.
                  </p>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Button variant="outline" size="sm" onClick={onGenerateReport} disabled={generatingReport} className="h-10 sm:h-8 gap-1.5 border-border/80 shadow-sm text-foreground/90 font-bold hover:bg-accent/50">
            {generatingReport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-4 w-4" />}
            Relatório
          </Button>
        </div>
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
