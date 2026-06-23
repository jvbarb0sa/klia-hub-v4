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
        "group flex flex-col bg-card border border-border rounded-[6px] p-4 cursor-pointer transition-all duration-150 min-h-[220px]",
        "hover:border-border/80 hover:bg-muted/15"
      )}
    >
      {/* Header (Membro -> Cargo) */}
      <div className="flex items-start gap-3 mb-4">
        <div className="relative shrink-0">
          <div className={cn(
            "flex items-center justify-center w-10 h-10 rounded-[4px] border transition-colors",
            isOnline ? "bg-emerald-500/10 border-emerald-500/30" : "bg-muted/80 border-border/80"
          )}>
            {member.avatar ? (
              <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-[4px] object-cover" />
            ) : (
              <span className={cn("text-[11px] font-bold font-mono-data tracking-tight", isOnline ? "text-emerald-700 dark:text-emerald-400" : "text-foreground/75")}>
                {initials}
              </span>
            )}
          </div>
          {isOnline && (
            <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-background" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-[13px] font-semibold text-foreground tracking-tight leading-tight" title={member.name}>{member.name}</p>
          <p className="truncate text-[11px] text-muted-foreground/80 mt-0.5" title={member.role}>{member.role}</p>
        </div>
        <div onClick={(e) => e.stopPropagation()} className={cn(
          "shrink-0 transition-opacity",
          menuOpen ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        )}>
          <DropdownMenu onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                className="h-7 w-7 rounded-[4px] flex items-center justify-center hover:bg-muted transition-colors focus-visible:ring-1 focus-visible:ring-primary/25"
                aria-label="Mais ações"
              >
                <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/80" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 border border-border shadow-none rounded-[4px] bg-card">
              <DropdownMenuItem onSelect={() => onSpotlight(member)} className="text-xs focus:bg-muted/50">Ver perfil</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onEdit(member)} className="text-xs focus:bg-muted/50">Editar</DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/60" />
              <DropdownMenuItem onSelect={() => onDelete(member)} className="text-xs text-destructive focus:text-destructive focus:bg-destructive/10">
                Remover
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Resumo */}
      <div className="mb-4">
        <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Resumo das atividades</p>
        {hasAnyActivity ? (
          <p className="text-[11.5px] font-mono-data tabular-nums text-foreground/85">
            <span className={cn("font-bold", isOverloaded ? "text-status-warning" : active > 0 ? "text-primary" : "text-muted-foreground/50")}>
              {active}
            </span>
            <span className="text-muted-foreground/75"> ativas · </span>
            <span className={cn("font-medium", completed > 0 ? "text-foreground" : "text-muted-foreground/50")}>{completed}</span>
            <span className="text-muted-foreground/75"> feitas · </span>
            <span className={cn("font-medium", projectCount > 0 ? "text-foreground" : "text-muted-foreground/50")}>{projectCount}</span>
            <span className="text-muted-foreground/75"> {projectCount === 1 ? 'projeto' : 'projetos'}</span>
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground/50 italic">Sem etapas atribuídas no momento</p>
        )}
      </div>

      {/* Carga de trabalho (sempre alinhada e com altura consistente para grid estável) */}
      <div className="mb-4 min-h-[52px] flex flex-col justify-end">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">Carga de trabalho</span>
          {active > 0 && (
            <span className="text-[11px] font-mono-data font-semibold text-foreground/90">{avgProgress}%</span>
          )}
        </div>
        
        <div className="w-full flex-1 flex flex-col justify-center">
          {active > 0 ? (
            <div className="space-y-1.5">
              <div className="h-2 w-full bg-muted/40 rounded-[3px] border border-border/30 overflow-hidden">
                <div
                  className={cn("h-full rounded-[1px] transition-all duration-300", isOverloaded ? "bg-status-warning" : "bg-primary")}
                  style={{ width: `${Math.min(avgProgress, 100)}%` }}
                />
              </div>
              {isOverloaded && (
                <p className="text-[9px] font-semibold text-status-warning uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-status-warning animate-pulse" />
                  <span>Sobrecarregado · {active} etapas simultâneas</span>
                </p>
              )}
            </div>
          ) : (
            <div className="flex select-none">
              <span className="text-[10px] font-mono-data font-semibold text-muted-foreground/40 bg-muted/20 border border-border/20 px-1.5 py-0.5 rounded-[4px] tracking-wide uppercase">
                Ocioso
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Contato (Membro -> Cargo -> Resumo -> Carga -> Contato) */}
      <div className="mt-auto pt-3 border-t border-border/50">
        <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1.5">Contato</p>
        {member.email && emailValid ? (
          <a
            href={`mailto:${member.email}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
            style={{ textDecoration: 'none' }}
          >
            <Mail className="h-3 w-3 text-muted-foreground/50 shrink-0" />
            <span className="truncate text-[11px]" title={member.email}>{member.email}</span>
          </a>
        ) : (
          <span className="flex items-center gap-1.5 text-status-warning/90 font-medium" title={member.email || 'Sem e-mail'}>
            <AlertCircle className="h-3 w-3 shrink-0 text-status-warning/70" />
            <span className="truncate text-[11px]">{member.email ? 'E-mail inválido' : 'Sem e-mail'}</span>
          </span>
        )}
      </div>
    </motion.div>
  );
}
