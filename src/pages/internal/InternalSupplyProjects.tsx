import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, CalendarDays, ArrowRight, PackageSearch, Search, Briefcase, ChevronRight, 
  BarChart3, Activity, Clock
} from "lucide-react";
import { useProjectsQuery, useClientsQuery } from "@/hooks/useSupabaseData";
import { cn } from "@/lib/utils";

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
    <div className="flex flex-col h-full w-full overflow-hidden bg-background">
      {/* Header Premium (Apple-like) */}
      <div className="flex-shrink-0 px-6 md:px-10 pt-8 pb-6 border-b border-border/40 bg-background/80 backdrop-blur-xl z-10 sticky top-0">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              Suprimentos
            </h1>
            <p className="text-[15px] text-muted-foreground mt-2 leading-relaxed">
              Gestão de propostas, quadros elétricos e compras integradas.
            </p>
          </div>
          
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="flex flex-col items-end px-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Propostas</span>
              <span className="font-mono text-xl font-semibold tabular-nums mt-0.5 text-foreground">
                {projects.length + 1}
              </span>
            </div>
            <div className="w-px h-8 bg-border/50" />
            <div className="flex flex-col items-start px-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Atrasos</span>
              <span className="font-mono text-xl font-semibold tabular-nums mt-0.5 text-foreground">
                0
              </span>
            </div>
          </div>
        </div>

        {/* Search Bar - Apple Style */}
        <div className="mt-8 relative max-w-md">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground/70" />
          </div>
          <input
            type="search" 
            placeholder="Buscar por nome, cliente..."
            value={search} 
            onChange={e => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 text-[14px] bg-muted/40 hover:bg-muted/60 focus:bg-background border border-border/50 focus:border-primary/50 rounded-xl text-foreground placeholder:text-muted-foreground/60 outline-none transition-all duration-300"
          />
        </div>
      </div>

      {/* List Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        {isLoadingProjects ? (
          <div className="flex items-center justify-center h-40">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <div className="h-5 w-5 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
              <span className="text-sm font-medium tracking-tight">Carregando propostas...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 max-w-5xl mx-auto">
            {/* NEXUS 710 Mock Project */}
            {(!search || "nexus 710".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-nexus-710`)}
                className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border border-transparent hover:border-border/60 bg-transparent hover:bg-muted/30 transition-all duration-200 cursor-pointer gap-4"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="hidden sm:flex h-12 w-12 rounded-xl bg-primary/10 items-center justify-center shrink-0">
                    <Briefcase className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-semibold text-foreground tracking-tight">NEXUS 710</h3>
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold tracking-wider uppercase">Proposta 379</span>
                    </div>
                    <p className="text-[13px] text-muted-foreground flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5" /> BRASAL Incorporação
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 sm:gap-8 w-full sm:w-auto">
                  <div className="flex-1 sm:w-32">
                    <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
                      <span className="text-muted-foreground uppercase tracking-wider">Progresso</span>
                      <span className="text-foreground">68%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: '68%' }} />
                    </div>
                  </div>
                  
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-[13px] font-medium text-foreground flex items-center gap-1.5">
                      <PackageSearch className="h-3.5 w-3.5 text-muted-foreground" /> 115 itens
                    </span>
                    <span className="text-[12px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                      <Clock className="h-3 w-3" /> 60 dias
                    </span>
                  </div>

                  <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 group-hover:bg-background border border-transparent group-hover:border-border/50 transition-colors">
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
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
                  className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border border-transparent hover:border-border/60 bg-transparent hover:bg-muted/30 transition-all duration-200 cursor-pointer gap-4"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="hidden sm:flex h-12 w-12 rounded-xl bg-muted items-center justify-center shrink-0">
                      <Briefcase className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-semibold text-foreground tracking-tight truncate">{project?.name || "Sem Nome"}</h3>
                      </div>
                      <p className="text-[13px] text-muted-foreground flex items-center gap-1.5 truncate">
                        <Building2 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{client?.name || 'Cliente não definido'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 sm:gap-8 w-full sm:w-auto shrink-0">
                    <div className="flex-1 sm:w-32">
                      <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
                        <span className="text-muted-foreground uppercase tracking-wider">Status</span>
                        <span className="text-foreground capitalize">{project?.status || "N/A"}</span>
                      </div>
                      <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                        <div className="h-full bg-muted-foreground/20 rounded-full" style={{ width: '0%' }} />
                      </div>
                    </div>
                    
                    <div className="hidden md:flex flex-col items-end w-24">
                      <span className="text-[13px] font-medium text-muted-foreground flex items-center gap-1.5">
                        -- itens
                      </span>
                    </div>

                    <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 group-hover:bg-background border border-transparent group-hover:border-border/50 transition-colors">
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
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
