import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, CalendarDays, ArrowRight, PackageSearch, 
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
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    return list;
  }, [projectsData, search]);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-background">
      {/* Header */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[11px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Suprimentos
            </p>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Propostas e Compras
            </h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              Acompanhamento de materiais e quadros elétricos
            </p>
          </div>
          
          <div className="flex items-stretch gap-0 flex-shrink-0">
            <div className="px-6 py-1 border-l border-border/40 first:pl-0 first:border-l-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground whitespace-nowrap">Propostas Ativas</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-0.5 text-foreground">
                {projects.length + 1}
              </p>
            </div>
            <div className="px-6 py-1 border-l border-border/40">
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground whitespace-nowrap">Atrasados</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-0.5 text-status-risk">
                0
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 relative w-full sm:w-80">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 h-3.5 w-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            type="search" placeholder="Buscar por proposta, cliente..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full h-10 sm:h-9 pl-9 pr-3 text-[13px] border border-input rounded-md bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-all duration-200"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-5 md:p-7">
        {isLoadingProjects ? (
          <div className="flex items-center justify-center h-40">
            <span className="loading-spinner">Carregando...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {/* NEXUS 710 Mock Project */}
            {(!search || "nexus 710".includes(search.toLowerCase()) || "brasal".includes(search.toLowerCase())) && (
              <div
                onClick={() => navigate(`/internal/materials/mock-nexus-710`)}
                className="group relative flex flex-col bg-card border border-border/50 rounded-xl p-5 hover:shadow-xl hover:border-primary/40 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="flex justify-between items-start mb-4 relative z-10">
                  <div>
                    <p className="text-[10px] font-mono font-semibold uppercase text-primary tracking-wider mb-1">PROPOSTA 379</p>
                    <h3 className="text-[15px] font-semibold text-foreground leading-tight">NEXUS 710</h3>
                    <p className="text-[12px] text-muted-foreground mt-1 flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" /> BRASAL Incorporação
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-muted/30 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </div>

                <div className="mt-auto pt-4 space-y-3 relative z-10">
                  <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <PackageSearch className="h-3.5 w-3.5" /> 115 itens
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> 60 dias
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-muted-foreground">Progresso</span>
                      <span className="text-foreground">68%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/50 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: '68%' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Outros Projetos */}
            {projects.map(project => {
              const client = clientsData?.find(c => c.id === project.clientId);
              return (
                <div
                  key={project.id}
                  onClick={() => navigate(`/internal/materials/${project.id}`)}
                  className="group relative flex flex-col bg-card border border-border/50 rounded-xl p-5 hover:shadow-xl hover:border-primary/40 transition-all duration-300 cursor-pointer overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="min-w-0 pr-4">
                      <p className="text-[10px] font-mono font-semibold uppercase text-primary tracking-wider mb-1">PROJETO</p>
                      <h3 className="text-[15px] font-semibold text-foreground leading-tight truncate">{project.name}</h3>
                      <p className="text-[12px] text-muted-foreground mt-1 flex items-center gap-1.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0" /> <span className="truncate">{client?.name || 'Cliente não definido'}</span>
                      </p>
                    </div>
                    <div className="h-8 w-8 shrink-0 rounded-full bg-muted/30 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>

                  <div className="mt-auto pt-4 space-y-3 relative z-10">
                    <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5" /> Suprimentos
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="text-muted-foreground">Status</span>
                        <span className="text-foreground capitalize">{project.status}</span>
                      </div>
                      <div className="h-1.5 w-full bg-muted/50 rounded-full overflow-hidden">
                        <div className="h-full bg-muted-foreground/30 rounded-full transition-all duration-500" style={{ width: '0%' }} />
                      </div>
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
