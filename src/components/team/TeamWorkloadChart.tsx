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
    <div className="bg-card border border-border rounded-[6px]">
      <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between px-4 py-3 md:py-0 md:h-9 border-b border-border">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h3 className="text-[14px] md:text-[12px] font-semibold text-foreground">Carga da equipe</h3>
          <span className="text-[12px] md:text-[11px] text-muted-foreground">Etapas por membro</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] md:text-[10px] text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-primary inline-block" /> Ativas
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-muted-foreground/30 inline-block" /> Demais
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span>limite {overloadThreshold}</span>
        </div>
      </div>

      <div className="divide-y divide-border">
        {visible.map(r => {
          const isOver = r.active >= overloadThreshold;
          const others = Math.max(0, r.total - r.active);
          const activePct = (r.active / maxTotal) * 100;
          const othersPct = (others / maxTotal) * 100;
          return (
            <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(120px,140px)_minmax(160px,1fr)] items-center gap-x-3 gap-y-1.5 px-4 py-3 md:py-0 md:h-10 sm:h-8">
              <span className="truncate text-[14px] md:text-[12px] font-medium md:font-normal text-foreground" title={r.name}>{r.name}</span>
              <span className="text-[12px] md:text-[11px] font-mono-data tabular-nums text-right md:text-left">
                <span className={cn(isOver ? "text-status-warning font-semibold" : r.active > 0 ? "text-foreground" : "text-muted-foreground/50")}>
                  {r.active}
                </span>
                <span className="text-muted-foreground"> ativa{r.active !== 1 ? 's' : ''} · </span>
                <span className="text-foreground">{r.total}</span>
                <span className="text-muted-foreground"> {r.total !== 1 ? 'totais' : 'total'}</span>
              </span>
              <div className="relative h-2 md:h-2 w-full bg-muted/40 rounded-[2px] overflow-hidden col-span-2 md:col-span-1">
                <div className="absolute inset-y-0 left-0 flex">
                  <div
                    className={cn("h-full", isOver ? "bg-status-warning" : "bg-primary")}
                    style={{ width: `${activePct}%` }}
                    title={`${r.active} ativas`}
                  />
                  <div
                    className="h-full bg-muted-foreground/25"
                    style={{ width: `${othersPct}%` }}
                    title={`${others} outras`}
                  />
                </div>
                {/* Limit marker */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-foreground/40"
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
            className="w-full h-11 md:h-10 sm:h-8 px-4 text-left text-[13px] md:text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            {expanded ? 'Mostrar menos' : `Mostrar mais ${withLoad.length - 6}`}
          </button>
        )}

        {idle.length > 0 && (
          <div className="px-4 h-10 md:h-10 sm:h-8 flex items-center text-[12px] md:text-[11px] text-muted-foreground/80">
            <span className="tabular-nums text-muted-foreground">{idle.length}</span>
            <span className="ml-1">sem etapas</span>
            <span className="mx-2 text-muted-foreground/40">·</span>
            <span className="truncate" title={idle.map(i => i.name).join(', ')}>
              {idle.slice(0, 4).map(i => i.name.split(' ')[0]).join(', ')}
              {idle.length > 4 ? `, +${idle.length - 4}` : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
