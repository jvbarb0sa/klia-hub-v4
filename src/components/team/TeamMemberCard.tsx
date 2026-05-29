import { motion } from 'framer-motion';
import { Mail, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TeamMember } from '@/types';
import type { StageStatus } from '@/types';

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

const statusColor: Record<StageStatus, string> = {
  pending: 'bg-muted-foreground/40',
  in_progress: 'bg-emerald-500',
  completed: 'bg-primary',
  blocked: 'bg-destructive',
};

const statusLabel: Record<StageStatus, string> = {
  pending: 'Pendente',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  blocked: 'Bloqueada',
};

export function TeamMemberCard({ member, stages, projectNames, isOnline, index, onEdit, onDelete, onSpotlight }: TeamMemberCardProps) {
  const initials = member.name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const activeStages = stages.filter(s => s.status === 'in_progress');
  const avgProgress = activeStages.length > 0
    ? Math.round(activeStages.reduce((a, s) => a + s.progress, 0) / activeStages.length)
    : 0;
  const isOverloaded = stages.filter(s => s.status === 'in_progress').length >= 4;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.06, ease: 'easeOut' }}
      onClick={() => onSpotlight(member)}
      className={cn(
        "group bg-card border border-border rounded-[6px] p-5 cursor-pointer transition-all duration-200",
 "hover:border-border/80 hover:bg-muted/40 active:scale-[0.985]",
        isOverloaded && "border-amber-500/40"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3.5 mb-3">
        <div className="relative shrink-0">
          <div className={cn(
            "flex items-center justify-center w-12 h-12 rounded-[6px]",
            isOnline ? "bg-emerald-500/8" : "bg-muted"
          )}>
            {member.avatar ? (
              <img src={member.avatar} alt={member.name} className="w-12 h-12 rounded-[6px] object-cover" />
            ) : (
              <span className={cn("text-sm font-extrabold font-mono-data", isOnline ? "text-emerald-600" : "text-foreground")}>
                {initials}
              </span>
            )}
          </div>
          {/* Activity indicator */}
          {isOnline && (
            <div className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-[2.5px] border-card" />
          )}
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <div className="flex items-center gap-2">
            <p className="truncate text-[15px] font-bold text-foreground" title={member.name}>{member.name}</p>
            {isOnline && <span className="text-[10px] font-semibold text-emerald-500">online</span>}
          </div>
          <p className="truncate text-[13px] text-muted-foreground font-medium" title={member.role}>{member.role}</p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(member); }}
            className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
            aria-label="Editar"
          >
            <Pencil className="h-3 w-3 text-muted-foreground" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(member); }}
            className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-destructive/10 transition-colors"
            aria-label="Remover"
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </button>
        </div>
      </div>

      {/* Stage status dots */}
      {stages.length > 0 && (
        <div className="flex items-center gap-1.5 mb-3">
          {stages.slice(0, 6).map(s => (
            <div key={s.id} className="group/dot relative">
              <div className={cn("w-2.5 h-2.5 rounded-full", statusColor[s.status])} title={`${s.name} - ${statusLabel[s.status]}`} />
            </div>
          ))}
          {stages.length > 6 && (
            <span className="text-[10px] text-muted-foreground font-medium">+{stages.length - 6}</span>
          )}
          <span className="text-[10px] text-muted-foreground ml-auto">
            {stages.length} etapa{stages.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Workload bar */}
      {activeStages.length > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Carga de trabalho</span>
            <span className="text-[11px] font-bold font-mono-data text-foreground">{avgProgress}%</span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isOverloaded ? "bg-amber-500" : "bg-emerald-500"
              )}
              style={{ width: `${Math.min(avgProgress, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Overload warning */}
      {isOverloaded && (
        <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-md bg-amber-500/8 border border-amber-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            Carga elevada · {activeStages.length} etapas simultâneas
          </span>
        </div>
      )}

      {/* Email footer */}
      <div className="mt-auto pt-3 border-t border-border">
        <a
          href={`mailto:${member.email}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 transition-colors"
          style={{ textDecoration: 'none' }}
        >
          <div className="flex items-center justify-center shrink-0 bg-muted w-7 h-7 rounded-md">
            <Mail className="h-3 w-3 text-muted-foreground" />
          </div>
          <span className="truncate text-muted-foreground text-[11px]">{member.email}</span>
        </a>
      </div>
    </motion.div>
  );
}
