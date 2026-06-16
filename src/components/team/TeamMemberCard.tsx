import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, MoreHorizontal, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { TeamMember, StageStatus } from '@/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Stage {
  id: string;
  name: string;
  status: StageStatus;
  progress: number;
  projectId: string;
}

interface TeamMemberCardProps {
  member: TeamMember;
  stages: Stage[];
  projectNames: Record<string, string>;
  isOnline: boolean;
  index: number;
  onEdit: (m: TeamMember) => void;
  onDelete: (m: TeamMember) => void;
  onSpotlight: (m: TeamMember) => void;
}

export function TeamMemberCard({ member, stages, projectNames, isOnline, index, onEdit, onDelete, onSpotlight }: TeamMemberCardProps) {
  const initials = member.name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const activeStages = stages.filter(s => s.status === 'in_progress');
  const completedStages = stages.filter(s => s.status === 'completed');
  const projectCount = new Set(stages.map(s => s.projectId)).size;
  const active = activeStages.length;
  const completed = completedStages.length;
  const isOverloaded = active >= 4;
  const avgProgress = activeStages.length > 0
    ? Math.round(activeStages.reduce((a, s) => a + s.progress, 0) / activeStages.length)
    : 0;
  const hasAnyActivity = stages.length > 0;
  const emailValid = EMAIL_RE.test(member.email || '');
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.06, ease: 'easeOut' }}
      onClick={() => onSpotlight(member)}
      className={cn(
        "group flex flex-col bg-card border border-border rounded-[6px] p-4 cursor-pointer transition-colors",
        "hover:border-border/80 hover:bg-muted/40"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="relative shrink-0">
          <div className={cn(
            "flex items-center justify-center w-10 h-10 rounded-[6px]",
            isOnline ? "bg-emerald-500/8" : "bg-muted"
          )}>
            {member.avatar ? (
              <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-[6px] object-cover" />
            ) : (
              <span className={cn("text-[12px] font-bold font-mono-data", isOnline ? "text-emerald-600" : "text-foreground")}>
                {initials}
              </span>
            )}
          </div>
          {isOnline && (
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-[13px] font-semibold text-foreground" title={member.name}>{member.name}</p>
          <p className="truncate text-[12px] text-muted-foreground" title={member.role}>{member.role}</p>
        </div>
        <div onClick={(e) => e.stopPropagation()} className={cn(
          "shrink-0 transition-opacity",
          menuOpen ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        )}>
          <DropdownMenu onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
                aria-label="Mais ações"
              >
                <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onSelect={() => onSpotlight(member)}>Ver perfil</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onEdit(member)}>Editar</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onDelete(member)} className="text-destructive focus:text-destructive">
                Remover
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Resumo — sempre presente, padroniza o card */}
      <div className="mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">Resumo</p>
        {hasAnyActivity ? (
          <p className="text-[12px] font-mono-data tabular-nums">
            <span className={cn(isOverloaded ? "text-status-warning font-semibold" : active > 0 ? "text-foreground" : "text-muted-foreground/50")}>
              {active}
            </span>
            <span className="text-muted-foreground"> ativa{active !== 1 ? 's' : ''} · </span>
            <span className={cn(completed > 0 ? "text-foreground" : "text-muted-foreground/50")}>{completed}</span>
            <span className="text-muted-foreground"> feita{completed !== 1 ? 's' : ''} · </span>
            <span className={cn(projectCount > 0 ? "text-foreground" : "text-muted-foreground/50")}>{projectCount}</span>
            <span className="text-muted-foreground"> projeto{projectCount !== 1 ? 's' : ''}</span>
          </p>
        ) : (
          <p className="text-[12px] text-muted-foreground/70">Sem etapas atribuídas</p>
        )}
      </div>

      {/* Carga de trabalho — só aparece quando há etapas ativas */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">Carga de trabalho</span>
          {active > 0 && (
            <span className="text-[11px] font-mono-data tabular-nums text-foreground">{avgProgress}%</span>
          )}
        </div>
        {active > 0 ? (
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full", isOverloaded ? "bg-status-warning" : "bg-foreground/70")}
              style={{ width: `${Math.min(avgProgress, 100)}%` }}
            />
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground/70">Sem etapa ativa</p>
        )}
        {isOverloaded && (
          <p className="mt-1.5 text-[10px] text-status-warning">
            Sobrecarga · {active} etapas simultâneas
          </p>
        )}
      </div>

      {/* Contato */}
      <div className="mt-auto pt-3 border-t border-border">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">Contato</p>
        {member.email && emailValid ? (
          <a
            href={`mailto:${member.email}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
            style={{ textDecoration: 'none' }}
          >
            <Mail className="h-3 w-3 shrink-0" />
            <span className="truncate text-[11px]" title={member.email}>{member.email}</span>
          </a>
        ) : (
          <span className="flex items-center gap-1.5 text-status-warning/90" title={member.email || 'Sem e-mail'}>
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span className="truncate text-[11px]">{member.email ? 'E-mail inválido' : 'Sem e-mail cadastrado'}</span>
          </span>
        )}
      </div>
    </motion.div>
  );
}
