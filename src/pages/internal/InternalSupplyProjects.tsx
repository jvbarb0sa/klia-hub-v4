import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2, PackageSearch, Search, Briefcase, ChevronRight, Clock, SearchX,
} from "lucide-react";
import { useProjectsQuery, useClientsQuery } from "@/hooks/useSupabaseData";
import { cn } from "@/lib/utils";
import { SkeletonCardGrid } from "@/components/PageSkeleton";
import { OBRA_META } from "@/data/nexus710";
import { OBRA_META_LOTUS } from "@/data/lotusTower";

/**
 * Card de proposta/obra na lista de Suprimentos.
 * As obras demo (NEXUS/LOTUS) derivam de OBRA_META* — a mesma fonte usada no
 * Controlador de Matéria-Prima — para não divergirem do detalhe.
 */
type SupplyCardData = {
  id: string;
  name: string;
  client: string;
  /** chip no canto do card (ex.: "Proposta 379") */
  chip?: string;
  /** 0-100; undefined = sem detalhamento de materiais ainda */
  progress?: number;
  itens?: number;
  prazo?: string;
  status?: string;
  /** obras com detalhamento ganham o acento da marca */
  featured?: boolean;
};

const DEMO_CARDS: SupplyCardData[] = [
  {
    id: "mock-nexus-710",
    name: OBRA_META.codigo,
    client: OBRA_META.cliente,
    chip: `Proposta ${OBRA_META.proposta}`,
    progress: 68,
    itens: OBRA_META.totalItens,
    prazo: OBRA_META.prazo,
    featured: true,
  },
  {
    id: "mock-lotus-tower",
    name: OBRA_META_LOTUS.codigo,
    client: OBRA_META_LOTUS.cliente,
    chip: OBRA_META_LOTUS.proposta,
    progress: 0,
    itens: OBRA_META_LOTUS.totalItens,
    prazo: OBRA_META_LOTUS.prazo,
    featured: true,
  },
];

function SupplyProjectCard({ data, onOpen }: { data: SupplyCardData; onOpen: () => void }) {
  const hasProgress = typeof data.progress === "number";

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group flex flex-col p-5 rounded-2xl border border-border bg-card text-left w-full",
        "hover:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 cursor-pointer relative overflow-hidden",
        data.featured ? "hover:border-primary/50" : "hover:border-foreground/40",
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex gap-3 min-w-0">
          <div
            className={cn(
              "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 border",
              data.featured ? "bg-primary/10 border-primary/20" : "bg-muted border-border",
            )}
          >
            <Briefcase className={cn("h-4 w-4", data.featured ? "text-primary" : "text-muted-foreground")} />
          </div>
          <div className="min-w-0">
            <h3
              className={cn(
                "text-[15px] font-semibold text-foreground tracking-tight truncate",
                data.featured && "group-hover:text-primary transition-colors",
              )}
            >
              {data.name}
            </h3>
            <p className="text-[12px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate font-medium">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{data.client}</span>
            </p>
          </div>
        </div>
        {data.chip && (
          <span className="shrink-0 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold tracking-wider uppercase">
            {data.chip}
          </span>
        )}
      </div>

      {/* Progresso ou status */}
      <div className="flex-1">
        {hasProgress ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-bold mb-2">
              <span className="text-muted-foreground uppercase tracking-wider">Prontidão</span>
              <span className="text-foreground font-mono tabular-nums">{data.progress}%</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden border border-border/50">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500 ease-out",
                  data.progress! >= 100 ? "bg-emerald-500" : "bg-primary",
                )}
                style={{ width: `${data.progress}%` }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] font-bold mb-2">
              <span className="text-muted-foreground uppercase tracking-wider">Status</span>
              <span className="text-foreground font-semibold capitalize">{data.status || "—"}</span>
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 w-fit px-2 py-1 rounded-md">
              Sem detalhamento de materiais
            </p>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="pt-4 mt-5 border-t border-border flex items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          {typeof data.itens === "number" ? (
            <span className="text-[12px] font-semibold text-foreground flex items-center gap-1.5 whitespace-nowrap">
              <PackageSearch className={cn("h-4 w-4", data.featured ? "text-primary" : "text-muted-foreground")} />
              {data.itens} itens
            </span>
          ) : (
            <span className="text-[12px] font-medium text-muted-foreground flex items-center gap-1.5">
              <PackageSearch className="h-4 w-4" /> — itens
            </span>
          )}
          {data.prazo && (
            <span className="text-[12px] font-medium text-muted-foreground flex items-center gap-1.5 truncate">
              <Clock className="h-4 w-4 shrink-0" />
              <span className="truncate">{data.prazo}</span>
            </span>
          )}
        </div>
        <div
          className={cn(
            "flex items-center justify-center shrink-0 w-7 h-7 rounded-full bg-muted transition-all duration-300",
            data.featured
              ? "group-hover:bg-primary group-hover:text-primary-foreground"
              : "group-hover:bg-foreground group-hover:text-background",
          )}
        >
          <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </button>
  );
}

export default function InternalSupplyProjects() {
  const { data: projectsData, isLoading: isLoadingProjects } = useProjectsQuery();
  const { data: clientsData } = useClientsQuery();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const allCards = useMemo<SupplyCardData[]>(() => {
    const real: SupplyCardData[] = (projectsData || []).map((p) => {
      const client = clientsData?.find((c) => c?.id === p?.clientId);
      return {
        id: p?.id,
        name: p?.name || "Sem Nome",
        client: client?.name || "Cliente não definido",
        status: p?.status || undefined,
      };
    });
    return [...DEMO_CARDS, ...real];
  }, [projectsData, clientsData]);

  const visible = useMemo(() => {
    if (!search) return allCards;
    const q = search.toLowerCase();
    return allCards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.client.toLowerCase().includes(q) ||
        (c.chip || "").toLowerCase().includes(q),
    );
  }, [allCards, search]);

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
              {search ? (
                <>
                  <span className="font-mono text-foreground font-semibold">{visible.length}</span>
                  {" de "}
                  <span className="font-mono">{allCards.length}</span> propostas
                </>
              ) : (
                <>
                  <span className="font-mono text-foreground font-semibold">{allCards.length}</span> propostas
                </>
              )}
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-5 relative max-w-sm">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <input
            type="search"
            placeholder="Buscar por obra, cliente, proposta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
            <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center">
              <SearchX className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-medium text-foreground">Nenhuma proposta encontrada</p>
            <p className="text-[12px]">
              Nada corresponde a <span className="font-mono text-foreground">"{search}"</span> — tente outro termo.
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-1 text-[12px] font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              Limpar busca
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {visible.map((card) => (
              <SupplyProjectCard
                key={card.id}
                data={card}
                onOpen={() => navigate(`/internal/materials/${card.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
