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
      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-6">
        {isLoadingProjects ? (
          <div className="pt-2">
            <SkeletonCardGrid count={8} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
            {/* NEXUS 710 Mock Project */}
            {(!search || "nexus 710".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-nexus-710`)}
                className="group flex flex-col p-5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-accent/40 transition-all duration-300 ease-out hover:-translate-y-0.5 cursor-pointer relative overflow-hidden"
              >
                {/* Header Card */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Briefcase className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate">NEXUS 710</h3>
                      <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0" /> <span className="truncate">BRASAL Incorporação</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold tracking-wider uppercase">Proposta 379</span>
                </div>

                {/* Status / Progress Bar */}
                <div className="flex-1 mt-6">
                  <div className="flex items-center justify-between text-[11px] font-medium mb-2">
                    <span className="text-muted-foreground uppercase tracking-wider">Progresso</span>
                    <span className="text-foreground font-semibold">68%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: '68%' }} />
                  </div>
                </div>

                {/* Footer Card */}
                <div className="pt-4 border-t border-border/40 flex items-center justify-between mt-5">
                  <div className="flex items-center gap-4">
                    <span className="text-[12px] font-medium text-foreground flex items-center gap-1.5">
                      <PackageSearch className="h-3.5 w-3.5 text-muted-foreground" /> 115 itens
                    </span>
                    <span className="text-[12px] text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-3 w-3" /> 60 dias
                    </span>
                  </div>
                  <div className="h-7 w-7 rounded-full flex items-center justify-center bg-background border border-transparent group-hover:border-primary/30 group-hover:bg-primary/5 transition-all duration-300 shrink-0">
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </div>
              </div>
            )}

            {/* LOTUS TOWER Mock Project */}
            {(!search || "lotus tower".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-lotus-tower`)}
                className="group flex flex-col p-5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-accent/40 transition-all duration-300 ease-out hover:-translate-y-0.5 cursor-pointer relative overflow-hidden"
              >
                {/* Header Card */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Briefcase className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate">ED. LOTUS TOWER</h3>
                      <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0" /> <span className="truncate">BRASAL Incorporação</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold tracking-wider uppercase">Proposta 380</span>
                </div>

                {/* Status / Progress Bar */}
                <div className="flex-1 mt-6">
                  <div className="flex items-center justify-between text-[11px] font-medium mb-2">
                    <span className="text-muted-foreground uppercase tracking-wider">Progresso</span>
                    <span className="text-foreground font-semibold">0%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: '0%' }} />
                  </div>
                </div>

                {/* Footer Card */}
                <div className="pt-4 border-t border-border/40 flex items-center justify-between mt-5">
                  <div className="flex items-center gap-4">
                    <span className="text-[12px] font-medium text-foreground flex items-center gap-1.5">
                      <PackageSearch className="h-3.5 w-3.5 text-muted-foreground" /> 779 itens
                    </span>
                    <span className="text-[12px] text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-3 w-3" /> 80 dias
                    </span>
                  </div>
                  <div className="h-7 w-7 rounded-full flex items-center justify-center bg-background border border-transparent group-hover:border-primary/30 group-hover:bg-primary/5 transition-all duration-300 shrink-0">
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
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
                  className="group flex flex-col p-5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-accent/40 transition-all duration-300 ease-out hover:-translate-y-0.5 cursor-pointer relative overflow-hidden"
                >
                  {/* Header Card */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-muted/60 flex items-center justify-center shrink-0">
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-foreground tracking-tight truncate">{project?.name || "Sem Nome"}</h3>
                        <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                          <Building2 className="h-3 w-3 shrink-0" /> <span className="truncate">{client?.name || 'Cliente não definido'}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status / Progress Bar */}
                  <div className="flex-1 mt-6">
                    <div className="flex items-center justify-between text-[11px] font-medium mb-2">
                      <span className="text-muted-foreground uppercase tracking-wider">Status</span>
                      <span className="text-foreground font-semibold capitalize">{project?.status || "N/A"}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                      <div className="h-full bg-muted-foreground/20 rounded-full transition-all duration-500 ease-out" style={{ width: '0%' }} />
                    </div>
                  </div>

                  {/* Footer Card */}
                  <div className="pt-4 border-t border-border/40 flex items-center justify-between mt-5">
                    <div className="flex items-center gap-4">
                      <span className="text-[12px] font-medium text-foreground flex items-center gap-1.5">
                        <PackageSearch className="h-3.5 w-3.5 text-muted-foreground opacity-50" /> <span className="opacity-60">-- itens</span>
                      </span>
                    </div>
                    <div className="h-7 w-7 rounded-full flex items-center justify-center bg-background border border-transparent group-hover:border-primary/30 group-hover:bg-primary/5 transition-all duration-300 shrink-0">
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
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
