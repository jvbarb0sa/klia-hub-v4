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
      className="rounded-[8px] border border-border bg-card overflow-hidden relative"
    >
      {/* Progress accent line */}
      <div className="h-[3px] bg-border">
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

      <Link
        to={`/internal/projects/${project.id}`}
        className="block px-4 py-3.5 active:bg-accent/40 transition-colors"
      >
        <div className="flex items-start justify-between mb-2.5">
          <div className="min-w-0 flex-1 pr-8">
            <h3 className="text-[13px] font-semibold text-foreground truncate">{project.name}</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">{client?.company}</p>
          </div>
          <StatusBadge status={project.status} />
        </div>

        {/* Mini stage segments */}
        {stages.length > 0 && (
          <div className="flex gap-0.5 mb-2.5">
            {stages.map(stage => {
              const isCurrent = stage.id === project.currentStageId;
              return (
                <div
                  key={stage.id}
                  className="h-[3px] flex-1 rounded-full"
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

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="tabular-nums">{format(new Date(project.deadline), 'dd/MM/yy')}</span>
          {currentStage && (
            <span className="truncate max-w-[120px] text-foreground/60">{currentStage.name}</span>
          )}
          <span className="tabular-nums font-medium text-foreground">{formatCurrency(project.budget)}</span>
        </div>
      </Link>

      {/* Dropdown */}
      <div className="absolute top-4 right-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              <MoreHorizontal className="h-3.5 w-3.5" />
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
    </motion.div>
  );
}
