import { useState, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight, Package, Minus, Plus, AlertCircle,
  ArrowRight, ShoppingCart, ChevronsUpDown, ArrowLeft, Smartphone, Check, Layers
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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
const STATUS_CFG: Record<string, { label: string; color: string; dot: string; bg: string }> = {
  entregue:    { label: "Entregue",    color: "text-emerald-500", dot: "bg-emerald-500", bg: "bg-emerald-500/10" },
  reservado:   { label: "Reservado",   color: "text-emerald-500", dot: "bg-emerald-500", bg: "bg-emerald-500/10" },
  "a-caminho": { label: "A caminho",   color: "text-sky-500",     dot: "bg-sky-500",     bg: "bg-sky-500/10" },
  comprado:    { label: "Comprado",    color: "text-sky-500",     dot: "bg-sky-500",     bg: "bg-sky-500/10" },
  "em-estoque":{ label: "Em estoque",  color: "text-violet-500",  dot: "bg-violet-500",  bg: "bg-violet-500/10"  },
  faltando:    { label: "Faltando",    color: "text-rose-500",    dot: "bg-rose-500",    bg: "bg-rose-500/10"  },
  aguardando:  { label: "Aguardando",  color: "text-muted-foreground", dot: "bg-muted-foreground/40", bg: "bg-muted/50" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_CFG[status] ?? STATUS_CFG["aguardando"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider font-semibold whitespace-nowrap", s.color, s.bg)}>
      <span className={cn("h-1.5 w-1.5 rounded-full flex-shrink-0", s.dot)} />
      {s.label}
    </span>
  );
}

function ReadyBar({ pct }: { pct: number }) {
  const color = pct >= 100 ? "bg-emerald-500" : pct >= 60 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden min-w-[60px]">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)} 
        />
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
      <div className="flex-shrink-0 border-b border-border bg-card">
        <div className="px-5 md:px-7 pt-6 pb-5 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <button 
                  onClick={() => navigate('/internal/materials')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3 w-3" /> Voltar
                </button>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
                <Layers className="h-5 w-5 text-muted-foreground" />
                Controlador de Matéria-Prima
              </h1>
              <p className="text-[13px] text-muted-foreground mt-1 font-medium">
                {pageTitle} <span className="text-border mx-1">/</span> {pageSubtitle}
              </p>
            </div>

            <div className="flex items-stretch gap-3 flex-shrink-0">
              {[
                { label: "Prontidão",   value: `${kpi.prontidao}%`,              risk: kpi.prontidao < 60 },
                { label: "Quadros Prontos",   value: `${kpi.quadrosProntos}/${kpi.total}` },
                { label: "Faltando",    value: `${kpi.faltando}`,                risk: kpi.faltando > 0 },
                { label: "Aguardando",value: `${kpi.aguardando}` },
              ].map((k, i) => (
                <div key={i} className="px-4 py-2 bg-background border border-border rounded-lg min-w-[120px]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{k.label}</p>
                  <p className={cn("font-mono text-xl font-medium tabular-nums mt-1", k.risk ? "text-rose-500" : "text-foreground")}>
                    {k.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-80 flex-shrink-0 group">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 h-4 w-4 group-focus-within:text-primary transition-colors pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35" strokeWidth={2} strokeLinecap="round" />
              </svg>
              <input
                type="search" placeholder="Buscar quadro, componente, código..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-[13px] border border-border/60 rounded-md bg-muted/10 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all duration-200"
              />
            </div>

            <div className="flex items-center h-9 p-1 bg-muted/20 border border-border rounded-md relative">
              {FILTERS.map(f => {
                const isActive = filter === f.key;
                return (
                  <button key={f.key} onClick={() => setFilter(f.key)}
                    className={cn("relative h-7 px-3 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer z-10",
                      isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {isActive && (
                      <motion.div
                        layoutId="filter-active"
                        className="absolute inset-0 bg-background rounded-[4px] shadow-sm border border-border"
                        initial={false}
                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                    <span className={cn("relative z-10 font-mono text-[10px] tabular-nums px-1 rounded-sm", isActive ? "bg-muted text-foreground" : "bg-background border border-border text-muted-foreground")}>
                      {filterCounts[f.key]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1" />

            <Button size="sm" variant="outline"
              onClick={() => { if (allOpen) setExpanded(new Set()); else setExpanded(new Set(visible.map(q => q.id))); }}
              className="h-9 gap-2 text-[12px] text-muted-foreground hover:text-foreground">
              <ChevronsUpDown className="h-3.5 w-3.5" />
              {allOpen ? "Recolher" : "Expandir"} tudo
            </Button>

            <MobileUploadDialog 
              onUploadSuccess={() => toast({ description: "Comprovante anexado aos documentos do projeto." })}
              trigger={
                <Button size="sm" variant="outline" className="h-9 gap-2 text-[12px] text-muted-foreground hover:text-foreground">
                  <Smartphone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Magic Upload</span>
                </Button>
              }
            />

            <Button size="sm" disabled={kpi.faltando === 0} onClick={openBuyAll}
              className="h-9 gap-2 text-[12px] bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 border-0">
              <ShoppingCart className="h-3.5 w-3.5" />
              Disparar compra
              {kpi.faltando > 0 && (
                <span className="ml-0.5 bg-background/20 text-background rounded-md px-1.5 py-0.5 text-[10px] font-mono leading-none">{kpi.faltando}</span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5">
        <div className="flex-1 overflow-x-auto overflow-y-auto min-h-0">
          <div className="border border-border rounded-lg bg-background overflow-hidden min-w-[860px]">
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
                <div key={quadro.id} className="border-t border-border first:border-t-0">
                  {/* Quadro row */}
                  <button
                    className={cn("w-full grid items-center gap-4 px-5 py-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:bg-accent/5 group",
                      isOpen ? "bg-accent/5" : "hover:bg-accent/5")}
                    style={{ gridTemplateColumns: "18px 120px 1fr 180px 140px 100px" }}
                    onClick={() => toggle(quadro.id)}
                    disabled={!quadro.detalhado}
                  >
                    <ChevronRight className={cn("h-4 w-4 text-muted-foreground/50 flex-shrink-0 transition-transform group-hover:text-foreground", isOpen && "rotate-90")} />

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/50">{quadro.id}</span>
                      {quadro.qtd > 1 && (
                        <span className="font-mono text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-px rounded border border-primary/20">×{quadro.qtd}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground truncate leading-tight">{quadro.codigo}</p>
                      <p className="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">{quadro.tipo}{quadro.norma ? ` · ${quadro.norma}` : ""}</p>
                    </div>

                    <div className="pr-4">
                      {quadro.detalhado ? <ReadyBar pct={calc.pctReal} /> : (
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1.5 bg-muted/40 w-fit px-2 py-0.5 rounded-md">
                          <AlertCircle className="h-3 w-3" />Sem detalhamento
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {quadro.detalhado ? (
                        calc.faltando > 0
                          ? <><span className="text-[11px] text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded font-medium">{calc.faltando} faltando</span> <span className="text-[11px] text-muted-foreground">· {quadro.materiais.length} itens</span></>
                          : <><span className="text-[11px] text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded font-medium">{calc.prontos}/{calc.total} prontos</span></>
                      ) : <span className="text-[11px] text-muted-foreground">—</span>}
                    </div>
                    
                    <div className="flex justify-end pr-2">
                      {quadro.detalhado && calc.pctReal === 100 && (
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-500 flex items-center gap-1">
                          <Check className="h-3 w-3" strokeWidth={3} /> Pronto
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Materials */}
                  <AnimatePresence initial={false}>
                    {isOpen && quadro.detalhado && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden bg-accent/5 border-t border-border"
                      >
                        {/* Mat head */}
                        <div className="grid items-center gap-4 px-5 pl-[46px] h-9 bg-muted/10 border-b border-border"
                          style={{ gridTemplateColumns: "1fr 120px 40px 40px 56px 56px 64px 90px 90px" }}>
                          {["Componente", "Fabricante", "Nec.", "Estq.", "Reserv.", "Comprar", "Prazo", "Situação", "Ações"].map((h, i) => (
                            <span key={i} className={cn("text-[10px] font-semibold uppercase tracking-[0.05em] text-muted-foreground/70", 
                              (i >= 2 && i <= 6) && "text-right")}>{h}</span>
                          ))}
                        </div>

                        {matsFiltered.length === 0 && (
                          <p className="px-[46px] py-6 text-[13px] text-muted-foreground">Nenhum material corresponde à busca.</p>
                        )}

                        <div className="py-1">
                          {matsFiltered.map(mat => {
                            const { aComprar, podeReservar } = matCalc(mat);
                            const status = mat.baixa ? "reservado" : recalcStatus(mat);
                            return (
                              <div key={mat.codigo}
                                className="grid items-center gap-4 px-5 pl-[46px] py-2.5 border-b border-border/40 last:border-b-0 hover:bg-muted/20 transition-colors duration-150"
                                style={{ gridTemplateColumns: "1fr 120px 40px 40px 56px 56px 64px 90px 90px" }}>

                                <div className="min-w-0 flex flex-col justify-center">
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <p className="font-mono text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{mat.codigo}</p>
                                    <p className="text-[10px] text-muted-foreground/60 truncate">{mat.tipo}</p>
                                  </div>
                                  <p className="text-[13px] text-foreground font-medium leading-snug truncate">{mat.descricao}</p>
                                </div>
                                <p className="text-[12px] text-muted-foreground truncate">{mat.fabricante}</p>
                                
                                <p className="font-mono text-[13px] tabular-nums text-foreground text-right">{mat.necessaria}</p>
                                <p className={cn("font-mono text-[13px] tabular-nums text-right", mat.estoque === 0 ? "text-muted-foreground/40" : "text-foreground")}>{mat.estoque || "—"}</p>
                                <p className={cn("font-mono text-[13px] tabular-nums text-right", mat.reservado === 0 ? "text-muted-foreground/40" : "text-emerald-500 font-medium")}>{mat.reservado || "—"}</p>
                                <p className={cn("font-mono text-[13px] tabular-nums font-semibold text-right", aComprar > 0 ? "text-rose-500" : "text-muted-foreground/40")}>
                                  {aComprar > 0 ? aComprar : "—"}
                                </p>
                                <p className="font-mono text-[11px] tabular-nums text-muted-foreground text-right whitespace-nowrap">
                                  {mat.prazo ? mat.prazo : "—"}
                                </p>

                                <div><StatusBadge status={status} /></div>

                                <div className="flex items-center gap-1.5 justify-end">
                                  {podeReservar > 0 && !mat.baixa && (
                                    <button onClick={() => onReservar(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                      title="Reservar do estoque para este quadro"
                                      className="inline-flex items-center justify-center gap-1 h-6 px-2 rounded-md text-[11px] font-semibold text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors duration-200 cursor-pointer">
                                      <Plus className="h-3 w-3" strokeWidth={2.5} />{podeReservar}
                                    </button>
                                  )}
                                  {aComprar > 0 && !mat.baixa && (
                                    <button onClick={() => {
                                      setBuyItems([{ ...mat, aComprar, quadroId: quadro.id, descricao: mat.descricao, fabricante: mat.fabricante, codigo: mat.codigo }]);
                                      setBuyQtds({ [mat.codigo]: aComprar });
                                      setBuyPrazo("");
                                      setBuyDialogOpen(true);
                                    }}
                                      title="Disparar pedido de compra"
                                      className="inline-flex items-center justify-center h-6 w-7 rounded-md text-foreground bg-muted hover:bg-foreground hover:text-background transition-colors duration-200 cursor-pointer">
                                      <ShoppingCart className="h-3 w-3" strokeWidth={2} />
                                    </button>
                                  )}
                                  {aComprar === 0 && mat.reservado >= mat.necessaria && !mat.baixa && (
                                    <button onClick={() => onBaixa(quadro.id, mat.codigo, mat.id, mat.descricao)}
                                      className="inline-flex items-center justify-center h-6 w-7 rounded-md text-muted-foreground border border-border/60 hover:border-emerald-500 hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors duration-200 cursor-pointer"
                                      title="Dar baixa de consumo na produção">
                                      <Check className="h-3 w-3" strokeWidth={2.5} />
                                    </button>
                                  )}
                                  {mat.baixa && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500 uppercase tracking-wider pr-1">
                                      <Check className="h-3 w-3" strokeWidth={3} /> Baixado
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
            <Button variant="ghost" size="sm" onClick={() => setBuyDialogOpen(false)} className="hover:bg-accent/5">Cancelar</Button>
            <Button size="sm" onClick={confirmBuy}
              disabled={Object.values(buyQtds).every(v => v === 0)}
              className="bg-foreground text-background hover:bg-foreground/90 gap-1.5 border-0">
              <ArrowRight className="h-3.5 w-3.5" />
              Confirmar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
