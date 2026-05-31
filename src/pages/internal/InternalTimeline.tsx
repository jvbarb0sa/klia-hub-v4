import { useState, useMemo } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useClientStore } from '@/stores/clientStore';
import { GanttChart } from '@/components/GanttChart';
import { MobileTimelineFeed } from '@/components/MobileTimelineFeed';
import { useIsMobile } from '@/hooks/use-mobile';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const InternalTimeline = () => {
  const { clients } = useClientStore();
  const { projects } = useProjectStore();
  const isMobile = useIsMobile();
  const [selectedClientId, setSelectedClientId] = useState('all');

  const filteredProjects = selectedClientId === 'all'
    ? projects
    : projects.filter(p => p.clientId === selectedClientId);

  const counts = useMemo(() => {
    const active = filteredProjects.filter(p => p.status === 'active').length;
    const completed = filteredProjects.filter(p => p.status === 'completed').length;
    const overdue = filteredProjects.filter((p: any) => {
      if (!p.endDate) return false;
      return p.status !== 'completed' && new Date(p.endDate) < new Date();
    }).length;
    return { total: filteredProjects.length, active, completed, overdue };
  }, [filteredProjects]);

  const filterSelect = (
    <Select value={selectedClientId} onValueChange={setSelectedClientId}>
      <SelectTrigger className="w-full md:w-[220px] h-8 text-[12px] rounded-[6px] border-border/70 bg-card hover:border-border focus:ring-1 focus:ring-ring/40">
        <SelectValue placeholder="Todas as empresas" />
      </SelectTrigger>
      <SelectContent className="text-[12px]">
        <SelectItem value="all">
          <span className="flex items-center justify-between gap-3 w-full">
            <span>Todas as empresas</span>
            <span className="font-mono-data text-muted-foreground/80">{projects.length}</span>
          </span>
        </SelectItem>
        {clients.map(c => {
          const count = projects.filter(p => p.clientId === c.id).length;
          return (
            <SelectItem key={c.id} value={c.id}>
              <span className="flex items-center justify-between gap-3 w-full">
                <span className="truncate">{c.company}</span>
                <span className="font-mono-data text-muted-foreground/80">{count}</span>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );

  if (isMobile) {
    return (
      <MobileTimelineFeed
        projects={filteredProjects}
        basePath="/internal/projects"
        title="Atualizações"
        subtitle="Histórico de eventos das obras"
        headerExtra={filterSelect}
      />
    );
  }

  return (
    <div className="p-5 md:p-8 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-baseline gap-4 flex-wrap">
          <h1 className="text-foreground" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em' }}>
            Atualizações
          </h1>
          <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
            <span><span className="font-mono-data text-foreground">{counts.total}</span> projetos</span>
            <span className="text-border">·</span>
            <span><span className="font-mono-data text-foreground">{counts.active}</span> ativos</span>
            <span className="text-border">·</span>
            <span><span className="font-mono-data text-foreground">{counts.completed}</span> concluídos</span>
            {counts.overdue > 0 && (
              <>
                <span className="text-border">·</span>
                <span><span className="font-mono-data text-destructive">{counts.overdue}</span> atrasados</span>
              </>
            )}
          </div>
        </div>
        <div className="self-start md:self-auto">{filterSelect}</div>
      </div>

      <GanttChart
        projects={filteredProjects}
        basePath="/internal/projects"
        hideHeader
      />
    </div>
  );
};

export default InternalTimeline;
