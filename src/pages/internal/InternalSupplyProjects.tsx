import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, CalendarDays, ArrowRight, PackageSearch, Search, Briefcase, ChevronRight, 
  BarChart3, Activity, Clock
} from "lucide-react";
import { useProjectsQuery, useClientsQuery } from "@/hooks/useSupabaseData";
import { cn } from "@/lib/utils";
import { SkeletonCardGrid } from "@/components/PageSkeleton";

export default function InternalSupplyProjects() {
  const { data: projectsData, isLoading: isLoadingProjects } = useProjectsQuery();
  const { data: clientsData } = useClientsQuery();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const projects = useMemo(() => {
    if (!projectsData) return [];
    let list = projectsData;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => (p?.name || "").toLowerCase().includes(q) || (p?.description || "").toLowerCase().includes(q));
    }
    return list;
  }, [projectsData, search]);

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Gestão e Compras
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Suprimentos
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              <span className="font-mono text-foreground font-semibold">{projects.length + 1}</span> propostas
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Any actions can go here */}
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-5 relative max-w-sm">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <input
            type="search" 
            placeholder="Buscar por nome, cliente..."
            value={search} 
            onChange={e => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-4 text-[13px] bg-background border border-border rounded-md text-foreground placeholder:text-muted-foreground/60 outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all duration-200"
          />
        </div>
      </div>

      {/* List Area */}
      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-6 bg-muted/10">
        {isLoadingProjects ? (
          <div className="pt-2">
            <SkeletonCardGrid count={8} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {/* NEXUS 710 Mock Project */}
            {(!search || "nexus 710".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-nexus-710`)}
                className="group flex flex-col p-5 rounded-2xl border border-border bg-card hover:border-primary/50 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 cursor-pointer relative overflow-hidden"
              >
                {/* Header Card */}
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                      <Briefcase className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate group-hover:text-primary transition-colors">NEXUS 710</h3>
                      <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate font-medium">
                        <Building2 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">BRASAL Incorporação</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold tracking-wider uppercase">Proposta 379</span>
                </div>

                {/* Status / Progress Bar */}
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                    <span className="text-muted-foreground uppercase tracking-wider">Progresso</span>
                    <span className="text-foreground font-mono">68%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden border border-border/50">
                    <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: '68%' }} />
                  </div>
                </div>

                {/* Footer Card */}
                <div className="pt-4 mt-5 border-t border-border flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                      <PackageSearch className="h-4 w-4 text-primary" /> 115 itens
                    </span>
                    <span className="text-[12px] font-medium text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-4 w-4" /> 60 dias
                    </span>
                  </div>
                  <div className="flex items-center justify-center shrink-0 w-7 h-7 rounded-full bg-muted group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            )}

            {/* LOTUS TOWER Mock Project */}
            {(!search || "lotus tower".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-lotus-tower`)}
                className="group flex flex-col p-5 rounded-2xl border border-border bg-card hover:border-primary/50 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 cursor-pointer relative overflow-hidden"
              >
                {/* Header Card */}
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                      <Briefcase className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate group-hover:text-primary transition-colors">ED. LOTUS TOWER</h3>
                      <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate font-medium">
                        <Building2 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">BRASAL Incorporação</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold tracking-wider uppercase">Proposta 380</span>
                </div>

                {/* Status / Progress Bar */}
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                    <span className="text-muted-foreground uppercase tracking-wider">Progresso</span>
                    <span className="text-foreground font-mono">0%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden border border-border/50">
                    <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: '0%' }} />
                  </div>
                </div>

                {/* Footer Card */}
                <div className="pt-4 mt-5 border-t border-border flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                      <PackageSearch className="h-4 w-4 text-primary" /> 779 itens
                    </span>
                    <span className="text-[12px] font-medium text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-4 w-4" /> 80 dias
                    </span>
                  </div>
                  <div className="flex items-center justify-center shrink-0 w-7 h-7 rounded-full bg-muted group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            )}

            {/* Outros Projetos */}
            {projects.map(project => {
              const client = clientsData?.find(c => c?.id === project?.clientId);
              return (
                <div
                  key={project?.id || Math.random()}
                  onClick={() => navigate(`/internal/materials/${project?.id}`)}
                  className="group flex flex-col p-5 rounded-2xl border border-border bg-card hover:border-foreground/40 hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 cursor-pointer relative overflow-hidden"
                >
                  {/* Header Card */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="flex gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate">{project?.name || "Sem Nome"}</h3>
                        <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate font-medium">
                          <Building2 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{client?.name || 'Cliente não definido'}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status / Progress Bar */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                      <span className="text-muted-foreground uppercase tracking-wider">Status</span>
                      <span className="text-foreground font-semibold capitalize">{project?.status || "N/A"}</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden border border-border/50">
                      <div className="h-full bg-muted-foreground/40 rounded-full transition-all duration-500 ease-out" style={{ width: '0%' }} />
                    </div>
                  </div>

                  {/* Footer Card */}
                  <div className="pt-4 mt-5 border-t border-border flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className="text-[12px] font-semibold text-muted-foreground flex items-center gap-1.5">
                        <PackageSearch className="h-4 w-4" /> <span>-- itens</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-center shrink-0 w-7 h-7 rounded-full bg-muted group-hover:bg-foreground group-hover:text-background transition-all duration-300">
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
