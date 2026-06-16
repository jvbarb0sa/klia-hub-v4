import { useState, useMemo } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useClientStore } from '@/stores/clientStore';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CreateProjectWizard } from '@/components/CreateProjectWizard';
import { ProjectStatusTabs, type StatusFilter } from '@/components/projects/ProjectStatusTabs';
import { ProjectTableRow } from '@/components/projects/ProjectTableRow';
import { ProjectMobileCard } from '@/components/projects/ProjectMobileCard';
import { EditProjectDialog } from '@/components/projects/EditProjectDialog';
import { DeleteProjectDialog } from '@/components/projects/DeleteProjectDialog';
import { getClient } from '@/stores/clientStore';
import { Plus, Search, ArrowUpDown } from 'lucide-react';
import type { Project } from '@/types';

type SortKey = 'name' | 'client' | 'status' | 'progress' | 'budget' | 'deadline';

const InternalProjects = () => {
  useChecklistStore();
  const { projects } = useProjectStore();
  const { clients } = useClientStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const statusFiltered = statusFilter === 'all'
    ? projects
    : statusFilter === 'active'
      ? projects.filter(p => p.status === 'active' || p.status === 'cooling')
      : projects.filter(p => p.status === statusFilter);

  const filtered = statusFiltered.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    getClient(p.clientId)?.company.toLowerCase().includes(search.toLowerCase())
  );

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let va: string | number;
      let vb: string | number;
      switch (sortKey) {
        case 'name': va = a.name.toLowerCase(); vb = b.name.toLowerCase(); break;
        case 'client': va = (getClient(a.clientId)?.company || '').toLowerCase(); vb = (getClient(b.clientId)?.company || '').toLowerCase(); break;
        case 'status': va = a.status; vb = b.status; break;
        case 'progress': va = getProjectProgressWithChecklist(a.id); vb = getProjectProgressWithChecklist(b.id); break;
        case 'budget': va = a.budget; vb = b.budget; break;
        case 'deadline': va = a.deadline; vb = b.deadline; break;
        default: va = a.name; vb = b.name;
      }
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });
  }, [filtered, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const SortableHead = ({ label, field, className = '' }: { label: string; field: SortKey; className?: string }) => (
    <th
      className={`text-left px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground/80 cursor-pointer select-none hover:text-foreground transition-colors ${className}`}
      onClick={() => handleSort(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <ArrowUpDown className={`h-3 w-3 ${sortKey === field ? 'opacity-80' : 'opacity-25'}`} />
      </span>
    </th>
  );

  const activeOrCooling = projects.filter(p => p.status === 'active' || p.status === 'cooling').length;
  const riskCount = projects.filter(p => p.status === 'risk').length;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Portfólio
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Projetos
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              <span className="font-mono text-foreground font-semibold">{projects.length}</span> obras
              {activeOrCooling > 0 && <> · <span className="font-mono text-foreground font-semibold">{activeOrCooling}</span> em andamento</>}
              {riskCount > 0 && <> · <span className="font-mono text-status-warning font-semibold">{riskCount}</span> exige{riskCount > 1 ? 'm' : ''} atenção</>}
            </p>
          </div>
          <Button className="gap-1.5 h-10 sm:h-8 bg-primary hover:bg-primary/90" size="sm" onClick={() => setWizardOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nova obra</span>
            <span className="sm:hidden">Nova</span>
          </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 p-5 md:p-7 space-y-4 overflow-y-auto">

      {projects.length === 0 ? (
        <div className="rounded-[6px] border border-border bg-card px-6 py-10 text-center">
          <p className="text-[13px] text-muted-foreground mb-4">Nenhuma obra cadastrada.</p>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> Criar primeira obra
          </Button>
        </div>
      ) : (
        <>
          {/* Toolbar única — tabs + busca */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-[6px] border border-border bg-card px-2 py-1.5">
            <ProjectStatusTabs projects={projects} value={statusFilter} onChange={setStatusFilter} />
            <div className="relative sm:ml-auto w-full sm:w-[260px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
              <Input
                placeholder="Buscar obra ou cliente"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 h-[28px] text-[12.5px] border-transparent bg-secondary/40 focus-visible:bg-card focus-visible:border-border"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-[6px] border border-border bg-card px-6 py-10 text-center">
              <p className="text-[13px] text-muted-foreground">Nenhuma obra corresponde aos filtros.</p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="md:hidden space-y-2.5">
                {sorted.map((project, i) => (
                  <ProjectMobileCard
                    key={project.id}
                    project={project}
                    index={i}
                    onEdit={setEditingProject}
                    onDelete={setDeletingProject}
                  />
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:flex flex-col flex-1 rounded-[6px] border border-border bg-card overflow-hidden min-h-0">
                <div className="flex-1 overflow-x-auto overflow-y-auto min-h-0">
                  <table className="w-full relative">
                    <thead className="bg-secondary/30 sticky top-0 z-sticky">
                      <tr className="border-b border-border">
                        <SortableHead label="Projeto" field="name" />
                        <SortableHead label="Cliente" field="client" />
                        <SortableHead label="Status" field="status" />
                        <th className="text-left px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground/80">Etapa</th>
                        <SortableHead label="Progresso" field="progress" />
                        <SortableHead label="Orçamento" field="budget" className="text-right hidden lg:table-cell" />
                        <SortableHead label="Prazo" field="deadline" className="text-right hidden lg:table-cell" />
                        <th className="w-10 px-3 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {sorted.map(project => (
                        <ProjectTableRow
                          key={project.id}
                          project={project}
                          onEdit={setEditingProject}
                          onDelete={setDeletingProject}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
      </div>

      <CreateProjectWizard open={wizardOpen} onOpenChange={setWizardOpen} clients={clients} existingProjects={projects} />
      <EditProjectDialog project={editingProject} clients={clients} open={!!editingProject} onOpenChange={open => { if (!open) setEditingProject(null); }} />
      <DeleteProjectDialog project={deletingProject} onClose={() => setDeletingProject(null)} />
    </div>
  );
};

export default InternalProjects;
