import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { TeamMember } from '@/types';

interface Stage {
  id: string;
  name: string;
  status: string;
  progress: number;
  projectId: string;
  leaderId: string;
  memberIds: string[];
}

interface TeamWorkloadChartProps {
  members: TeamMember[];
  stages: Stage[];
  overloadThreshold?: number;
}

/**
 * Carga da equipe — lista densa decisória.
 * Sem gráfico decorativo: cada linha mostra membro, ativas/total e barra inline.
 * Quem tem zero é agrupado em rodapé discreto.
 */
export function TeamWorkloadChart({ members, stages, overloadThreshold = 4 }: TeamWorkloadChartProps) {
  const [expanded, setExpanded] = useState(false);

  const rows = useMemo(() => {
    return members
      .map(m => {
        const memberStages = stages.filter(s => s.leaderId === m.id || s.memberIds.includes(m.id));
        const active = memberStages.filter(s => s.status === 'in_progress').length;
        const total = memberStages.length;
        return { id: m.id, name: m.name, active, total };
      })
      .sort((a, b) => b.active - a.active || b.total - a.total);
  }, [members, stages]);

  if (rows.length === 0) return null;

  const withLoad = rows.filter(r => r.total > 0);
  const idle = rows.filter(r => r.total === 0);
  const maxTotal = Math.max(overloadThreshold + 1, ...withLoad.map(r => r.total), 1);
  const visible = expanded ? withLoad : withLoad.slice(0, 6);
  const limitLeft = (overloadThreshold / maxTotal) * 100;

  return (
    <div className="bg-card border border-border rounded-[6px] overflow-hidden">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between px-4 py-3 md:py-0 md:h-11 border-b border-border bg-muted/10">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h3 className="text-[13px] font-semibold text-foreground uppercase tracking-wider">Carga da equipe</h3>
          <span className="text-[11px] text-muted-foreground">Etapas por membro</span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-muted/40 border border-border/50">
            <span className="w-1.5 h-1.5 rounded-[1px] bg-primary inline-block" />
            <span>Ativas</span>
          </span>
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-muted/40 border border-border/50">
            <span className="w-1.5 h-1.5 rounded-[1px] bg-muted-foreground/30 inline-block" />
            <span>Demais</span>
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span className="px-2 py-0.5 rounded-[4px] bg-muted/40 border border-border/50 font-mono-data font-semibold">
            Limite recomendado: {overloadThreshold}
          </span>
        </div>
      </div>

      <div className="divide-y divide-border">
        {visible.map(r => {
          const isOver = r.active >= overloadThreshold;
          const others = Math.max(0, r.total - r.active);
          const activePct = (r.active / maxTotal) * 100;
          const othersPct = (others / maxTotal) * 100;
          return (
            <div 
              key={r.id} 
              className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.2fr)_minmax(130px,150px)_minmax(200px,1.5fr)] items-center gap-x-4 gap-y-2 px-4 py-3 md:py-0 md:h-10 sm:h-9 hover:bg-muted/10 transition-colors duration-150"
            >
              <span className="truncate text-[13px] font-medium text-foreground" title={r.name}>
                {r.name}
              </span>
              <span className="text-[11px] font-mono-data tabular-nums text-right md:text-left">
                <span className={cn(isOver ? "text-status-warning font-semibold" : r.active > 0 ? "text-foreground" : "text-muted-foreground/50")}>
                  {r.active}
                </span>
                <span className="text-muted-foreground"> ativa{r.active !== 1 ? 's' : ''} · </span>
                <span className="text-foreground">{r.total}</span>
                <span className="text-muted-foreground"> {r.total !== 1 ? 'totais' : 'total'}</span>
              </span>
              <div className="relative h-2.5 w-full bg-muted/30 rounded-[3px] border border-border/30 overflow-hidden col-span-2 md:col-span-1">
                <div className="absolute inset-y-0 left-0 flex w-full">
                  <div
                    className={cn("h-full transition-all duration-300", isOver ? "bg-status-warning" : "bg-primary")}
                    style={{ width: `${activePct}%` }}
                    title={`${r.active} ativas`}
                  />
                  <div
                    className="h-full bg-muted-foreground/20 transition-all duration-300"
                    style={{ width: `${othersPct}%` }}
                    title={`${others} outras`}
                  />
                </div>
                {/* Limit marker */}
                <div
                  className="absolute top-0 bottom-0 w-[1.5px] bg-foreground/30 border-l border-dashed border-background"
                  style={{ left: `${limitLeft}%` }}
                  title={`Limite recomendado: ${overloadThreshold} ativas`}
                />
              </div>
            </div>
          );
        })}

        {withLoad.length > 6 && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-full h-10 sm:h-9 px-4 text-left text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
          >
            {expanded ? 'Mostrar menos' : `Mostrar mais ${withLoad.length - 6}`}
          </button>
        )}

        {idle.length > 0 && (
          <div className="px-4 py-3 bg-muted/5 border-t border-border flex flex-col sm:flex-row sm:items-center gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 text-foreground/80 font-medium shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/45" />
              <span>Ociosidade potencial</span>
              <span className="px-1.5 py-0.5 rounded-[4px] bg-muted/40 border border-border/40 text-[10px] font-mono-data text-muted-foreground font-semibold shrink-0">
                {idle.length} profissional{idle.length !== 1 ? 'is' : ''}
              </span>
            </div>
            <span className="hidden sm:inline text-muted-foreground/30">|</span>
            <span className="truncate text-muted-foreground/85" title={idle.map(i => i.name).join(', ')}>
              Sem etapas atribuídas: {idle.map(i => i.name).join(', ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

