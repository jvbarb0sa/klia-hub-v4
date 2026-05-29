import { Mail, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TeamMember, StageStatus } from '@/types';

interface Stage {
  id: string;
  name: string;
  status: StageStatus;
  progress: number;
  projectId: string;
}

interface TeamMemberRowProps {
  member: TeamMember;
  stages: Stage[];
  projectNames: Record<string, string>;
  isOnline: boolean;
  onEdit: (m: TeamMember) => void;
  onDelete: (m: TeamMember) => void;
  onSpotlight: (m: TeamMember) => void;
}

export function TeamMemberRow({ member, stages, isOnline, onEdit, onDelete, onSpotlight }: TeamMemberRowProps) {
  const initials = member.name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const active = stages.filter(s => s.status === 'in_progress').length;
  const completed = stages.filter(s => s.status === 'completed').length;
  const isOverloaded = active >= 4;
  const projectCount = new Set(stages.map(s => s.projectId)).size;

  return (
    <div
      onClick={() => onSpotlight(member)}
      className="group grid grid-cols-[auto_minmax(0,2fr)_minmax(0,1.6fr)_72px_72px_72px_auto] items-center gap-3 px-3 h-12 border-b border-border last:border-b-0 cursor-pointer hover:bg-muted/40 transition-colors"
    >
      {/* Avatar + presence */}
      <div className="relative shrink-0">
        <div className={cn(
          "flex items-center justify-center w-7 h-7 rounded-[6px]",
          isOnline ? "bg-emerald-500/8" : "bg-muted"
        )}>
          {member.avatar ? (
            <img src={member.avatar} alt={member.name} className="w-7 h-7 rounded-[6px] object-cover" />
          ) : (
            <span className={cn("text-[10px] font-bold font-mono-data", isOnline ? "text-emerald-600" : "text-foreground")}>{initials}</span>
          )}
        </div>
        {isOnline && (
          <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border-[1.5px] border-background" />
        )}
      </div>

      {/* Name + role */}
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-foreground" title={member.name}>{member.name}</p>
        <p className="truncate text-[11px] text-muted-foreground" title={member.role}>{member.role}</p>
      </div>

      {/* Email */}
      <a
        href={`mailto:${member.email}`}
        onClick={(e) => e.stopPropagation()}
        className="min-w-0 flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground"
        style={{ textDecoration: 'none' }}
      >
        <Mail className="h-3 w-3 shrink-0" />
        <span className="truncate">{member.email}</span>
      </a>

      {/* Active stages */}
      <div className="text-right">
        <span className={cn(
          "text-[12px] font-mono-data tabular-nums",
          isOverloaded ? "text-status-warning font-semibold" : active > 0 ? "text-foreground" : "text-muted-foreground/50"
        )}>
          {active}
        </span>
        <span className="text-[10px] text-muted-foreground/60 ml-1">ativas</span>
      </div>

      {/* Completed */}
      <div className="text-right">
        <span className="text-[12px] font-mono-data tabular-nums text-muted-foreground">{completed}</span>
        <span className="text-[10px] text-muted-foreground/60 ml-1">feitas</span>
      </div>

      {/* Projects */}
      <div className="text-right">
        <span className="text-[12px] font-mono-data tabular-nums text-muted-foreground">{projectCount}</span>
        <span className="text-[10px] text-muted-foreground/60 ml-1">proj</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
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
  );
}