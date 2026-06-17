import { useState, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight, Package, Minus, Plus, AlertCircle,
  ArrowRight, ShoppingCart, ChevronsUpDown, ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { OBRA_META } from "@/data/nexus710";
import { useBoards, useReserveMaterial, useBaixaMaterial, useCreatePurchaseOrder } from "@/hooks/useInventory";
import { useProjectsQuery } from "@/hooks/useSupabaseData";
import type { BoardWithMaterials, BoardMaterial } from "@/types/inventory";

// ─── helpers ─────────────────────────────────────────────────────────────────
function clone<T>(x: T): T { return JSON.parse(JSON.stringify(x)); }

function matCalc(m: BoardMaterial) {
  const aComprar = Math.max(0, m.necessaria - m.reservado - m.comprado - m.estoque);
  const podeReservar = Math.min(Math.max(0, m.necessaria - m.reservado), m.estoque);
  const atendido = Math.min(m.necessaria, m.reservado + m.estoque + m.comprado);
  return { aComprar, podeReservar, atendido };
}

function quadroCalc(q: BoardWithMaterials) {
  const total = q.materiais.length;
  const prontos = q.materiais.filter(m => m.reservado >= m.necessaria || m.baixa).length;
  const faltando = q.materiais.filter(m => matCalc(m).aComprar > 0).length;
  const pct = total === 0 ? 100 : Math.round((prontos / total) * 100);
  const allMats = q.materiais.reduce((s, m) => s + m.necessaria, 0);
  const atendido = q.materiais.reduce((s, m) => s + matCalc(m).atendido, 0);
  const pctReal = allMats === 0 ? 100 : Math.round((atendido / allMats) * 100);
  return { total, prontos, faltando, pct, pctReal };
}

function recalcStatus(m: BoardMaterial): string {
  if (m.baixa) return "reservado";
  if (m.reservado >= m.necessaria) return "reservado";
  if (m.comprado > 0) return "a-caminho";
  if (m.estoque > 0) return "em-estoque";
  return "faltando";
}

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_CFG: Record<string, { label: string; color: string; dot: string }> = {
  entregue:    { label: "Entregue",    color: "text-status-success", dot: "bg-status-success" },
  reservado:   { label: "Reservado",   color: "text-status-success", dot: "bg-status-success" },
  "a-caminho": { label: "A caminho",   color: "text-status-info",    dot: "bg-status-info" },
  comprado:    { label: "Comprado",    color: "text-status-info",    dot: "bg-status-info" },
  "em-estoque":{ label: "Em estoque",  color: "text-status-cooling", dot: "bg-status-cooling"  },
  faltando:    { label: "Faltando",    color: "text-status-risk",    dot: "bg-status-risk"  },
  aguardando:  { label: "Aguardando",  color: "text-muted-foreground",   dot: "bg-muted-foreground/40" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_CFG[status] ?? STATUS_CFG["aguardando"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap bg-muted/20 border border-border/40", s.color)}>
      <span className={cn("h-1.5 w-1.5 rounded-full flex-shrink-0", s.dot)} />
      {s.label}
    </span>
  );
}

function ReadyBar({ pct }: { pct: number }) {
  const color = pct >= 100 ? "bg-status-success" : pct >= 60 ? "bg-status-warning" : "bg-status-risk";
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-[5px] rounded-full bg-border overflow-hidden min-w-[60px]">
        <div className={cn("h-full rounded-full transition-all duration-300 ease-in-out", color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[11px] tabular-nums text-muted-foreground w-8 text-right flex-shrink-0">{pct}%</span>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
const FORNECEDORES = ["Sonepar", "Dimensional", "Rexel", "Compra direta — fabricante"];
type FilterKey = "todos" | "pronto" | "parcial" | "faltando" | "aguardando";

export default function InternalMaterials() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: projects } = useProjectsQuery();
  const project = projects?.find((p: any) => p.id === id);

  const { data: boardsData, isLoading } = useBoards(id);
  const quadros = boardsData || [];

  const { mutateAsync: reserveMaterial } = useReserveMaterial();
  const { mutateAsync: baixaMaterial } = useBaixaMaterial();
  const { mutateAsync: createPurchaseOrder } = useCreatePurchaseOrder();

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["A2", "A13"]));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("todos");
  const [buyDialogOpen, setBuyDialogOpen] = useState(false);
  const [buyItems, setBuyItems] = useState<Array<{codigo:string;descricao:string;fabricante:string;aComprar:number;quadroId:string}>>([]);
  const [buyQtds, setBuyQtds] = useState<Record<string,number>>({});
  const [buyFornecedor, setBuyFornecedor] = useState(FORNECEDORES[0]);
  const [buyPrazo, setBuyPrazo] = useState("");
  const { toast } = useToast();

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const kpi = useMemo(() => {
    const allMats = quadros.flatMap(q => q.materiais);
    const faltando = allMats.filter(m => matCalc(m).aComprar > 0).length;
    const quadrosProntos = quadros.filter(q => quadroCalc(q).pctReal === 100).length;
    const prontidao = quadros.length === 0 ? 100
      : Math.round(quadros.reduce((s, q) => s + quadroCalc(q).pctReal, 0) / quadros.length);
    const aguardando = quadros.filter(q => !q.detalhado).length;
    return { faltando, quadrosProntos, prontidao, aguardando, total: quadros.length };
  }, [quadros]);

  // ── Filter counts ─────────────────────────────────────────────────────────
  const filterCounts = useMemo(() => {
    const counts: Record<FilterKey, number> = { todos: quadros.length, pronto: 0, parcial: 0, faltando: 0, aguardando: 0 };
    quadros.forEach(q => {
      if (!q.detalhado) { counts.aguardando++; return; }
      const c = quadroCalc(q);
      if (c.faltando > 0) counts.faltando++;
      else if (c.pctReal >= 100) counts.pronto++;
      else counts.parcial++;
    });
    return counts;
  }, [quadros]);

  // ── Visible quadros ───────────────────────────────────────────────────────
  const visible = useMemo(() => {
    let list = quadros;
    if (filter === "pronto") list = list.filter(q => q.detalhado && quadroCalc(q).faltando === 0 && quadroCalc(q).pctReal === 100);
    else if (filter === "parcial") list = list.filter(q => q.detalhado && quadroCalc(q).pctReal < 100 && quadroCalc(q).faltando === 0);
    else if (filter === "faltando") list = list.filter(q => q.detalhado && quadroCalc(q).faltando > 0);
    else if (filter === "aguardando") list = list.filter(q => !q.detalhado);

    if (search) {
      const t = search.toLowerCase();
      list = list.filter(q =>
        (q.id + q.codigo + q.tipo).toLowerCase().includes(t) ||
        q.materiais.some(m => (m.descricao + m.codigo + m.fabricante + m.tipo).toLowerCase().includes(t))
      );
    }
    return list;
  }, [quadros, filter, search]);

  const allOpen = visible.length > 0 && visible.every(q => expanded.has(q.id) || !!search);

  // ── Mutations ─────────────────────────────────────────────────────────────
  const onReservar = useCallback(async (quadroId: string, codigo: string, matId: string, matDescricao: string) => {
    const q = quadros.find(x => x.id === quadroId);
    const m = q?.materiais.find(x => x.codigo === codigo);
    if (!m) return;
    const pode = Math.min(Math.max(0, m.necessaria - m.reservado), m.estoque);
    if (pode <= 0) return;
    
    try {
      await reserveMaterial({ materialId: matId, quantidade: pode, boardId: quadroId, codigo, descricao: matDescricao });
      toast({ description: `${pode} un reservadas · ${m.descricao.slice(0, 40)}` });
    } catch (e: any) {
      toast({ title: "Erro ao reservar", description: e.message, variant: "destructive" });
    }
  }, [quadros, reserveMaterial, toast]);

  const onBaixa = useCallback(async (quadroId: string, codigo: string, matId: string, matDescricao: string) => {
    const q = quadros.find(x => x.id === quadroId);
    const m = q?.materiais.find(x => x.codigo === codigo);
    if (!m) return;

    try {
      await baixaMaterial({ materialId: matId, codigo, descricao: matDescricao });
      toast({ description: `Baixa registrada · ${m.descricao.slice(0, 40)}` });
    } catch (e: any) {
      toast({ title: "Erro na baixa", description: e.message, variant: "destructive" });
    }
  }, [quadros, baixaMaterial, toast]);

  // ── Buy dialog ────────────────────────────────────────────────────────────
  const openBuyAll = () => {
    const map: Record<string, { codigo:string;descricao:string;fabricante:string;qtd:number;quadros:string[] }> = {};
    quadros.forEach(q => q.materiais.forEach(m => {
      const c = matCalc(m);
      if (c.aComprar <= 0) return;
      if (!map[m.codigo]) map[m.codigo] = { codigo: m.codigo, descricao: m.descricao, fabricante: m.fabricante, qtd: 0, quadros: [] };
      map[m.codigo].qtd += c.aComprar;
      if (!map[m.codigo].quadros.includes(q.id)) map[m.codigo].quadros.push(q.id);
    }));
    const items = Object.values(map).map(x => ({ ...x, aComprar: x.qtd, quadroId: x.quadros.join(", ") }));
    if (!items.length) return;
    setBuyItems(items);
    setBuyQtds(Object.fromEntries(items.map(i => [i.codigo, i.aComprar])));
    setBuyPrazo("");
    setBuyDialogOpen(true);
  };

  const confirmBuy = async () => {
    const prazo = buyPrazo || null;
    
    // Build items payload
    const itemsPayload = buyItems.map(item => ({
      ...item,
      quantidade: buyQtds[item.codigo] ?? 0
    })).filter(i => i.quantidade > 0);

    if (itemsPayload.length === 0) return;

    try {
      await createPurchaseOrder({ fornecedor: buyFornecedor, prazo, items: itemsPayload });
      setBuyDialogOpen(false);
      const totalUn = Object.values(buyQtds).reduce((s, v) => s + v, 0);
      toast({ description: `SC gerada · ${itemsPayload.length} códigos · ${totalUn} un · ${buyFornecedor}` });
    } catch (e: any) {
      toast({ title: "Erro ao criar pedido", description: e.message, variant: "destructive" });
    }
  };

  const toggle = (id: string) => setExpanded(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: "todos", label: "Todos" },
    { key: "pronto", label: "Pronto" },
    { key: "parcial", label: "Parcial" },
    { key: "faltando", label: "Faltando" },
    { key: "aguardando", label: "Aguardando" },
  ];

  const pageTitle = id === "mock-nexus-710" 
    ? `Proposta ${OBRA_META.proposta} · ${OBRA_META.codigo} · ${OBRA_META.cliente}`
    : project ? `Projeto ${project.name}` : `Detalhes do Projeto`;
    
  const pageSubtitle = id === "mock-nexus-710"
    ? `${OBRA_META.contato} · Prazo ${OBRA_META.prazo} · ${OBRA_META.responsavel}`
    : project ? `${project.status} · ${project.city || ''}` : `Gestão de suprimentos e quadros`;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      {/* ── Header Premium ────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 md:px-10 pt-8 pb-6 border-b border-border/40 bg-background/80 backdrop-blur-xl z-10 sticky top-0">
        <div className="flex items-center gap-2 mb-4">
          <button 
            onClick={() => navigate('/internal/materials')}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-primary uppercase mb-2 bg-primary/10 inline-block px-2 py-0.5 rounded-full">
              {pageTitle}
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              Controlador de Quadros
            </h1>
            <p className="text-[15px] text-muted-foreground mt-2 leading-relaxed">
              {pageSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <Button size="sm" disabled={kpi.faltando === 0} onClick={openBuyAll}
              className="h-11 rounded-full px-6 gap-2 text-[14px] font-semibold bg-foreground text-background hover:bg-foreground/90 disabled:opacity-30 disabled:hover:bg-foreground transition-all duration-300">
              <ShoppingCart className="h-4 w-4" />
              Disparar compra
              {kpi.faltando > 0 && (
                <span className="ml-1 bg-background text-foreground rounded-full px-2 py-0.5 text-[11px] font-bold">{kpi.faltando}</span>
              )}
            </Button>
          </div>
        </div>

        {/* Bento KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-8">
          {[
            { label: "Prontidão geral", value: `${kpi.prontidao}%`, risk: kpi.prontidao < 60 },
            { label: "Quadros prontos", value: `${kpi.quadrosProntos}/${kpi.total}`, risk: false },
            { label: "Itens faltando", value: `${kpi.faltando}`, risk: kpi.faltando > 0 },
            { label: "Aguardando projeto", value: `${kpi.aguardando}`, risk: false },
          ].map((k, i) => (
            <div key={i} className="bg-muted/30 rounded-2xl p-4 md:p-5 flex flex-col justify-between transition-colors hover:bg-muted/50 border border-transparent hover:border-border/50">
              <p className="text-[11px] md:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{k.label}</p>
              <p className={cn("text-2xl md:text-3xl font-bold tracking-tight", k.risk ? "text-status-risk" : "text-foreground")}>
                {k.value}
              </p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-6">
          <div className="relative w-full sm:w-80 flex-shrink-0">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <svg className="text-muted-foreground/70 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </div>
            <input
              type="search" placeholder="Buscar quadro, componente, código..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full h-11 pl-10 pr-4 text-[14px] bg-muted/40 hover:bg-muted/60 focus:bg-background border border-border/50 focus:border-primary/50 rounded-xl text-foreground placeholder:text-muted-foreground/60 outline-none transition-all duration-300"
            />
          </div>

          <div className="flex items-center h-11 p-1 bg-muted/40 rounded-xl overflow-x-auto hide-scrollbar">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={cn("h-full px-4 rounded-lg text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap transition-all duration-200 cursor-pointer outline-none",
                  filter === f.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50")}>
                {f.label}
                <span className={cn("font-mono text-[11px] tabular-nums", filter === f.key ? "text-muted-foreground" : "text-muted-foreground/50")}>
                  {filterCounts[f.key]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex-1" />

          <Button size="sm" variant="ghost"
            onClick={() => { if (allOpen) setExpanded(new Set()); else setExpanded(new Set(visible.map(q => q.id))); }}
            className="h-11 rounded-xl px-4 gap-2 text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/40">
            <ChevronsUpDown className="h-4 w-4" />
            {allOpen ? "Recolher" : "Expandir"} tudo
          </Button>
        </div>
      </div>

      {/* ── Table Area ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-2">
          {isLoading && (
            <div className="flex items-center justify-center h-40">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="h-5 w-5 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                <span className="text-sm font-medium tracking-tight">Carregando materiais...</span>
              </div>
            </div>
          )}
          
          {!isLoading && visible.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-muted/20 rounded-3xl border border-dashed border-border/50">
              <AlertCircle className="h-8 w-8 text-muted-foreground/50 mb-3" />
              <p className="text-[14px] font-medium">Nenhum quadro encontrado.</p>
              <p className="text-[13px] opacity-70">Tente ajustar seus filtros ou busca.</p>
            </div>
          )}

          {!isLoading && visible.map(quadro => {
            const calc = quadroCalc(quadro);
            const isOpen = expanded.has(quadro.id) || !!search;

            const matsFiltered = search
              ? quadro.materiais.filter(m =>
                  (m.descricao + m.codigo + m.fabricante + m.tipo).toLowerCase().includes(search.toLowerCase()))
              : quadro.materiais;

            return (
              <div key={quadro.id} className="rounded-2xl border border-border/50 bg-background overflow-hidden transition-all duration-300">
                {/* Quadro Header Row */}
                <button
                  className={cn("w-full flex items-center gap-4 px-6 py-4 text-left transition-colors duration-200 cursor-pointer outline-none",
                    isOpen ? "bg-muted/20" : "hover:bg-muted/30")}
                  onClick={() => toggle(quadro.id)}
                  disabled={!quadro.detalhado}
                >
                  <ChevronRight className={cn("h-5 w-5 text-muted-foreground/40 flex-shrink-0 transition-transform duration-300", isOpen && "rotate-90")} />

                  <div className="flex-shrink-0 w-24">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="font-mono text-[14px] font-bold text-foreground">{quadro.id}</span>
                      {quadro.qtd > 1 && (
                        <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-px rounded-full">×{quadro.qtd}</span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">{quadro.tipo}</span>
                  </div>

                  <div className="flex-1 min-w-0 pr-4">
                    <p className="text-[14px] font-semibold text-foreground truncate">{quadro.codigo}</p>
                    <p className="text-[12px] text-muted-foreground truncate">{quadro.norma || "Padrão"}</p>
                  </div>

                  <div className="w-40 hidden md:block flex-shrink-0">
                    {quadro.detalhado ? <ReadyBar pct={calc.pctReal} /> : (
                      <span className="text-[12px] font-medium text-muted-foreground/60 flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4" />Projeto pendente
                      </span>
                    )}
                  </div>

                  <div className="w-32 flex flex-col items-end flex-shrink-0">
                    <span className="text-[13px] font-semibold text-foreground">
                      {quadro.detalhado ? (
                        calc.faltando > 0
                          ? <span className="text-status-risk">{calc.faltando} faltando</span>
                          : <span className="text-status-success">{calc.prontos}/{calc.total} ok</span>
                      ) : "—"}
                    </span>
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider mt-0.5">
                      {quadro.detalhado ? `${quadro.materiais.length} itens` : "Sem itens"}
                    </span>
                  </div>
                </button>

                {/* Materials List */}
                {isOpen && quadro.detalhado && (
                  <div className="bg-muted/10 border-t border-border/30">
                    <div className="grid items-center gap-4 px-6 pl-14 py-3 bg-muted/30 border-b border-border/20"
                      style={{ gridTemplateColumns: "minmax(200px, 1fr) 100px 60px 60px 60px 70px 100px 100px" }}>
                      {["Componente", "Tipo", "Nec.", "Estq.", "Res.", "Comprar", "Status", ""].map((h, i) => (
                        <span key={i} className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{h}</span>
                      ))}
                    </div>

                    {matsFiltered.length === 0 && (
                      <p className="px-14 py-6 text-[13px] text-muted-foreground font-medium">Nenhum material encontrado.</p>
                    )}

                    {matsFiltered.map(mat => {
                      const { aComprar, podeReservar } = matCalc(mat);
                      return (
                        <div key={mat.codigo}
                          className="grid items-center gap-4 px-6 pl-14 py-4 border-b border-border/10 last:border-b-0 hover:bg-muted/30 transition-colors duration-200"
                          style={{ gridTemplateColumns: "minmax(200px, 1fr) 100px 60px 60px 60px 70px 100px 100px" }}>

                          <div className="min-w-0 pr-4">
                            <p className="font-mono text-[11px] text-muted-foreground font-medium mb-0.5">{mat.codigo}</p>
                            <p className="text-[13px] text-foreground font-semibold leading-tight">{mat.descricao}</p>
                            <p className="text-[11.5px] text-muted-foreground mt-0.5">{mat.fabricante}</p>
                          </div>
                          
                          <p className="text-[12px] font-medium text-muted-foreground">{mat.tipo}</p>
                          
                          <p className="font-mono text-[14px] font-semibold text-foreground">{mat.necessaria}</p>
                          <p className={cn("font-mono text-[14px] font-medium", mat.estoque === 0 ? "text-muted-foreground/30" : "text-foreground")}>{mat.estoque || "—"}</p>
                          <p className={cn("font-mono text-[14px] font-medium", mat.reservado === 0 ? "text-muted-foreground/30" : "text-foreground")}>{mat.reservado || "—"}</p>
                          <p className={cn("font-mono text-[14px] font-bold", aComprar > 0 ? "text-status-risk" : "text-muted-foreground/30")}>
                            {aComprar > 0 ? aComprar : "—"}
                          </p>

                          <div className="flex items-center">
                            <StatusBadge status={mat.baixa ? "reservado" : recalcStatus(mat)} />
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            {podeReservar > 0 && !mat.baixa && (
                              <button onClick={() => onReservar(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                className="inline-flex items-center justify-center h-8 px-3 rounded-full bg-primary/10 text-primary hover:bg-primary/20 text-[12px] font-bold transition-colors">
                                <Plus className="h-3.5 w-3.5 mr-1" />{podeReservar}
                              </button>
                            )}
                            {mat.reservado >= mat.necessaria && !mat.baixa && (
                              <button onClick={() => onBaixa(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                className="inline-flex items-center justify-center h-8 px-4 rounded-full bg-foreground text-background hover:bg-foreground/90 text-[12px] font-bold transition-colors">
                                Baixar
                              </button>
                            )}
                            {mat.baixa && (
                              <span className="text-[12px] text-status-success font-bold px-2">✓ Feito</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Buy dialog ──────────────────────────────────────────────────── */}
      <Dialog open={buyDialogOpen} onOpenChange={setBuyDialogOpen}>
        <DialogContent className="max-w-[640px] max-h-[85vh] flex flex-col p-0 overflow-hidden bg-background border-none rounded-3xl shadow-2xl">
          <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4 border-b border-border/40">
            <DialogTitle className="text-xl font-bold">Disparar Solicitação de Compra</DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground mt-1.5">
              {buyItems.length} {buyItems.length === 1 ? "item em falta" : "itens em falta"} detectados no projeto.
            </DialogDescription>
          </DialogHeader>

          {/* Items list */}
          <div className="flex-1 overflow-y-auto px-2">
            <div className="grid text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-4 py-3 border-b border-border/40 sticky top-0 bg-background/95 backdrop-blur-sm z-10"
              style={{ gridTemplateColumns: "1fr 110px 100px" }}>
              <span>Material</span><span className="text-center">Quantidade</span><span className="text-right">Quadros</span>
            </div>
            <div className="p-2 space-y-1">
              {buyItems.map(item => {
                const qty = buyQtds[item.codigo] ?? 0;
                return (
                  <div key={item.codigo} className="grid items-center gap-4 p-3 rounded-xl hover:bg-muted/40 transition-colors"
                    style={{ gridTemplateColumns: "1fr 110px 100px" }}>
                    <div className="min-w-0 pr-2">
                      <p className="font-mono text-[11px] font-medium text-muted-foreground mb-0.5">{item.codigo}</p>
                      <p className="text-[13px] font-semibold text-foreground leading-tight truncate">{item.descricao}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.fabricante}</p>
                    </div>
                    <div className="flex items-center justify-between bg-background border border-border/50 rounded-lg h-9 overflow-hidden">
                      <button className="w-8 h-full flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setBuyQtds(p => ({ ...p, [item.codigo]: Math.max(0, qty - 1) }))}>
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="flex-1 text-center font-mono text-[13px] font-bold">{qty}</span>
                      <button className="w-8 h-full flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setBuyQtds(p => ({ ...p, [item.codigo]: qty + 1 }))}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-mono text-[11px] font-medium text-muted-foreground text-right truncate pl-2">{item.quadroId}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex-shrink-0 grid grid-cols-2 gap-4 p-6 bg-muted/20 border-t border-border/40">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">Fornecedor Preferencial</label>
              <select value={buyFornecedor} onChange={e => setBuyFornecedor(e.target.value)}
                className="w-full h-10 px-3 border border-border/50 rounded-xl text-[13px] font-medium bg-background text-foreground outline-none focus:border-primary/50 transition-colors">
                {FORNECEDORES.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">Prazo Desejado</label>
              <input value={buyPrazo} onChange={e => setBuyPrazo(e.target.value)} placeholder="ex: 24 jun"
                className="w-full h-10 px-3 border border-border/50 rounded-xl text-[13px] bg-background text-foreground font-mono placeholder:text-muted-foreground/40 outline-none focus:border-primary/50 transition-colors" />
            </div>
          </div>

          <DialogFooter className="flex-shrink-0 p-6 pt-0 bg-muted/20 sm:justify-between items-center">
            <div className="text-[13px] font-medium text-muted-foreground">
              Total: <span className="font-mono font-bold text-foreground ml-1 text-[15px]">
                {Object.values(buyQtds).reduce((s,v) => s+v, 0)}
              </span> un
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" className="rounded-full px-6 text-[13px] font-semibold hover:bg-background" onClick={() => setBuyDialogOpen(false)}>Cancelar</Button>
              <Button onClick={confirmBuy}
                disabled={Object.values(buyQtds).every(v => v === 0)}
                className="rounded-full px-6 text-[13px] font-bold bg-foreground text-background hover:bg-foreground/90 gap-2 transition-all">
                Enviar Solicitação <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
