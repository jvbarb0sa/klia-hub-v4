import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { MoreHorizontal, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/utils';
import { getProjectStages } from '@/stores/projectStore';
import { computeProjectProgress } from '@/lib/projectProgress';
import { getClient } from '@/stores/clientStore';
import { motion } from 'framer-motion';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Project } from '@/types';

interface Props {
  project: Project;
  index: number;
  onEdit: (p: Project) => void;
  onDelete: (p: Project) => void;
}

export function ProjectMobileCard({ project, index, onEdit, onDelete }: Props) {
  const client = getClient(project.clientId);
  const progress = computeProjectProgress(project.id).value;
  const stages = getProjectStages(project.id);
  const currentStage = stages.find(s => s.id === project.currentStageId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      className="rounded-[6px] border border-border bg-card overflow-hidden"
    >
      {/* Progress accent line */}
      <div className="h-[4px] bg-border">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${progress}%`,
            background: progress >= 70
              ? 'hsl(var(--chart-2))'
              : progress < 30
                ? 'hsl(var(--destructive))'
                : 'hsl(var(--primary))',
          }}
        />
      </div>

      <div className="relative">
        {/* Dropdown — top-right, fora do Link para não competir com tap */}
        <div className="absolute top-3 right-3 z-dropdown">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/internal/projects/${project.id}`}>
                  <LayoutGrid className="h-4 w-4 mr-2" /> Ver projeto
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(project)}>
                <Pencil className="h-4 w-4 mr-2" /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(project)}>
                <Trash2 className="h-4 w-4 mr-2" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Link
          to={`/internal/projects/${project.id}`}
          className="block px-5 pt-5 pb-5 active:bg-accent/40 transition-colors"
        >
          {/* Row 1: título + reserva pro dropdown */}
          <h3 className="text-[17px] font-semibold text-foreground leading-tight tracking-[-0.01em] pr-10 truncate">
            {project.name}
          </h3>

          {/* Row 2: cliente + status (status nunca colide com dropdown) */}
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <p className="text-[13px] text-muted-foreground truncate min-w-0 flex-1">
              {client?.company}
            </p>
            <div className="shrink-0">
              <StatusBadge status={project.status} />
            </div>
          </div>

        {/* Mini stage segments */}
        {stages.length > 0 && (
          <div className="flex gap-[3px] mt-4 mb-3.5">
            {stages.map(stage => {
              const isCurrent = stage.id === project.currentStageId;
              return (
                <div
                  key={stage.id}
                  className="h-[5px] flex-1 rounded-full"
                  style={{
                    background: stage.status === 'completed'
                      ? 'hsl(var(--chart-2))'
                      : isCurrent
                        ? 'hsl(var(--primary))'
                        : 'hsl(var(--border))',
                    opacity: stage.status === 'completed' || isCurrent ? 1 : 0.5,
                  }}
                />
              );
            })}
          </div>
        )}

          {/* Row 3: meta */}
          <div className="flex items-center justify-between gap-2 text-[13px] mt-3">
            <span className="tabular-nums text-muted-foreground shrink-0">
              {format(new Date(project.deadline), 'dd/MM/yy')}
            </span>
            {currentStage && (
              <span className="truncate text-muted-foreground/80 min-w-0 flex-1 text-center px-2 text-[12px]">
                {currentStage.name}
              </span>
            )}
            <span className="tabular-nums font-semibold text-foreground shrink-0">
              {formatCurrency(project.budget)}
            </span>
          </div>
        </Link>
      </div>
    </motion.div>
  );
}
