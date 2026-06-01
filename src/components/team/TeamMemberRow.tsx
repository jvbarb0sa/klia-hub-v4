import { useState } from 'react';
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
  const hasAnyActivity = stages.length > 0;
  const emailValid = EMAIL_RE.test(member.email || '');
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      onClick={() => onSpotlight(member)}
      className="group flex flex-col gap-2 px-3 py-3 md:grid md:grid-cols-[auto_minmax(180px,1.4fr)_minmax(180px,1.2fr)_minmax(260px,1.4fr)_28px] md:items-center md:gap-3 md:py-0 md:h-12 border-b border-border last:border-b-0 cursor-pointer hover:bg-muted/40 transition-colors"
    >
      {/* Mobile row 1: avatar + name/role + menu */}
      <div className="flex items-center gap-3 md:contents">
      {/* Avatar + presence */}
      <div className="relative shrink-0">
        <div className={cn(
          "flex items-center justify-center w-9 h-9 md:w-7 md:h-7 rounded-[6px]",
          isOnline ? "bg-emerald-500/8" : "bg-muted"
        )}>
          {member.avatar ? (
            <img src={member.avatar} alt={member.name} className="w-9 h-9 md:w-7 md:h-7 rounded-[6px] object-cover" />
          ) : (
            <span className={cn("text-[11px] md:text-[10px] font-bold font-mono-data", isOnline ? "text-emerald-600" : "text-foreground")}>{initials}</span>
          )}
        </div>
        {isOnline && (
          <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border-[1.5px] border-background" />
        )}
      </div>

      {/* Name + role */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] md:text-[13px] font-semibold md:font-medium text-foreground" title={member.name}>{member.name}</p>
        <p className="truncate text-[12px] md:text-[11px] text-muted-foreground" title={member.role}>{member.role}</p>
      </div>
      {/* Mobile-only menu trigger inside row 1 */}
      <div onClick={(e) => e.stopPropagation()} className="md:hidden">
        <DropdownMenu onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-muted" aria-label="Mais ações">
              <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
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

      {/* Email (or invalid state) */}
      {member.email && emailValid ? (
        <a
          href={`mailto:${member.email}`}
          onClick={(e) => e.stopPropagation()}
          className="min-w-0 flex items-center gap-1.5 text-[12px] md:text-[11px] text-muted-foreground hover:text-foreground pl-12 md:pl-0"
          style={{ textDecoration: 'none' }}
        >
          <Mail className="h-3 w-3 shrink-0" />
          <span className="truncate" title={member.email}>{member.email}</span>
        </a>
      ) : (
        <span className="min-w-0 flex items-center gap-1.5 text-[12px] md:text-[11px] text-status-warning/90 pl-12 md:pl-0" title={member.email || 'Sem e-mail'}>
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span className="truncate">{member.email ? 'E-mail inválido' : 'Sem e-mail'}</span>
        </span>
      )}

      {/* Indicadores */}
      {hasAnyActivity ? (
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-1.5 pl-12 md:pl-0">
          <MetricBadge value={active} label={active === 1 ? 'Ativa' : 'Ativas'} tone={isOverloaded ? 'warning' : active > 0 ? 'primary' : 'muted'} />
          <MetricBadge value={completed} label={completed === 1 ? 'Feita' : 'Feitas'} tone={completed > 0 ? 'neutral' : 'muted'} />
          <MetricBadge value={projectCount} label={projectCount === 1 ? 'Projeto' : 'Projetos'} tone={projectCount > 0 ? 'neutral' : 'muted'} />
        </div>
      ) : (
        <span className="text-left md:text-right text-[11px] text-muted-foreground/70 italic pl-12 md:pl-0">Sem etapas ativas</span>
      )}

      {/* Actions menu — desktop only (mobile lives in row 1) */}
      <div onClick={(e) => e.stopPropagation()} className={cn(
        "hidden md:flex justify-end transition-opacity",
        menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
      )}>
        <DropdownMenu onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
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
  );
}

function MetricBadge({ value, label, tone }: { value: number; label: string; tone: 'primary' | 'warning' | 'neutral' | 'muted' }) {
  const toneCls = {
    primary: 'border-primary/30 bg-primary/8 text-primary',
    warning: 'border-status-warning/30 bg-status-warning/8 text-status-warning',
    neutral: 'border-border bg-muted/40 text-foreground',
    muted: 'border-border bg-transparent text-muted-foreground/50',
  }[tone];
  return (
    <span className={cn(
      "inline-flex items-center gap-1 h-6 px-2 rounded-[4px] border text-[10px] font-medium",
      toneCls
    )}>
      <span className="font-mono-data tabular-nums font-semibold">{value}</span>
      <span className="opacity-80">{label}</span>
    </span>
  );
}