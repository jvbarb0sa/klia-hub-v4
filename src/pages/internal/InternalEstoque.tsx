import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Truck, Package, Boxes, CheckCheck, ArrowRight,
  ChevronRight, Search, Download, Zap, Box, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  OBRA_META,
  type Quadro, type Material,
} from "@/data/nexus710";
import { useBoards, useReserveMaterial, useBaixaMaterial } from "@/hooks/useInventory";
import { PrintTagDialog } from "@/components/PrintTagDialog";

// ─── types ───────────────────────────────────────────────────────────────────
interface LedgerEntry {
  codigo: string;
  descricao: string;
  tipo: string;
  fabricante: string;
  necessaria: number;
  aCaminho: number;
  livre: number;
  empenhado: number;
  consumido: number;
  aComprar: number;
  saldoFisico: number;
  linhas: Array<{
    quadroId: string;
    quadroCod: string;
    necessaria: number;
    empenhado: number;
    livre: number;
    aCaminho: number;
    prazo: string | null;
    baixa: boolean;
  }>;
}

// ─── helpers ─────────────────────────────────────────────────────────────────
function matCalc(m: Material) {
  const aComprar = Math.max(0, m.necessaria - m.reservado - m.comprado - m.estoque);
  return { aComprar };
}

function buildLedger(quadros: Quadro[]): LedgerEntry[] {
  const map: Record<string, LedgerEntry> = {};
  (quadros || []).forEach(q => {
    if (!q.detalhado) return;
    (q.materiais || []).forEach(m => {
      if (!map[m.codigo]) {
        map[m.codigo] = {
          codigo: m.codigo, descricao: m.descricao,
          tipo: m.tipo, fabricante: m.fabricante,
          necessaria: 0, aCaminho: 0, livre: 0,
          empenhado: 0, consumido: 0, aComprar: 0,
          saldoFisico: 0, linhas: [],
        };
      }
      const c = map[m.codigo];
      const empen = Math.min(m.reservado, m.necessaria);
      const consum = m.baixa ? m.necessaria : 0;
      c.necessaria += m.necessaria;
      c.aCaminho   += m.comprado;
      c.livre      += m.estoque;
      c.empenhado  += empen;
      c.consumido  += consum;
      c.aComprar   += matCalc(m).aComprar;
      c.linhas.push({
        quadroId: q.id, quadroCod: q.codigo,
        necessaria: m.necessaria, empenhado: empen,
        livre: m.estoque, aCaminho: m.comprado,
        prazo: m.prazo, baixa: m.baixa,
      });
    });
  });
  return Object.values(map).map(c => ({ ...c, saldoFisico: c.livre + c.empenhado }));
}

function ledgerStatus(c: LedgerEntry) {
  if (c.aComprar > 0)               return { label: "Comprar",    variant: "risk" };
  if (c.aCaminho > 0)               return { label: "A receber",  variant: "info" };
  if (c.empenhado >= c.necessaria)  return { label: "Empenhado",  variant: "success" };
  if (c.livre > 0)                  return { label: "Em estoque", variant: "cooling" };
  return                                   { label: "—",           variant: "neutral" };
}

function StatusBadge({ variant, children }: { variant: string; children: React.ReactNode }) {
  const styles: Record<string, string> = {
    risk: "bg-status-risk/10 text-status-risk border-status-risk/20",
    info: "bg-status-info/10 text-status-info border-status-info/20",
    success: "bg-status-success/10 text-status-success border-status-success/20",
    cooling: "bg-status-warning/10 text-status-warning border-status-warning/20",
    neutral: "bg-muted/30 text-muted-foreground border-border/40",
  };
  return (
    <span className={cn("inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded border", styles[variant] || styles.neutral)}>
      {children}
    </span>
  );
}

// ─── Lifecycle diagram ───────────────────────────────────────────────────────
function Lifecycle({ tot }: { tot: { aCaminho: number; saldoFisico: number; empenhado: number; consumido: number } }) {
  const nodes = [
    { icon: Truck,      label: "A caminho",  sub: "comprado, aguardando", val: tot.aCaminho,    accent: "text-status-info", theme: "info" as const },
    { icon: Package,    label: "Em estoque", sub: "saldo físico na obra", val: tot.saldoFisico, accent: "text-status-warning", theme: "warning" as const },
    { icon: Boxes,      label: "Empenhado",  sub: "reservado a um quadro", val: tot.empenhado,  accent: "text-status-success", theme: "success" as const },
    { icon: CheckCheck, label: "Consumido",  sub: "baixado na produção",  val: tot.consumido,   accent: "text-muted-foreground", theme: "muted" as const },
  ];
  const verbs = ["Receber", "Empenhar", "Consumir"];
  
  const STYLES = {
    info: "border-status-info/20 bg-status-info/5",
    warning: "border-status-warning/20 bg-status-warning/5",
    success: "border-status-success/20 bg-status-success/5",
    muted: "border-muted/20 bg-muted/5",
  };

  const GLOWS = {
    info: "bg-status-info/20",
    warning: "bg-status-warning/20",
    success: "bg-status-success/20",
    muted: "bg-muted/20",
  };

  return (
    <div className="mb-6 flex overflow-x-auto pb-4 pt-2 -mx-5 px-5 md:-mx-7 md:px-7 hide-scrollbar">
      <div className="flex items-center min-w-max gap-3">
        {nodes.map((n, i) => (
          <div key={n.label} className="flex items-center gap-3">
            <motion.div 
              whileHover={{ y: -2, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className={cn(
                "group relative flex flex-col justify-center px-5 py-4 rounded-xl border transition-all duration-300 cursor-default overflow-hidden w-[220px] h-[100px]", 
                STYLES[n.theme]
              )}
            >
              <div className={cn(
                "absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100",
                GLOWS[n.theme]
              )} />
              
              <div className="relative z-10 flex flex-col gap-0.5">
                <div className="flex items-center gap-2 mb-2">
                  <div className={cn("p-1.5 rounded-md bg-background border border-border", n.accent)}>
                    <n.icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[11px] font-bold tracking-wider text-foreground uppercase">{n.label}</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <p className={cn("font-mono text-3xl leading-none font-semibold tabular-nums tracking-tight", n.accent)}>{n.val}</p>
                  <span className="text-xs font-medium text-muted-foreground">un</span>
                </div>
                <p className="text-[10.5px] font-medium text-muted-foreground mt-1 truncate">{n.sub}</p>
              </div>
            </motion.div>

            {i < verbs.length && (
              <div className="flex flex-col items-center justify-center w-14 gap-1.5 text-muted-foreground">
                <span className="text-[9px] font-bold uppercase tracking-[0.15em] opacity-80">{verbs[i]}</span>
                <div className="flex items-center justify-center p-1.5 rounded-full bg-muted/30 border border-border/40">
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function InternalEstoque() {
  const { data: quadros = [], isLoading } = useBoards();
  const reserveMaterial = useReserveMaterial();
  const baixaMaterial = useBaixaMaterial();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [isCompact, setIsCompact] = useState(false);
  const [openRows, setOpenRows] = useState<Set<string>>(() => new Set());
  const { toast } = useToast();

  useEffect(() => {
    setOpenRows(new Set());
  }, [query]);

  const ledger = useMemo(() =>
    buildLedger(quadros as any).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.codigo.localeCompare(b.codigo)),
    [quadros]);

  const rows = useMemo(() => {
    if (!query) return ledger;
    const t = query.toLowerCase();
    return ledger.filter(c => (c.codigo + c.descricao + c.fabricante + c.tipo).toLowerCase().includes(t));
  }, [ledger, query]);

  const grupos = useMemo(() => {
    const g: Record<string, LedgerEntry[]> = {};
    rows.forEach(c => {
      if (!g[c.tipo]) g[c.tipo] = [];
      g[c.tipo].push(c);
    });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [rows]);

  const tot = useMemo(() => ledger.reduce((a, c) => ({
    aCaminho:    a.aCaminho + c.aCaminho,
    saldoFisico: a.saldoFisico + c.saldoFisico,
    livre:       a.livre + c.livre,
    empenhado:   a.empenhado + c.empenhado,
    consumido:   a.consumido + c.consumido,
  }), { aCaminho: 0, saldoFisico: 0, livre: 0, empenhado: 0, consumido: 0 }), [ledger]);

  const aReceber = ledger.filter(c => c.aCaminho > 0).length;

  const toggle = (cod: string) => setOpenRows(s => { const n = new Set(s); if (n.has(cod)) n.delete(cod); else n.add(cod); return n; });

  const onReceber = useCallback((codigo: string) => {
    toast({
      title: "Redirecionando para Compras",
      description: `Para dar entrada no material ${codigo} (NF), acesse a lista de Compras.`,
    });
    navigate('/internal/purchases');
  }, [toast, navigate]);

  const onEmpenhar = useCallback(async (codigo: string) => {
    let pool = 0;
    (quadros || []).forEach(q => {
      if (!q.detalhado) return;
      (q.materiais || []).forEach(m => {
        if (m.codigo === codigo) pool += m.estoque;
      });
    });

    if (pool <= 0) {
      toast({ description: `Não há estoque livre para ${codigo}`, variant: "destructive" });
      return;
    }

    let allocatedPool = 0;
    const tasks: Array<{
      materialId: string;
      quantidade: number;
      boardId: string;
      codigo: string;
      descricao: string;
    }> = [];

    for (const q of (quadros || [])) {
      if (!q.detalhado) continue;
      for (const m of (q.materiais || [])) {
        if (m.codigo === codigo) {
          const need = Math.max(0, m.necessaria - m.reservado);
          const take = Math.min(need, pool - allocatedPool);
          if (take > 0) {
            tasks.push({
              materialId: m.id,
              quantidade: take,
              boardId: q.id,
              codigo: m.codigo,
              descricao: m.descricao,
            });
            allocatedPool += take;
          }
        }
      }
    }

    if (tasks.length === 0) return;

    const results = await Promise.allSettled(
      tasks.map(task => reserveMaterial.mutateAsync(task))
    );

    const successfulAllocations = results.filter(r => r.status === 'fulfilled').length;
    if (successfulAllocations > 0) {
      toast({ description: `${allocatedPool} un empenhadas · ${codigo}` });
    } else {
      toast({ description: `Falha ao empenhar material ${codigo}`, variant: "destructive" });
    }
  }, [quadros, toast, reserveMaterial]);

  const onConsumir = useCallback(async (quadroId: string, codigo: string) => {
    const q = (quadros || []).find(q => q.id === quadroId);
    if (!q || !q.detalhado) return;
    const m = (q.materiais || []).find(m => m.codigo === codigo);
    if (!m) return;

    try {
      await baixaMaterial.mutateAsync({ materialId: m.id, codigo: m.codigo, descricao: m.descricao });
      toast({ description: `Consumo registrado · ${codigo} · ${quadroId}` });
    } catch (err) {
      toast({ description: "Erro ao consumir material", variant: "destructive" });
    }
  }, [quadros, toast, baixaMaterial]);

  const GRID_COLS = "28px 1fr 120px 75px 80px 85px 85px 70px 80px 140px";

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-6 pb-5 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-muted-foreground mb-1.5">
              <Package className="h-3.5 w-3.5" />
              <p className="font-mono text-[10px] tracking-wider uppercase font-semibold">
                Ledger Físico · {OBRA_META.codigo}
              </p>
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground tracking-tight">
              Estoque &amp; Ciclo de Material
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Livro-razão centralizado por código no escopo da obra. O material segue o fluxo: <b>A caminho → Em estoque → Empenhado → Consumido</b>.
            </p>
          </div>
          <div className="flex items-stretch gap-0 flex-shrink-0 bg-muted/20 border border-border rounded-xl overflow-hidden p-1 shadow-sm">
            {[
              { label: "Em estoque", value: tot.saldoFisico, suffix: "un", accent: "text-foreground" },
              { label: "Livre",      value: tot.livre,       suffix: "un", accent: "text-foreground" },
              { label: "A receber",  value: tot.aCaminho,    suffix: "un", accent: tot.aCaminho > 0 ? "text-status-info" : "text-muted-foreground" },
            ].map((k, i) => (
              <div key={i} className="px-5 border-l border-border/50 first:border-l-0 py-2 flex flex-col justify-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">{k.label}</p>
                <p className={cn("font-mono text-xl font-semibold tabular-nums leading-none", k.accent)}>
                  {k.value}<span className="text-xs font-medium text-muted-foreground ml-1">{k.suffix}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 mt-5">
          <div className="flex items-center gap-3">
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input type="search" placeholder="Buscar código, descrição ou fabricante..."
                value={query} onChange={e => setQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-4 text-sm font-medium border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-border transition-all" />
            </div>
            {aReceber > 0 && (
              <div className="flex items-center gap-2 px-3 h-10 rounded-lg bg-status-info/10 text-status-info border border-status-info/20">
                <Truck className="h-4 w-4" />
                <span className="text-[12.5px] font-semibold">{aReceber} {aReceber === 1 ? "código" : "códigos"} a receber</span>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCompact(c => !c)}
            className="h-10 px-3 text-xs font-mono border-border gap-2"
          >
            <Boxes className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Densidade: {isCompact ? "Compacto (32px)" : "Padrão"}</span>
          </Button>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col p-5 md:p-7 space-y-6 min-h-0 bg-background">
        <Lifecycle tot={tot} />

        <div className="flex-1 flex flex-col border border-border rounded-lg bg-background overflow-hidden min-h-0">
          <div className="flex-1 overflow-y-auto overflow-x-auto min-h-0 relative">
            <div className="min-w-[960px] flex flex-col min-h-full">
              {/* Head */}
              <div className="flex-shrink-0 grid items-center gap-3 px-4 h-10 border-b border-border bg-muted/20 text-[10px] font-bold uppercase tracking-wider text-muted-foreground sticky top-0 z-30"
                style={{ gridTemplateColumns: GRID_COLS }}>
                <div />
                <div>Código · Componente</div>
                <div>Fabricante</div>
                <div className="text-right">Necessária</div>
                <div className="text-right">A caminho</div>
                <div className="text-right">Em estoque</div>
                <div className="text-right">Empenhado</div>
                <div className="text-right">Livre</div>
                <div className="text-right">Consumido</div>
                <div className="text-right pr-2">Ações</div>
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  <p className="text-sm font-medium">Carregando livro-razão de materiais...</p>
                </div>
              ) : rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <Package className="h-10 w-10 text-border mb-3" />
                  <p className="text-sm font-medium">Nenhum material encontrado no ledger.</p>
                </div>
              ) : null}

              <div className="pb-4">
                {grupos.map(([tipo, list]) => (
                  <div key={tipo} className="mb-2">
                    {/* Header do Grupo */}
                    <div className="sticky top-[40px] z-20 flex items-center gap-2 px-5 py-2.5 bg-background border-y border-border mt-4 first:mt-0">
                      <Box className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">{tipo}</span>
                      <Badge variant="secondary" className="ml-2 text-[10px] h-5 px-1.5 font-mono border-border">{list.length}</Badge>
                    </div>

                    <div className="flex flex-col">
                      {list.map(c => {
                        const st = ledgerStatus(c);
                        const isOpen = openRows.has(c.codigo);
                        const podeEmpenhar = Math.min(c.livre, Math.max(0, c.necessaria - c.empenhado));
                        const cob = c.necessaria > 0 ? Math.max(0, Math.min(1, c.empenhado / c.necessaria)) : 0;
                        return (
                          <div key={c.codigo} className="border-b border-border last:border-b-0 group/row">
                            {/* Main row */}
                            <div className={cn(
                                "grid items-center gap-3 px-4 min-w-[960px] transition-colors hover:bg-muted/30 cursor-pointer relative focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40",
                                isCompact ? "py-1.5" : "py-3.5",
                                isOpen && "bg-muted/30"
                              )}
                              style={{ gridTemplateColumns: GRID_COLS }}
                              role="button"
                              tabIndex={0}
                              aria-expanded={isOpen}
                              onClick={() => toggle(c.codigo)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggle(c.codigo);
                                }
                              }}
                            >
                              <div className="flex justify-center">
                                <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                              </div>

                              <div className="min-w-0 pr-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-foreground">{c.codigo}</span>
                                </div>
                                <p className="text-[13px] font-medium text-foreground leading-tight mt-0.5 truncate" title={c.descricao}>{c.descricao}</p>
                                
                                <div className="flex items-center gap-2 mt-1.5" onClick={e => e.stopPropagation()}>
                                  <div className="flex-1 h-1 bg-border rounded-full max-w-[140px] overflow-hidden">
                                    <div className="h-full bg-foreground rounded-full" style={{ width: `${Math.round(cob * 100)}%` }} />
                                  </div>
                                  <span className="text-[10px] text-muted-foreground font-mono">{c.empenhado}/{c.necessaria}</span>
                                </div>
                              </div>

                              <p className="text-[12px] font-medium text-muted-foreground truncate" title={c.fabricante}>{c.fabricante || "—"}</p>
                              
                              <p className="font-mono text-[13px] font-medium tabular-nums text-right text-muted-foreground">{c.necessaria}</p>

                              <div className="text-right">
                                {c.aCaminho > 0
                                  ? <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-status-info/10 text-status-info font-mono text-[12px] font-bold min-w-[28px]">{c.aCaminho}</span>
                                  : <span className="text-[12px] text-muted-foreground">—</span>}
                              </div>
                              
                              <div className="text-right">
                                {c.saldoFisico > 0
                                  ? <span className="font-mono text-[13px] font-bold text-foreground">{c.saldoFisico}</span>
                                  : <span className="text-[12px] text-muted-foreground">—</span>}
                              </div>
                              
                              <div className="text-right">
                                {c.empenhado > 0
                                  ? <span className="font-mono text-[13px] font-medium tabular-nums text-foreground">{c.empenhado}</span>
                                  : <span className="text-[12px] text-muted-foreground">—</span>}
                              </div>
                              
                              <div className="text-right">
                                {c.livre > 0
                                  ? <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-[12px] font-bold min-w-[28px]">{c.livre}</span>
                                  : <span className="text-[12px] text-muted-foreground">0</span>}
                              </div>
                              
                              <div className="text-right">
                                {c.consumido > 0
                                  ? <span className="font-mono text-[13px] font-medium tabular-nums text-muted-foreground">{c.consumido}</span>
                                  : <span className="text-[12px] text-muted-foreground">—</span>}
                              </div>

                              <div className="flex justify-end gap-1.5 items-center" onClick={e => e.stopPropagation()}>
                                {c.aCaminho > 0 ? (
                                  <Button size="sm" className="h-7 px-2.5 gap-1.5 text-[11px] font-bold bg-foreground text-background hover:bg-foreground/90 border-0"
                                    onClick={() => onReceber(c.codigo)}>
                                    <Download className="h-3 w-3" /> Receber
                                  </Button>
                                ) : podeEmpenhar > 0 ? (
                                  <Button size="sm" variant="outline" className="h-7 px-2.5 gap-1.5 text-[11px] font-bold text-foreground border-border hover:bg-muted"
                                    onClick={() => onEmpenhar(c.codigo)}>
                                    <Boxes className="h-3 w-3" /> Empenhar
                                  </Button>
                                ) : (
                                  <StatusBadge variant={st.variant}>{st.label}</StatusBadge>
                                )}
                                <PrintTagDialog codigo={c.codigo} descricao={c.descricao} fabricante={c.fabricante} />
                              </div>
                            </div>

                            {/* Breakdown by quadro */}
                            <AnimatePresence>
                              {isOpen && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden bg-muted/20 border-t border-border"
                                >
                                  <div className="grid items-center gap-3 px-4 pl-14 h-9 border-b border-border text-[9px] font-bold uppercase tracking-wider text-muted-foreground"
                                    style={{ gridTemplateColumns: "1fr 90px 90px 90px 90px 120px" }}>
                                    <span>Quadro de Destino</span>
                                    <span className="text-right">Necessária</span>
                                    <span className="text-right">Empenhado</span>
                                    <span className="text-right">Livre (Obra)</span>
                                    <span className="text-right">A receber</span>
                                    <span>Status</span>
                                  </div>
                                  <div className="py-1 pb-2">
                                    {c.linhas.map((l) => {
                                      const falta = Math.max(0, l.necessaria - l.empenhado);
                                      const podeConsumir = !l.baixa && l.empenhado >= l.necessaria;
                                      return (
                                        <div key={`${l.quadroId}-${c.codigo}`}
                                          className="grid items-center gap-3 px-4 pl-14 py-2 hover:bg-muted/40 transition-colors"
                                          style={{ gridTemplateColumns: "1fr 90px 90px 90px 90px 120px" }}>
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span className="font-mono text-[10px] font-bold text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded border border-border/50">{l.quadroId}</span>
                                            <span className="text-xs font-medium truncate" title={l.quadroCod}>{l.quadroCod}</span>
                                          </div>
                                          <p className="font-mono text-xs font-medium text-right text-muted-foreground">{l.necessaria}</p>
                                          <p className={cn("font-mono text-xs font-medium text-right", l.empenhado === 0 ? "text-muted-foreground" : "text-foreground")}>{l.empenhado || "—"}</p>
                                          <p className={cn("font-mono text-xs font-medium text-right", l.livre === 0 ? "text-muted-foreground" : "text-foreground")}>{l.livre || "—"}</p>
                                          <div className="text-right">
                                            {l.aCaminho > 0
                                              ? <div className="flex flex-col items-end">
                                                  <span className="font-mono text-[11px] font-bold text-status-info">{l.aCaminho}</span>
                                                  {l.prazo && <span className="text-[9px] text-muted-foreground">{l.prazo}</span>}
                                                </div>
                                              : <span className="text-muted-foreground">—</span>}
                                          </div>
                                          <div>
                                            {l.baixa
                                              ? <StatusBadge variant="neutral">Consumido</StatusBadge>
                                              : podeConsumir
                                                ? <Button size="sm" variant="outline" className="h-6 px-2 gap-1 text-[10px] font-bold text-status-success border-status-success/30 hover:bg-status-success/10"
                                                    onClick={() => onConsumir(l.quadroId, c.codigo)}>
                                                    <CheckCheck className="h-3 w-3" />Consumir
                                                  </Button>
                                                : falta > l.livre && l.aCaminho === 0
                                                  ? <StatusBadge variant="risk">Falta {falta - l.livre}</StatusBadge>
                                                  : <StatusBadge variant="cooling">Parcial</StatusBadge>}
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
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mt-2 text-[11px] font-medium text-muted-foreground bg-muted/10 py-2.5 px-4 rounded-xl border border-border">
          <Zap className="h-3.5 w-3.5 text-foreground/70" />
          <p>
            <b>Receber</b> move <i className="text-foreground">A caminho → Em estoque</i>. <b>Empenhar</b> reserva o saldo livre ao quadro. <b>Consumir</b> registra a baixa na obra. Saldo físico = livre + empenhado.
          </p>
        </div>
      </div>
    </div>
  );
}
