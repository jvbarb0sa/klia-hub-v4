import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MoreHorizontal, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency } from '@/lib/utils';
import { getProjectStages, getProjectSpent } from '@/stores/projectStore';
import { computeProjectProgress } from '@/lib/projectProgress';
import { getClient } from '@/stores/clientStore';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Project } from '@/types';

interface Props {
  project: Project;
  onEdit: (p: Project) => void;
  onDelete: (p: Project) => void;
}

export function ProjectTableRow({ project, onEdit, onDelete }: Props) {
  const client = getClient(project.clientId);
  const progress = computeProjectProgress(project.id).value;
  const stages = getProjectStages(project.id);
  const currentStage = stages.find(s => s.id === project.currentStageId);
  const spent = getProjectSpent(project.id);
  const overBudget = spent > project.budget;

  return (
    <tr className="group hover:bg-accent/30 transition-colors">
      <td className="px-4 py-3">
        <Link to={`/internal/projects/${project.id}`} className="text-[14px] font-semibold text-foreground hover:text-primary transition-colors">
          {project.name}
        </Link>
      </td>
      <td className="px-4 py-3 text-[13px] text-muted-foreground">{client?.company}</td>
      <td className="px-4 py-3"><StatusBadge status={project.status} /></td>
      <td className="px-4 py-3 text-[13px] text-muted-foreground">
        {currentStage?.name || <span className="text-muted-foreground/50">-</span>}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-[100px]">
          <div className="flex-1 h-[5px] bg-border rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${progress}%`,
                background: 'hsl(var(--foreground))',
              }}
            />
          </div>
          <span className="tabular-nums text-[12px] font-medium text-muted-foreground w-8 text-right">{progress}%</span>
        </div>
      </td>
      <td className="px-4 py-3 text-right hidden lg:table-cell">
        <p className="tabular-nums text-[13px] text-foreground">{formatCurrency(project.budget)}</p>
        <p className={`tabular-nums text-[11px] ${overBudget ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
          {formatCurrency(spent)} gasto
        </p>
      </td>
      <td className="px-4 py-3 text-right tabular-nums text-[13px] text-muted-foreground hidden lg:table-cell">
        {format(new Date(project.deadline), 'dd MMM yyyy', { locale: ptBR })}
      </td>
      <td className="px-3 py-3 text-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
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
      </td>
    </tr>
  );
}
