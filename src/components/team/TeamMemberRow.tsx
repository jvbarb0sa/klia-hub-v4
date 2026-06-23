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
      className="group flex flex-col gap-3 px-4 py-4 md:grid md:grid-cols-[auto_minmax(180px,1.4fr)_minmax(180px,1.2fr)_minmax(260px,1.4fr)_28px] md:items-center md:gap-3 md:px-3 md:py-0 md:h-12 border-b border-border last:border-b-0 cursor-pointer hover:bg-muted/20 transition-all duration-150 active:bg-muted/40"
    >
      {/* Mobile row 1: avatar + name/role + menu */}
      <div className="flex items-start gap-3 md:contents md:items-center">
        {/* Avatar + presence */}
        <div className="relative shrink-0">
          <div className={cn(
            "flex items-center justify-center w-10 h-10 md:w-7 md:h-7 rounded-[4px] border transition-colors",
            isOnline
              ? "bg-emerald-500/10 border-emerald-500/30"
              : "bg-muted/80 border-border/80"
          )}>
            {member.avatar ? (
              <img src={member.avatar} alt={member.name} className="w-10 h-10 md:w-7 md:h-7 rounded-[4px] object-cover" />
            ) : (
              <span className={cn(
                "text-[12px] md:text-[10px] font-bold font-mono-data tracking-tight select-none", 
                isOnline ? "text-emerald-700 dark:text-emerald-400" : "text-foreground/75"
              )}>
                {initials}
              </span>
            )}
          </div>
          {isOnline && (
            <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-background" />
          )}
        </div>

        {/* Name + role */}
        <div className="min-w-0 flex-1 pt-0.5 md:pt-0">
          <p className="truncate text-[14px] md:text-[12.5px] font-semibold text-foreground tracking-tight leading-tight" title={member.name}>
            {member.name}
          </p>
          <p className="truncate text-[12px] md:text-[11px] text-muted-foreground/80 mt-0.5 md:mt-0" title={member.role}>
            {member.role}
          </p>
        </div>

        {/* Mobile-only menu trigger inside row 1 */}
        <div onClick={(e) => e.stopPropagation()} className="md:hidden -mr-2">
          <DropdownMenu onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button className="h-10 w-10 rounded-md flex items-center justify-center hover:bg-muted active:bg-muted/80 focus-visible:ring-1 focus-visible:ring-primary/25" aria-label="Mais ações">
                <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 border border-border shadow-none rounded-[4px]">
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

      {/* Email (or invalid state) */}
      {member.email && emailValid ? (
        <a
          href={`mailto:${member.email}`}
          onClick={(e) => e.stopPropagation()}
          className="min-w-0 flex items-center gap-1.5 text-[12px] md:text-[11px] text-muted-foreground/85 hover:text-foreground transition-colors pl-[52px] md:pl-0"
          style={{ textDecoration: 'none' }}
        >
          <Mail className="h-3.5 w-3.5 md:h-3 md:w-3 text-muted-foreground/50 shrink-0" />
          <span className="truncate" title={member.email}>{member.email}</span>
        </a>
      ) : (
        <span className="min-w-0 flex items-center gap-1.5 text-[12px] md:text-[11px] text-status-warning/90 pl-[52px] md:pl-0 font-medium" title={member.email || 'Sem e-mail'}>
          <AlertCircle className="h-3.5 w-3.5 md:h-3 md:w-3 shrink-0 text-status-warning/70" />
          <span className="truncate">{member.email ? 'E-mail inválido' : 'Sem e-mail'}</span>
        </span>
      )}

      {/* Indicadores */}
      {hasAnyActivity ? (
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-1.5 pl-[52px] md:pl-0">
          <MetricBadge value={active} label={active === 1 ? 'ativa' : 'ativas'} tone={isOverloaded ? 'warning' : active > 0 ? 'primary' : 'muted'} />
          <MetricBadge value={completed} label={completed === 1 ? 'feita' : 'feitas'} tone={completed > 0 ? 'neutral' : 'muted'} />
          <MetricBadge value={projectCount} label={projectCount === 1 ? 'projeto' : 'projetos'} tone={projectCount > 0 ? 'neutral' : 'muted'} />
        </div>
      ) : (
        <div className="flex justify-start md:justify-end pl-[52px] md:pl-0 select-none">
          <span className="text-[10px] font-mono-data font-medium text-muted-foreground/50 uppercase tracking-wider bg-muted/40 border border-border/40 px-1.5 py-0.5 rounded-[4px]">
            Sem etapas ativas
          </span>
        </div>
      )}

      {/* Actions menu — desktop only (mobile lives in row 1) */}
      <div onClick={(e) => e.stopPropagation()} className={cn(
        "hidden md:flex justify-end transition-opacity",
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
          <DropdownMenuContent align="end" className="w-44 border border-border shadow-none rounded-[4px]">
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
  );
}

function MetricBadge({ value, label, tone }: { value: number; label: string; tone: 'primary' | 'warning' | 'neutral' | 'muted' }) {
  const toneCls = {
    primary: 'border-primary/20 bg-primary/5 text-primary',
    warning: 'border-status-warning/30 bg-status-warning/5 text-status-warning',
    neutral: 'border-border bg-muted/30 text-foreground/80',
    muted: 'border-border/40 bg-transparent text-muted-foreground/40',
  }[tone];
  return (
    <span className={cn(
      "inline-flex items-center gap-1 h-6 px-2 rounded-[3px] border text-[10px] font-medium tracking-tight uppercase",
      toneCls
    )}>
      <span className="font-mono-data tabular-nums font-bold text-[11px]">{value}</span>
      <span className="opacity-75 font-normal">{label}</span>
    </span>
  );
}