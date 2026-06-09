import { useState, useMemo } from 'react';
import type { TimelineEntry, TimelineEntryType } from '@/types';
import { getUpdateComments, getProjectStages } from '@/stores/projectStore';
import { getTeamMember } from '@/stores/teamStore';
import { getStoreClients } from '@/stores/clientStore';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronDown, MessageSquare, CheckSquare, Eye, EyeOff, FileText, Phone, Layers, ArrowRight } from 'lucide-react';

interface UpdateTimelineProps {
  entries: TimelineEntry[];
  showVisibility?: boolean;
  className?: string;
}

const typeConfig: Record<TimelineEntryType, { icon: typeof MessageSquare; label: string; badge: string; iconBg: string; iconColor: string; badgeBg: string; badgeText: string }> = {
  update:       { icon: MessageSquare, label: 'Feed',        badge: 'Atualização', iconBg: 'bg-blue-500/10',    iconColor: 'text-blue-500',    badgeBg: 'bg-blue-500/10',    badgeText: 'text-blue-600' },
  stage_change: { icon: Layers,        label: 'Marcos',      badge: 'Etapa',        iconBg: 'bg-primary/10',     iconColor: 'text-primary',     badgeBg: 'bg-primary/10',     badgeText: 'text-primary' },
  document:     { icon: FileText,      label: 'Documentos',    badge: 'Documento',    iconBg: 'bg-amber-500/10',   iconColor: 'text-amber-500',   badgeBg: 'bg-amber-500/10',   badgeText: 'text-amber-600 dark:text-amber-400' },
  call:         { icon: Phone,         label: 'Chamadas',      badge: 'Chamada',      iconBg: 'bg-violet-500/10',  iconColor: 'text-violet-500',  badgeBg: 'bg-violet-500/10',  badgeText: 'text-violet-600 dark:text-violet-400' },
  checklist:    { icon: CheckSquare,   label: 'Checklist',     badge: 'Checklist',    iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-500', badgeBg: 'bg-emerald-500/10', badgeText: 'text-emerald-600' },
};

function resolvePersonName(id: string): string {
  const member = getTeamMember(id);
  if (member) return member.name;
  const client = getStoreClients().find(c => c.id === id);
  if (client) return client.name;
  return 'Equipe';
}

function deriveConsequence(entry: TimelineEntry): string | null {
  const stages = getProjectStages(entry.projectId);
  const stageId = entry.metadata?.stageId;
  const current = stageId ? stages.find(s => s.id === stageId) : undefined;
  const next = current ? stages.find(s => s.order === current.order + 1) : undefined;

  switch (entry.type) {
    case 'stage_change': {
      const isCompleted = /conclu/i.test(entry.title);
      if (isCompleted) {
        return next
          ? `A obra avança para ${next.name.toLowerCase()}.`
          : 'Última etapa do projeto concluída — obra finalizada.';
      }
      return current ? `Trabalhos de ${current.name.toLowerCase()} em andamento.` : null;
    }
    case 'checklist':
      return current
        ? `Aumenta o progresso da etapa ${current.name.toLowerCase()}.`
        : 'Aumenta o progresso da etapa atual.';
    case 'document':
      return 'Documento incorporado ao acervo do projeto e disponível para consulta.';
    case 'call':
      return 'Decisões e alinhamentos registrados em ata da reunião.';
    case 'update':
      if (current) return `Atualiza o status da etapa ${current.name.toLowerCase()}.`;
      return null;
    default:
      return null;
  }
}

type FilterValue = 'all' | TimelineEntryType;

const CONTENT_TRUNCATE_LENGTH = 120;

export function UpdateTimeline({ entries, showVisibility = false, className }: UpdateTimelineProps) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const counts: Record<string, number> = useMemo(() => {
    const c: Record<string, number> = { all: entries.length };
    for (const e of entries) c[e.type] = (c[e.type] || 0) + 1;
    return c;
  }, [entries]);

  const filtered = activeFilter === 'all' ? entries : entries.filter(e => e.type === activeFilter);

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEntry[]>();
    for (const entry of filtered) {
      const key = format(new Date(entry.createdAt), 'yyyy-MM-dd');
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(entry);
    }
    return map;
  }, [filtered]);

  if (!entries.length) {
    return (
      <div className={cn('text-center py-12 text-muted-foreground text-sm', className)}>
        Nenhuma atualização ainda.
      </div>
    );
  }

  const filters: { value: FilterValue; label: string; icon?: typeof MessageSquare }[] = [
    { value: 'all', label: 'Todas' },
    ...Object.entries(typeConfig).map(([key, cfg]) => ({
      value: key as FilterValue,
      label: cfg.label,
      icon: cfg.icon,
    })),
  ];

  return (
    <div className={cn('space-y-0', className)}>
      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5 mb-6">
        {filters.map((f) => {
          const count = counts[f.value] || 0;
          if (f.value !== 'all' && count === 0) return null;
          const isActive = activeFilter === f.value;
          const Icon = f.icon;
          return (
            <button
              key={f.value}
              onClick={() => setActiveFilter(f.value)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {Icon && <Icon className="h-3 w-3" />}
              {f.label}
              <span className={cn(
                'font-mono text-[10px] tabular-nums',
                isActive ? 'text-primary-foreground/70' : 'text-muted-foreground/60'
              )}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground text-sm">Nenhum item deste tipo.</div>
      ) : (
        <div className="space-y-6">
          {Array.from(grouped.entries()).map(([dateKey, dayEntries]) => {
            const dateLabel = format(new Date(dateKey), "dd 'de' MMMM, yyyy", { locale: ptBR });
            return (
              <div key={dateKey} className="space-y-2.5">
                {/* Date separator */}
                <div className="flex items-center gap-3 py-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 whitespace-nowrap">
                    {dateLabel}
                  </span>
                  <div className="flex-1 h-px bg-border/60" />
                </div>

                {/* Cards */}
                {dayEntries.map((entry) => (
                  <TimelineCard
                    key={entry.id}
                    entry={entry}
                    showVisibility={showVisibility}
                    isExpanded={expandedIds.has(entry.id)}
                    onToggleExpand={() => toggleExpand(entry.id)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Card component ── */

interface TimelineCardProps {
  entry: TimelineEntry;
  showVisibility: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

function TimelineCard({ entry, showVisibility, isExpanded, onToggleExpand }: TimelineCardProps) {
  const config = typeConfig[entry.type];
  const Icon = config.icon;
  const author = resolvePersonName(entry.authorId);
  const comments = entry.metadata?.updateId ? getUpdateComments(entry.metadata.updateId) : [];
  const needsTruncate = entry.content.length > CONTENT_TRUNCATE_LENGTH;
  const displayContent = needsTruncate && !isExpanded
    ? entry.content.slice(0, CONTENT_TRUNCATE_LENGTH) + '…'
    : entry.content;

  const isCritical = entry.type === 'stage_change' || /atraso|bloqueio|urgente/i.test(entry.title) || /atraso|bloqueio|urgente/i.test(entry.content);

  return (
    <div className={cn(
      'group relative rounded-lg border p-4 transition-all duration-200',
      isCritical 
        ? 'border-status-warning/40 bg-status-warning/5 shadow-[0_0_12px_-4px_rgba(245,158,11,0.1)]' 
        : 'border-border/50 bg-card hover:border-border hover:shadow-sm'
    )}>
      {isCritical && (
        <div className="absolute -left-px top-4 bottom-4 w-[3px] bg-status-warning rounded-r-full" />
      )}
      <div className="flex gap-3.5">
        {/* Icon */}
        <div className={cn('w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5', config.iconBg)}>
          <Icon className={cn('h-4 w-4', config.iconColor)} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold', config.badgeBg, config.badgeText)}>
                {config.badge}
              </span>
              <h4 className="text-sm font-medium text-foreground truncate">{entry.title}</h4>
            </div>
            {showVisibility && (
              <span className={cn(
                'shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                entry.isClientVisible
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-muted text-muted-foreground'
              )}>
                {entry.isClientVisible ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
                {entry.isClientVisible ? 'Visível' : 'Interno'}
              </span>
            )}
          </div>

          {/* Body */}
          <p className="text-sm text-muted-foreground leading-relaxed mb-2">
            {displayContent}
            {needsTruncate && (
              <button
                onClick={onToggleExpand}
                className="inline-flex items-center gap-0.5 ml-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
              >
                {isExpanded ? 'Ver menos' : 'Ver mais'}
                <ChevronDown className={cn('h-3 w-3 transition-transform', isExpanded && 'rotate-180')} />
              </button>
            )}
          </p>

          {/* Consequence */}
          {(() => {
            const consequence = deriveConsequence(entry);
            if (!consequence) return null;
            return (
              <div className="mt-1 mb-2 flex items-start gap-1.5 border-l-2 border-border pl-2.5 py-0.5">
                <ArrowRight className="h-3 w-3 text-muted-foreground/60 mt-[3px] shrink-0" strokeWidth={2} />
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">Consequência</span>
                  <p className="text-[12.5px] text-foreground/90 leading-snug">{consequence}</p>
                </div>
              </div>
            );
          })()}

          {/* Call metadata */}
          {entry.type === 'call' && entry.metadata?.attendees && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <span className="font-medium">Participantes:</span>
              <span>{entry.metadata.attendees.map(resolvePersonName).join(', ')}</span>
              {entry.metadata.callDuration && (
                <span className="font-mono text-[11px] tabular-nums">· {entry.metadata.callDuration}min</span>
              )}
            </div>
          )}

          {/* Document metadata */}
          {entry.type === 'document' && entry.metadata?.fileSize && (
            <span className="text-xs text-muted-foreground font-mono tabular-nums">{entry.metadata.fileSize}</span>
          )}

          {/* Footer */}
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground/70">
            <span className="font-medium text-muted-foreground">{author}</span>
            <span className="text-border">·</span>
            <span className="font-mono text-[11px] tabular-nums">
              {format(new Date(entry.createdAt), "HH:mm", { locale: ptBR })}
            </span>
            {comments.length > 0 && (
              <>
                <span className="text-border">·</span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  {comments.length}
                </span>
              </>
            )}
          </div>

          {/* Comments */}
          {comments.length > 0 && (
            <div className="mt-3 space-y-2 bg-muted/30 rounded-md p-3">
              {comments.map((comment) => (
                <div key={comment.id}>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-medium text-foreground">{comment.authorName}</span>
                    <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                      {format(new Date(comment.createdAt), "dd/MM HH:mm")}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{comment.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
