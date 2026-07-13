import { useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { differenceInDays, parseISO, startOfDay } from 'date-fns';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import type { Project, Cost } from '@/types';

interface Props {
  projects: Project[];
  costs: Cost[];
  selectedProjectId: string;
}

const COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--status-warning))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(210, 70%, 55%)',
];

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function computeMetrics(p: Project, costs: Cost[]) {
  const now = startOfDay(new Date());
  const start = startOfDay(parseISO(p.startDate));
  const end = startOfDay(parseISO(p.deadline));
  const totalDays = Math.max(1, differenceInDays(end, start));
  const elapsed = Math.max(0, differenceInDays(now, start));
  const temporalProgress = Math.min(100, (elapsed / totalDays) * 100);

  const physicalProgress = getProjectProgressWithChecklist(p.id);
  const spent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
  const budgetUsed = p.budget > 0 ? (spent / p.budget) * 100 : 0;

  const idp = temporalProgress > 0 ? physicalProgress / temporalProgress : 1;
  const idc = budgetUsed > 0 ? physicalProgress / budgetUsed : 1;

  const weeksElapsed = Math.max(1, elapsed / 7);
  const velocity = physicalProgress / weeksElapsed;
  const requiredVelocity = totalDays > elapsed ? (100 - physicalProgress) / ((totalDays - elapsed) / 7) : velocity;
  const efficiency = requiredVelocity > 0 ? (velocity / requiredVelocity) * 100 : 100;

  return {
    name: p.name,
    idp: clamp(idp * 100),
    idc: clamp(idc * 100),
    efficiency: clamp(efficiency),
    progress: clamp(physicalProgress),
    budgetHealth: clamp(100 - budgetUsed),
  };
}

const METRICS = [
  { key: 'idp', label: 'IDP (Prazo)' },
  { key: 'idc', label: 'IDC (Custo)' },
  { key: 'efficiency', label: 'Eficiência' },
  { key: 'progress', label: 'Avanço Físico' },
  { key: 'budgetHealth', label: 'Saúde Orçam.' },
];

export function ProjectRadarChart({ projects, costs, selectedProjectId }: Props) {
  const activeProjects = useMemo(() => {
    const list = selectedProjectId === 'all'
      ? projects.slice(0, 6)
      : projects.filter(p => p.id === selectedProjectId);
    return list.map(p => computeMetrics(p, costs));
  }, [projects, costs, selectedProjectId]);

  const radarData = useMemo(() => {
    return METRICS.map(m => {
      const entry: Record<string, string | number> = { metric: m.label };
      activeProjects.forEach(p => { entry[p.name] = Math.round(p[m.key as keyof typeof p] as number); });
      return entry;
    });
  }, [activeProjects]);

  if (activeProjects.length === 0) return null;

  return (
    <div className="panel p-5 space-y-3">
      <div>
        <h3 className="text-[14px] font-semibold text-foreground">Radar Comparativo</h3>
        <p className="text-[11px] text-muted-foreground">IDP, IDC e eficiência - quanto maior, melhor</p>
      </div>
      <div className="h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
            <PolarGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
            <PolarAngleAxis
              dataKey="metric"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground)/.4)' }}
              tickCount={5}
            />
            {activeProjects.map((p, i) => (
              <Radar
                key={p.name}
                name={p.name}
                dataKey={p.name}
                stroke={COLORS[i % COLORS.length]}
                fill={COLORS[i % COLORS.length]}
                fillOpacity={activeProjects.length === 1 ? 0.25 : 0.1}
                strokeWidth={2}
              />
            ))}
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value: number) => [`${value}%`]}
            />
            {activeProjects.length > 1 && (
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              />
            )}
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
