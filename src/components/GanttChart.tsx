import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { format, differenceInDays, parseISO, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { GanttTooltip } from '@/components/GanttTooltip';
import { getProjectStages } from '@/stores/projectStore';
import { getTeamMember } from '@/stores/teamStore';
import { useChecklistStore, getProjectProgressWithChecklist, getStageProgressWithChecklist } from '@/stores/checklistStore';
import type { Project } from '@/types';
import { ChevronDown, ChevronRight } from 'lucide-react';

const statusColor: Record<string, string> = {
  completed: 'bg-status-active',
  in_progress: 'bg-primary',
  pending: 'bg-muted-foreground/25',
  blocked: 'bg-status-lost',
};

const projectBarColor: Record<string, string> = {
  active: 'bg-primary',
  cooling: 'bg-status-cooling',
  risk: 'bg-status-risk',
  lost: 'bg-status-lost',
  completed: 'bg-status-active',
  paused: 'bg-muted-foreground/60',
};

interface GanttChartProps {
  projects: Project[];
  basePath: string;
  title?: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  hideHeader?: boolean;
}

interface MonthInfo {
  date: Date;
  offset: number;
  width: number;
  year: number;
  isCurrent: boolean;
}

export function GanttChart({ projects: chartProjects, basePath, title, subtitle, headerExtra, hideHeader }: GanttChartProps) {
  const navigate = useNavigate();
  useChecklistStore(); // subscribe to checklist changes
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(chartProjects.map(p => [p.id, true]))
  );

  if (!chartProjects.length) return null;

  const allDates = chartProjects.flatMap(p => [p.startDate, p.deadline]);
  const sorted = [...allDates].sort();
  const minDate = parseISO(sorted[0]);
  const maxDate = parseISO(sorted[sorted.length - 1]);
  const totalDays = differenceInDays(maxDate, minDate) || 1;

  const today = new Date();
  const todayOffset = (differenceInDays(today, minDate) / totalDays) * 100;
  const showToday = todayOffset >= 0 && todayOffset <= 100;

  // Generate month info with widths
  const months: MonthInfo[] = [];
  const cursor = startOfMonth(minDate);
  for (let i = 0; i < 36; i++) {
    const d = new Date(cursor);
    d.setMonth(cursor.getMonth() + i);
    if (d > maxDate) break;
    const nextMonth = new Date(d);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const monthEnd = nextMonth > maxDate ? maxDate : nextMonth;
    const offset = (differenceInDays(d < minDate ? minDate : d, minDate) / totalDays) * 100;
    const width = (differenceInDays(monthEnd, d < minDate ? minDate : d) / totalDays) * 100;
    months.push({
      date: d,
      offset,
      width,
      year: d.getFullYear(),
      isCurrent: isSameMonth(d, today),
    });
  }

  // Group months by year
  const years: { year: number; offset: number; width: number }[] = [];
  let currentYear = -1;
  for (const m of months) {
    if (m.year !== currentYear) {
      currentYear = m.year;
      years.push({ year: m.year, offset: m.offset, width: m.width });
    } else {
      years[years.length - 1].width += m.width;
    }
  }

  const toggleExpand = (id: string) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      {!hideHeader && (
        <div className="mb-8 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h1 className="font-display text-xl font-semibold text-foreground tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          </div>
          {headerExtra}
        </div>
      )}

      <div className="panel flex-1 overflow-x-auto overflow-y-auto min-h-0">
        <div className="min-w-[900px] flex flex-col min-h-full">
          {/* Header */}
          <div className="border-b border-border sticky top-0 z-sticky bg-card">
            {/* Year row */}
            {years.length > 1 && (
              <div className="flex">
                <div className="w-56 shrink-0 border-r border-border bg-card sticky left-0 z-sticky" />
                <div className="flex-1 relative h-10 sm:h-7 flex">
                  {years.map((y) => (
                    <div
                      key={y.year}
                      className="h-full flex items-center justify-center border-r border-border/40 text-[11px] font-semibold text-foreground/70 tracking-wide"
                      style={{ width: `${y.width}%`, marginLeft: y === years[0] ? `${y.offset}%` : undefined }}
                    >
                      {y.year}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Month row */}
            <div className="flex">
              <div className="w-56 shrink-0 px-5 py-2 border-r border-border bg-card sticky left-0 z-sticky flex items-end">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Projeto / Etapa
                </span>
              </div>
              <div className="flex-1 relative h-9">
                {months.map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      'absolute top-0 h-full border-l border-border/50 flex items-center justify-center',
                      m.isCurrent && 'bg-muted/20'
                    )}
                    style={{ left: `${m.offset}%`, width: `${m.width}%` }}
                  >
                    <span className="text-xs font-medium text-muted-foreground capitalize whitespace-nowrap">
                      {format(m.date, 'MMM yyyy', { locale: ptBR })}
                    </span>
                  </div>
                ))}
                {/* Today marker in header */}
                {showToday && (
                  <div
                    className="absolute top-0 h-full z-sticky flex flex-col items-center pointer-events-none"
                    style={{ left: `${todayOffset}%` }}
                  >
                    <div className="text-[9px] font-mono-data font-medium text-primary -translate-x-1/2 mt-0.5 whitespace-nowrap leading-none pt-0.5">
                      {format(today, 'dd MMM', { locale: ptBR })}
                    </div>
                    <div className="w-px flex-1 bg-primary/60 mt-0.5" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Project rows */}
          {chartProjects.map((project) => {
            const stages = getProjectStages(project.id);
            const progress = getProjectProgressWithChecklist(project.id);
            const projectStart = parseISO(project.startDate);
            const projectEnd = parseISO(project.deadline);
            const projectLeft = (differenceInDays(projectStart, minDate) / totalDays) * 100;
            const projectWidth = (differenceInDays(projectEnd, projectStart) / totalDays) * 100;
            const isExpanded = expanded[project.id] ?? true;

            return (
              <div key={project.id} className="border-b border-border last:border-b-0">
                {/* Project row */}
                <div className="flex items-center group hover:bg-muted/20 transition-colors">
                  <div className="w-56 shrink-0 px-3 py-3 border-r border-border bg-card group-hover:bg-muted/20 sticky left-0 z-sticky flex items-center gap-2 transition-colors">
                    <button
                      onClick={() => toggleExpand(project.id)}
                      className="p-0.5 rounded hover:bg-muted transition-colors text-muted-foreground"
                      aria-label={isExpanded ? 'Recolher etapas' : 'Expandir etapas'}
                    >
                      <ChevronRight size={14} className={cn('transition-transform duration-200', isExpanded && 'rotate-90')} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className="text-sm font-semibold text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                          title={project.name}
                          onClick={() => navigate(`${basePath}/${project.id}`)}
                        >
                          {project.name}
                        </p>
                        <span className="shrink-0 text-[10px] font-mono-data font-semibold text-primary bg-primary/10 rounded px-1.5 py-0.5">
                          {progress}%
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono-data mt-0.5">
                        {format(projectStart, 'dd/MM/yyyy', { locale: ptBR })} <span className="text-muted-foreground">→</span> {format(projectEnd, 'dd/MM/yyyy', { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  <div className="flex-1 relative h-11 flex items-center">
                    {/* Current month highlight */}
                    {months.filter(m => m.isCurrent).map((m, i) => (
                      <div
                        key={i}
                        className="absolute top-0 h-full bg-muted/20"
                        style={{ left: `${m.offset}%`, width: `${m.width}%` }}
                      />
                    ))}
                    {/* Month grid lines */}
                    {months.map((m, i) => (
                      <div
                        key={i}
                        className="absolute top-0 h-full border-l border-border/40"
                        style={{ left: `${m.offset}%` }}
                      />
                    ))}
                    {/* Today line */}
                    {showToday && (
                      <div
                        className="absolute top-0 h-full w-px z-sticky bg-primary/50"
                        style={{ left: `${todayOffset}%` }}
                      />
                    )}
                    {/* Project bar */}
                    <GanttTooltip
                      name={project.name}
                      startDate={projectStart}
                      endDate={projectEnd}
                      status={project.status}
                      progress={progress}
                    >
                      <div
                        className="absolute h-5 rounded-sm cursor-pointer transition-colors duration-150 overflow-hidden ring-1 ring-border/50 group-hover:ring-border/80"
                        style={{ left: `${projectLeft}%`, width: `${Math.max(projectWidth, 1.5)}%` }}
                        onClick={() => navigate(`${basePath}/${project.id}`)}
                      >
                        <div className={cn(
                          'absolute inset-0',
                          projectBarColor[project.status] || 'bg-muted-foreground/40',
                          'opacity-15'
                        )} />
                        <div
                          className={cn(
                            'absolute inset-y-0 left-0 transition-[width] duration-500',
                            projectBarColor[project.status] || 'bg-muted-foreground/60'
                          )}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </GanttTooltip>
                  </div>
                </div>

                {/* Stage rows */}
                {isExpanded && stages.map((stage, idx) => {
                  const stageStart = parseISO(stage.startDate);
                  const stageEnd = parseISO(stage.endDate);
                  const left = (differenceInDays(stageStart, minDate) / totalDays) * 100;
                  const width = (differenceInDays(stageEnd, stageStart) / totalDays) * 100;
                  const leader = getTeamMember(stage.leaderId);
                  const stageProgress = getStageProgressWithChecklist(stage);

                  return (
                    <div
                      key={stage.id}
                      className="flex items-center group/stage hover:bg-muted/30 transition-colors animate-in fade-in slide-in-from-top-1 duration-200"
                      style={{ animationDelay: `${Math.min(idx * 20, 120)}ms`, animationFillMode: 'both' }}
                    >
                      <div className="w-56 shrink-0 px-3 py-2 pl-10 border-r border-border bg-card group-hover/stage:bg-muted/30 sticky left-0 z-sticky transition-colors">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-border shrink-0" aria-hidden />
                          <p className="text-xs text-muted-foreground truncate flex-1" title={stage.name}>{stage.name}</p>
                          <span className="shrink-0 text-[10px] font-mono-data text-muted-foreground">
                            {stageProgress}%
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-muted/50 overflow-hidden mt-1">
                          <div
                            className={cn('h-full rounded-full transition-all duration-500', statusColor[stage.status] || 'bg-muted-foreground/30')}
                            style={{ width: `${stageProgress}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex-1 relative h-9 flex items-center">
                        {/* Current month highlight */}
                        {months.filter(m => m.isCurrent).map((m, i) => (
                          <div
                            key={i}
                            className="absolute top-0 h-full bg-muted/20"
                            style={{ left: `${m.offset}%`, width: `${m.width}%` }}
                          />
                        ))}
                        {/* Month grid lines */}
                        {months.map((m, i) => (
                          <div
                            key={i}
                            className="absolute top-0 h-full border-l border-border/30"
                            style={{ left: `${m.offset}%` }}
                          />
                        ))}
                        {/* Today line */}
                        {showToday && (
                          <div
                            className="absolute top-0 h-full w-px z-sticky bg-primary/40"
                            style={{ left: `${todayOffset}%` }}
                          />
                        )}
                        {/* Stage bar */}
                        <GanttTooltip
                          name={stage.name}
                          startDate={stageStart}
                          endDate={stageEnd}
                          status={stage.status}
                          progress={stageProgress}
                          leader={leader?.name}
                        >
                          <div
                            className="absolute cursor-pointer group/bar"
                            style={{ left: `${left}%`, width: `${Math.max(width, 1)}%`, height: '100%' }}
                          >
                            <div
                              className={cn(
                                'absolute top-1/2 -translate-y-1/2 h-[10px] w-full rounded-sm transition-colors duration-150',
                                statusColor[stage.status] || 'bg-muted-foreground/30',
                                stage.status === 'in_progress' && 'opacity-20'
                              )}
                            />
                            {stage.status === 'in_progress' && (
                              <div
                                className="absolute top-1/2 -translate-y-1/2 h-[10px] rounded-sm bg-primary transition-[width] duration-500"
                                style={{ width: `${Math.max(stageProgress, 5)}%` }}
                              />
                            )}
                            {stage.status === 'completed' && (
                              <div className="absolute top-1/2 -translate-y-1/2 right-1 h-1.5 w-1.5 rounded-full bg-primary-foreground/90" />
                            )}
                          </div>
                        </GanttTooltip>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center flex-wrap gap-x-5 gap-y-2 mt-4 px-1 shrink-0">
        {[
          { label: 'Concluído', className: 'bg-status-active' },
          { label: 'Em andamento', className: 'bg-primary' },
          { label: 'Pendente', className: 'bg-muted-foreground/25' },
          { label: 'Bloqueado', className: 'bg-status-lost' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className={cn('h-1.5 w-5 rounded-sm', item.className)} />
            <span className="text-[11px] text-muted-foreground">{item.label}</span>
          </div>
        ))}
        {showToday && (
          <div className="flex items-center gap-1.5 ml-auto">
            <div className="h-3 w-px bg-primary/70" />
            <span className="text-[11px] text-muted-foreground">Hoje</span>
          </div>
        )}
      </div>
    </div>
  );
}