import type { Project } from '@/types';

export type StatusFilter = 'all' | 'active' | 'risk' | 'paused' | 'completed';

interface Props {
  projects: Project[];
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
}

const tabs: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'active', label: 'Em andamento' },
  { key: 'risk', label: 'Atenção' },
  { key: 'paused', label: 'Pausados' },
  { key: 'completed', label: 'Concluídos' },
];

export function ProjectStatusTabs({ projects, value, onChange }: Props) {
  const counts: Record<StatusFilter, number> = {
    all: projects.length,
    active: projects.filter(p => p.status === 'active' || p.status === 'cooling').length,
    risk: projects.filter(p => p.status === 'risk').length,
    paused: projects.filter(p => p.status === 'paused').length,
    completed: projects.filter(p => p.status === 'completed').length,
  };

  return (
    <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
      {tabs.map(t => {
        const isActive = value === t.key;
        const count = counts[t.key];
        if (t.key !== 'all' && count === 0) return null;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={`flex items-center gap-1.5 px-2.5 h-[28px] rounded-[6px] text-[12px] whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-foreground text-background font-medium'
                : 'text-muted-foreground hover:text-foreground font-normal'
            }`}
          >
            {t.label}
            <span className={`tabular-nums text-[10.5px] font-mono-data ${
              isActive ? 'text-background/70' : 'text-muted-foreground'
            }`}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
