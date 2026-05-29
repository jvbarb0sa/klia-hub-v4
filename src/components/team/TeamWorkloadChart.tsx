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
  const maxActive = Math.max(overloadThreshold, ...withLoad.map(r => r.active), 1);
  const visible = expanded ? withLoad : withLoad.slice(0, 6);

  return (
    <div className="bg-card border border-border rounded-[6px]">
      <div className="flex items-center justify-between px-4 h-9 border-b border-border">
        <div className="flex items-baseline gap-2">
          <h3 className="text-[12px] font-semibold text-foreground">Carga da equipe</h3>
          <span className="text-[11px] text-muted-foreground">Etapas por membro</span>
        </div>
        <span className="text-[10px] text-muted-foreground/70">
          Limite recomendado: {overloadThreshold} ativas
        </span>
      </div>

      <div className="divide-y divide-border">
        {visible.map(r => {
          const isOver = r.active >= overloadThreshold;
          const pct = Math.min(100, (r.active / maxActive) * 100);
          return (
            <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_120px_minmax(120px,1fr)] items-center gap-3 px-4 h-8">
              <span className="truncate text-[12px] text-foreground" title={r.name}>{r.name}</span>
              <span className="text-[11px] font-mono-data tabular-nums text-muted-foreground">
                <span className={cn(isOver ? "text-status-warning font-semibold" : "text-foreground")}>{r.active}</span>
                <span className="text-muted-foreground/50"> ativas · </span>
                <span className="text-foreground">{r.total}</span>
                <span className="text-muted-foreground/50"> totais</span>
              </span>
              <div className="relative h-1.5 w-full bg-muted/60 rounded-sm overflow-hidden">
                <div
                  className={cn("h-full rounded-sm", isOver ? "bg-status-warning" : "bg-foreground/70")}
                  style={{ width: `${pct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-px bg-border"
                  style={{ left: `${(overloadThreshold / maxActive) * 100}%` }}
                  title={`Limite ${overloadThreshold}`}
                />
              </div>
            </div>
          );
        })}

        {withLoad.length > 6 && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-full h-8 px-4 text-left text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            {expanded ? 'Mostrar menos' : `Mostrar mais ${withLoad.length - 6}`}
          </button>
        )}

        {idle.length > 0 && (
          <div className="px-4 h-8 flex items-center text-[11px] text-muted-foreground/80">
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
