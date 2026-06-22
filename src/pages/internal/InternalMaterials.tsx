import { useState, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight, Package, Minus, Plus, AlertCircle,
  ArrowRight, ShoppingCart, ChevronsUpDown, ArrowLeft, Smartphone
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { OBRA_META } from "@/data/nexus710";
import { OBRA_META_LOTUS } from "@/data/lotusTower";
import { useBoards, useReserveMaterial, useBaixaMaterial, useCreatePurchaseOrder } from "@/hooks/useInventory";
import { useProjectsQuery } from "@/hooks/useSupabaseData";
import type { BoardWithMaterials, BoardMaterial } from "@/types/inventory";
import { MobileUploadDialog } from "@/components/MobileUploadDialog";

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

  const isMockNexus = id === "mock-nexus-710";
  const isMockLotus = id === "mock-lotus-tower";
  const activeMeta = isMockNexus ? OBRA_META : isMockLotus ? OBRA_META_LOTUS : null;

  const pageTitle = activeMeta 
    ? `Proposta ${activeMeta.proposta} · ${activeMeta.codigo} · ${activeMeta.cliente}`
    : project ? `Projeto ${project.name}` : `Detalhes do Projeto`;
    
  const pageSubtitle = activeMeta
    ? `${activeMeta.contato} · Prazo ${activeMeta.prazo} · ${activeMeta.responsavel}`
    : project ? `${project.status} · ${project.city || ''}` : `Gestão de suprimentos e quadros`;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <button 
                onClick={() => navigate('/internal/materials')}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" /> Voltar para Propostas
              </button>
            </div>
            <p className="font-mono text-[11px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              {pageTitle}
            </p>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Controlador de Matéria-Prima
            </h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              {pageSubtitle}
            </p>
          </div>

          <div className="flex items-stretch gap-0 flex-shrink-0">
            {[
              { label: "Prontidão geral",   value: `${kpi.prontidao}%`,              risk: kpi.prontidao < 60 },
              { label: "Quadros prontos",   value: `${kpi.quadrosProntos}/${kpi.total}` },
              { label: "Itens faltando",    value: `${kpi.faltando}`,                risk: kpi.faltando > 0 },
              { label: "Aguardando projeto",value: `${kpi.aguardando}` },
            ].map((k, i) => (
              <div key={i} className="px-6 py-1 border-l border-border/40 first:pl-0 first:border-l-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground whitespace-nowrap">{k.label}</p>
                <p className={cn("font-mono text-2xl font-medium tabular-nums mt-0.5", k.risk ? "text-status-risk" : "text-foreground")}>
                  {k.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3 mt-4 flex-wrap">
          <div className="relative w-72 flex-shrink-0">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 h-3.5 w-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="search" placeholder="Buscar quadro, componente, código, fabricante…"
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full h-10 sm:h-9 pl-9 pr-3 text-[13px] border border-input rounded-md bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-all duration-200"
            />
          </div>

          <div className="flex items-center h-10 sm:h-9 p-1 bg-muted/30 border border-border/50 rounded-md">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={cn("h-7 px-3 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  filter === f.key ? "bg-background text-foreground shadow-sm ring-1 ring-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/50")}>
                {f.label}
                <span className={cn("font-mono text-[10px] tabular-nums", filter === f.key ? "text-muted-foreground" : "text-muted-foreground/50")}>
                  {filterCounts[f.key]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex-1" />

          <Button size="sm" variant="outline"
            onClick={() => { if (allOpen) setExpanded(new Set()); else setExpanded(new Set(visible.map(q => q.id))); }}
            className="h-10 sm:h-8 gap-1.5 text-[12px]">
            <ChevronsUpDown className="h-3.5 w-3.5" />
            {allOpen ? "Recolher" : "Expandir"} tudo
          </Button>

          <Button size="sm" disabled={kpi.faltando === 0} onClick={openBuyAll}
            className="h-10 sm:h-8 gap-1.5 text-[12px] bg-primary hover:bg-primary/90 disabled:opacity-40">
            <ShoppingCart className="h-3.5 w-3.5" />
            Disparar compra
            {kpi.faltando > 0 && (
              <span className="ml-0.5 bg-white/20 rounded-full px-1.5 text-[10px] font-mono">{kpi.faltando}</span>
            )}
          </Button>

          <MobileUploadDialog 
            onUploadSuccess={() => toast({ description: "Comprovante anexado aos documentos do projeto." })}
            trigger={
              <Button size="sm" variant="outline" className="h-10 sm:h-8 gap-1.5 text-[12px] hover:text-primary">
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Magic Upload</span>
              </Button>
            }
          />
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5">
        <div className="flex-1 overflow-x-auto overflow-y-auto min-h-0">
          <div className="border border-border rounded-[6px] bg-card overflow-hidden min-w-[860px]">
            {isLoading && (
              <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                <span className="loading-spinner">Carregando...</span>
              </div>
            )}
            
            {!isLoading && visible.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                <AlertCircle className="h-6 w-6 text-border" />
                <p className="text-[12.5px]">Nenhum quadro para os filtros selecionados.</p>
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
                <div key={quadro.id} className="border-t border-border/30 first:border-t-0">
                  {/* Quadro row */}
                  <button
                    className={cn("w-full grid items-center gap-3 px-5 py-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:bg-accent/20",
                      isOpen ? "bg-muted/30" : "hover:bg-accent/40")}
                    style={{ gridTemplateColumns: "18px 112px 1fr 160px 120px 90px" }}
                    onClick={() => toggle(quadro.id)}
                    disabled={!quadro.detalhado}
                  >
                    <ChevronRight className={cn("h-4 w-4 text-muted-foreground/50 flex-shrink-0 transition-transform", isOpen && "rotate-90")} />

                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[12px] font-semibold text-foreground">{quadro.id}</span>
                      {quadro.qtd > 1 && (
                        <span className="font-mono text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-px rounded-full">×{quadro.qtd}</span>
                      )}
                    </div>

                    <div>
                      <p className="text-[13px] font-medium text-foreground truncate">{quadro.codigo}</p>
                      <p className="text-[11px] text-muted-foreground">{quadro.tipo}{quadro.norma ? ` · ${quadro.norma}` : ""}</p>
                    </div>

                    {quadro.detalhado ? <ReadyBar pct={calc.pctReal} /> : (
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5" />Sem detalhamento
                      </span>
                    )}

                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {quadro.detalhado ? (
                        calc.faltando > 0
                          ? <><span className="text-status-risk font-medium">{calc.faltando} faltando</span> · {quadro.materiais.length} itens</>
                          : <>{calc.prontos}/{calc.total} prontos</>
                      ) : "—"}
                    </span>
                    <div />
                  </button>

                  {/* Materials */}
                  {isOpen && quadro.detalhado && (
                    <div className="bg-muted/10 border-t border-border/20">
                      {/* Mat head */}
                      <div className="grid items-center gap-3 px-5 pl-12 h-10 bg-muted/40 border-b border-border/20"
                        style={{ gridTemplateColumns: "1fr 110px 54px 54px 54px 54px 100px 90px" }}>
                        {["Componente / Fabricante", "Tipo", "Nec.", "Estq.", "Reserv.", "Comprar", "Situação", "Ações"].map((h, i) => (
                          <span key={i} className="text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">{h}</span>
                        ))}
                      </div>

                      {matsFiltered.length === 0 && (
                        <p className="px-12 py-5 text-[13px] text-muted-foreground">Nenhum material corresponde à busca.</p>
                      )}

                      {matsFiltered.map(mat => {
                        const { aComprar, podeReservar } = matCalc(mat);
                        return (
                          <div key={mat.codigo}
                            className="grid items-center gap-3 px-5 pl-12 py-3 border-b border-border/10 last:border-b-0 hover:bg-accent/20 transition-colors duration-200"
                            style={{ gridTemplateColumns: "1fr 110px 54px 54px 54px 54px 100px 90px" }}>

                            <div className="min-w-0">
                              <p className="font-mono text-[10.5px] text-muted-foreground">{mat.codigo}</p>
                              <p className="text-[13px] text-foreground font-medium leading-tight mt-px">{mat.descricao}</p>
                              <p className="text-[11px] text-muted-foreground">{mat.fabricante}</p>
                            </div>
                            <p className="text-xs text-muted-foreground">{mat.tipo}</p>
                            <p className="font-mono text-[13px] tabular-nums text-muted-foreground">{mat.necessaria}</p>
                            <p className={cn("font-mono text-[13px] tabular-nums", mat.estoque === 0 ? "text-muted-foreground/40" : "text-foreground")}>{mat.estoque || "—"}</p>
                            <p className={cn("font-mono text-[13px] tabular-nums", mat.reservado === 0 ? "text-muted-foreground/40" : "text-foreground")}>{mat.reservado || "—"}</p>
                            <p className={cn("font-mono text-[13px] tabular-nums font-semibold", aComprar > 0 ? "text-status-risk" : "text-muted-foreground/40")}>
                              {aComprar > 0 ? aComprar : "—"}
                            </p>

                            <StatusBadge status={mat.baixa ? "reservado" : recalcStatus(mat)} />

                            <div className="flex items-center gap-1.5">
                              {podeReservar > 0 && !mat.baixa && (
                                <button onClick={() => onReservar(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                  className="inline-flex items-center gap-1 h-6 px-2.5 border border-dashed border-border/80 rounded text-[11px] font-medium text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-colors duration-200 cursor-pointer">
                                  <Plus className="h-3 w-3" />{podeReservar}
                                </button>
                              )}
                              {mat.reservado >= mat.necessaria && !mat.baixa && (
                                <button onClick={() => onBaixa(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                  className="inline-flex items-center gap-1 h-6 px-2.5 border border-border rounded text-[11px] font-medium text-muted-foreground hover:bg-accent/40 hover:text-foreground transition-colors duration-200 cursor-pointer whitespace-nowrap">
                                  Dar baixa
                                </button>
                              )}
                              {mat.baixa && (
                                <span className="text-[11px] text-status-success font-medium">✓ baixado</span>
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
      </div>

      {/* ── Buy dialog ──────────────────────────────────────────────────── */}
      <Dialog open={buyDialogOpen} onOpenChange={setBuyDialogOpen}>
        <DialogContent className="max-w-[600px] max-h-[85vh] flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="text-[15px] font-semibold">Disparar pedido de compra</DialogTitle>
            <DialogDescription className="text-[12px] text-muted-foreground">
              {buyItems.length} {buyItems.length === 1 ? "item em falta" : "itens em falta"} — confirme as quantidades e o fornecedor.
            </DialogDescription>
          </DialogHeader>

          {/* Items list */}
          <div className="flex-1 overflow-y-auto -mx-1 px-1 min-h-0">
            <div className="grid text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground pb-2 border-b border-border/50"
              style={{ gridTemplateColumns: "1fr 96px 120px" }}>
              <span>Item</span><span className="text-right">Qtd.</span><span>Quadros</span>
            </div>
            {buyItems.map(item => {
              const qty = buyQtds[item.codigo] ?? 0;
              return (
                <div key={item.codigo} className="grid items-center gap-3 py-3 border-b border-border/15 last:border-b-0 hover:bg-accent/5 transition-colors"
                  style={{ gridTemplateColumns: "1fr 96px 120px" }}>
                  <div>
                    <p className="font-mono text-[11px] text-muted-foreground">{item.codigo} · {item.fabricante}</p>
                    <p className="text-[13px] font-medium text-foreground leading-tight mt-0.5">{item.descricao}</p>
                  </div>
                  <div className="flex items-center gap-0 border border-input rounded-md h-9 overflow-hidden">
                    <button className="w-8 h-full grid place-items-center hover:bg-accent/40 transition-colors duration-200 cursor-pointer text-muted-foreground hover:text-foreground"
                      onClick={() => setBuyQtds(p => ({ ...p, [item.codigo]: Math.max(0, qty - 1) }))}>
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="flex-1 text-center font-mono text-[13px] tabular-nums font-medium">{qty}</span>
                    <button className="w-8 h-full grid place-items-center hover:bg-accent/40 transition-colors duration-200 cursor-pointer text-muted-foreground hover:text-foreground"
                      onClick={() => setBuyQtds(p => ({ ...p, [item.codigo]: qty + 1 }))}>
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground truncate">{item.quadroId}</p>
                </div>
              );
            })}
          </div>

          <div className="flex-shrink-0 grid grid-cols-2 gap-3 pt-3 border-t border-border/40">
            <div>
              <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground block mb-1">Fornecedor</label>
              <select value={buyFornecedor} onChange={e => setBuyFornecedor(e.target.value)}
                className="w-full h-9 px-2.5 border border-input rounded text-[12px] bg-card text-foreground">
                {FORNECEDORES.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground block mb-1">Previsão de entrega</label>
              <input value={buyPrazo} onChange={e => setBuyPrazo(e.target.value)} placeholder="ex: 24 jun"
                className="w-full h-9 px-2.5 border border-input rounded text-[12px] bg-card text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary" />
            </div>
          </div>

          <DialogFooter className="flex-shrink-0 pt-2">
            <span className="text-[12px] text-muted-foreground mr-auto">
              Total: <span className="font-mono font-semibold text-foreground">
                {Object.values(buyQtds).reduce((s,v) => s+v, 0)}
              </span> un.
            </span>
            <Button variant="ghost" size="sm" onClick={() => setBuyDialogOpen(false)}>Cancelar</Button>
            <Button size="sm" onClick={confirmBuy}
              disabled={Object.values(buyQtds).every(v => v === 0)}
              className="bg-primary hover:bg-primary/90 gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" />
              Confirmar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
