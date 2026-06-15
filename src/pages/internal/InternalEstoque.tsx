import { useState, useMemo, useCallback } from "react";
import {
  Truck, Package, Boxes, CheckCheck, ArrowRight,
  ChevronRight, Search, Download, RotateCcw, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  OBRA_META,
  QUADROS_NEXUS710,
  type Quadro, type Material,
} from "@/data/nexus710";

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
function clone<T>(x: T): T { return JSON.parse(JSON.stringify(x)); }

function matCalc(m: Material) {
  const aComprar = Math.max(0, m.necessaria - m.reservado - m.comprado - m.estoque);
  return { aComprar };
}

function recalcStatus(m: Material): Material["status"] {
  if (m.baixa) return "reservado";
  if (m.reservado >= m.necessaria) return "reservado";
  if (m.comprado > 0) return "a-caminho";
  if (m.estoque > 0) return "em-estoque";
  return "faltando";
}

function buildLedger(quadros: Quadro[]): LedgerEntry[] {
  const map: Record<string, LedgerEntry> = {};
  quadros.forEach(q => {
    if (!q.detalhado) return;
    q.materiais.forEach(m => {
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

const VARIANT_STYLES: Record<string, string> = {
  risk:    "text-status-risk",
  info:    "text-status-info",
  success: "text-status-success",
  cooling: "text-status-cooling",
  neutral: "text-muted-foreground",
};

function StatusPill({ variant, label }: { variant: string; label: string }) {
  return (
    <span className={cn("text-[11.5px] font-medium whitespace-nowrap", VARIANT_STYLES[variant] ?? VARIANT_STYLES.neutral)}>
      {label}
    </span>
  );
}

// ─── Lifecycle diagram (Premium) ─────────────────────────────────────────────

const LIFECYCLE_NODES = [
  {
    icon: Truck, label: "A caminho", sub: "comprado, aguardando",
    accent: "text-status-info",
    iconBg: "bg-[hsl(212,80%,42%)]/10 dark:bg-[hsl(212,74%,60%)]/12",
    iconColor: "text-[hsl(212,80%,42%)] dark:text-[hsl(212,74%,60%)]",
    ringColor: "ring-[hsl(212,80%,42%)]/15 dark:ring-[hsl(212,74%,60%)]/15",
    glowColor: "shadow-[0_0_20px_-4px_hsl(212,80%,42%,0.12)]",
  },
  {
    icon: Package, label: "Em estoque", sub: "saldo físico na obra",
    accent: "text-status-cooling",
    iconBg: "bg-[hsl(36,58%,38%)]/10 dark:bg-[hsl(38,70%,62%)]/12",
    iconColor: "text-[hsl(36,58%,38%)] dark:text-[hsl(38,70%,62%)]",
    ringColor: "ring-[hsl(36,58%,38%)]/15 dark:ring-[hsl(38,70%,62%)]/15",
    glowColor: "shadow-[0_0_20px_-4px_hsl(36,58%,38%,0.12)]",
  },
  {
    icon: Boxes, label: "Empenhado", sub: "reservado a um quadro",
    accent: "text-status-success",
    iconBg: "bg-[hsl(158,48%,28%)]/10 dark:bg-[hsl(152,46%,52%)]/12",
    iconColor: "text-[hsl(158,48%,28%)] dark:text-[hsl(152,46%,52%)]",
    ringColor: "ring-[hsl(158,48%,28%)]/15 dark:ring-[hsl(152,46%,52%)]/15",
    glowColor: "shadow-[0_0_20px_-4px_hsl(158,48%,28%,0.12)]",
  },
  {
    icon: CheckCheck, label: "Consumido", sub: "baixado na produção",
    accent: "text-muted-foreground",
    iconBg: "bg-muted/60 dark:bg-muted/40",
    iconColor: "text-muted-foreground",
    ringColor: "ring-border/30",
    glowColor: "",
  },
] as const;

const LIFECYCLE_VERBS = ["Receber", "Empenhar", "Consumir"] as const;

function Lifecycle({ tot }: { tot: { aCaminho: number; saldoFisico: number; empenhado: number; consumido: number } }) {
  const values = [tot.aCaminho, tot.saldoFisico, tot.empenhado, tot.consumido];
  const total = Math.max(1, values.reduce((a, b) => a + b, 0));

  return (
    <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-stretch gap-0 mb-6">
      {LIFECYCLE_NODES.map((n, i) => {
        const val = values[i];
        const pct = Math.round((val / total) * 100);
        return (
          <div key={n.label} className="contents">
            {/* Card */}
            <div className={cn(
              "group relative flex flex-col justify-between rounded-[10px] border border-border/80 bg-card p-4 min-h-[120px]",
              "transition-all duration-200 ease-out",
              "hover:border-border hover:shadow-lg hover:-translate-y-0.5",
              n.glowColor,
            )}>
              {/* Icon + label row */}
              <div className="flex items-center gap-2.5">
                <div className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-[8px] ring-1 transition-transform duration-200 group-hover:scale-105",
                  n.iconBg, n.ringColor,
                )}>
                  <n.icon className={cn("h-4 w-4", n.iconColor)} />
                </div>
                <span className="text-[12px] font-semibold text-foreground tracking-tight">{n.label}</span>
              </div>

              {/* Value */}
              <div className="mt-3">
                <p className={cn("font-mono text-[28px] font-bold tabular-nums leading-none tracking-tight", n.accent)}>
                  {val.toLocaleString("pt-BR")}
                </p>
                <p className="text-[11px] text-muted-foreground/70 mt-1.5">{n.sub}</p>
              </div>

              {/* Mini progress bar */}
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-[3px] bg-border/30 rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500 ease-out", i === 3 ? "bg-muted-foreground/40" : "")}
                    style={{
                      width: `${pct}%`,
                      background: i === 0 ? "hsl(212 80% 42%)" : i === 1 ? "hsl(36 58% 38%)" : i === 2 ? "hsl(158 48% 28%)" : undefined,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground/50 tabular-nums">{pct}%</span>
              </div>
            </div>

            {/* Connector arrow */}
            {i < LIFECYCLE_VERBS.length && (
              <div className="flex flex-col items-center justify-center px-2 gap-1 self-center">
                <span className="text-[9px] font-semibold uppercase tracking-[0.06em] text-muted-foreground/45 whitespace-nowrap">
                  {LIFECYCLE_VERBS[i]}
                </span>
                <div className="flex items-center text-muted-foreground/25">
                  <div className="w-4 h-px bg-current" />
                  <ArrowRight className="h-3.5 w-3.5 -ml-0.5" />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Receive dialog ──────────────────────────────────────────────────────────
function ReceiveDialog({
  data, onClose, onConfirm
}: {
  data: { codigo: string; descricao: string; aCaminho: number; linhas: Array<{ quadroId: string; quadroCod: string; aCaminho: number; prazo: string | null }> };
  onClose: () => void;
  onConfirm: (codigo: string, qty: number) => void;
}) {
  const [qty, setQty] = useState(data.aCaminho);
  const [nf, setNf] = useState("");
  const n = Math.max(0, Math.min(qty, data.aCaminho));
  const resta = data.aCaminho - n;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Receber material</DialogTitle>
          <DialogDescription className="text-[12px]">
            <span className="font-mono">{data.codigo}</span> · {data.descricao} — {data.aCaminho} un a caminho.
            Receba tudo ou parte; o restante continua pendente.
          </DialogDescription>
        </DialogHeader>

        <div className="text-[11.5px] font-medium text-muted-foreground border-b border-border/50 pb-2 grid gap-3"
          style={{ gridTemplateColumns: "1fr 80px 100px" }}>
          <span>Pedido por quadro</span><span className="text-right">A caminho</span><span>Previsão</span>
        </div>
        {data.linhas.map((l, i) => (
          <div key={i} className="grid items-center gap-3 py-1.5" style={{ gridTemplateColumns: "1fr 80px 100px" }}>
            <div>
              <span className="font-mono text-[10.5px] text-muted-foreground mr-1.5">{l.quadroId}</span>
              <span className="text-[12px]">{l.quadroCod}</span>
            </div>
            <span className="font-mono text-[12.5px] text-right">{l.aCaminho}</span>
            <span className="font-mono text-[11px] text-muted-foreground">{l.prazo ?? "—"}</span>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/30">
          <div>
            <label className="text-[10.5px] uppercase tracking-wide font-medium text-muted-foreground block mb-1">Quantidade recebida</label>
            <input type="number" min={0} max={data.aCaminho} value={qty}
              onChange={e => setQty(parseInt(e.target.value) || 0)}
              className="w-full h-9 px-2.5 border border-input rounded text-[12.5px] font-mono bg-card text-foreground focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-[10.5px] uppercase tracking-wide font-medium text-muted-foreground block mb-1">Nota fiscal (opcional)</label>
            <input value={nf} onChange={e => setNf(e.target.value)} placeholder="NF-e número"
              className="w-full h-9 px-2.5 border border-input rounded text-[12.5px] font-mono bg-card text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary" />
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-md bg-muted/30 border border-border/40 px-3 py-2 text-[12px]">
          <span className="flex items-center gap-1.5"><Boxes className="h-3.5 w-3.5 text-muted-foreground" />Empenha ao quadro <b>{n}</b></span>
          <span className={cn("flex items-center gap-1.5", resta > 0 && "text-status-cooling")}>
            <Truck className="h-3.5 w-3.5" />Continua a caminho <b>{resta}</b>
          </span>
        </div>

        <DialogFooter className="pt-2">
          <span className="mr-auto text-[11.5px] text-muted-foreground">{resta > 0 ? "Recebimento parcial" : "Recebimento total"}</span>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button>
          <Button size="sm" disabled={n === 0} onClick={() => onConfirm(data.codigo, n)}
            className="bg-primary hover:bg-primary/90 gap-1.5">
            <Download className="h-3.5 w-3.5" />Confirmar recebimento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function InternalEstoque() {
  const [quadros, setQuadros] = useState<Quadro[]>(() => clone(QUADROS_NEXUS710));
  const [query, setQuery] = useState("");
  const [openRows, setOpenRows] = useState<Set<string>>(() => new Set());
  const [recv, setRecv] = useState<null | { codigo: string; descricao: string; aCaminho: number; linhas: Array<{ quadroId: string; quadroCod: string; aCaminho: number; prazo: string | null }> }>(null);
  const { toast } = useToast();

  const ledger = useMemo(() =>
    buildLedger(quadros).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.codigo.localeCompare(b.codigo)),
    [quadros]);

  const rows = useMemo(() => {
    if (!query) return ledger;
    const t = query.toLowerCase();
    return ledger.filter(c => (c.codigo + c.descricao + c.fabricante + c.tipo).toLowerCase().includes(t));
  }, [ledger, query]);

  const tot = useMemo(() => ledger.reduce((a, c) => ({
    aCaminho:    a.aCaminho + c.aCaminho,
    saldoFisico: a.saldoFisico + c.saldoFisico,
    livre:       a.livre + c.livre,
    empenhado:   a.empenhado + c.empenhado,
    consumido:   a.consumido + c.consumido,
  }), { aCaminho: 0, saldoFisico: 0, livre: 0, empenhado: 0, consumido: 0 }), [ledger]);

  const aReceber = ledger.filter(c => c.aCaminho > 0).length;

  const toggle = (cod: string) => setOpenRows(s => { const n = new Set(s); if (n.has(cod)) n.delete(cod); else n.add(cod); return n; });

  // ── Receber ────────────────────────────────────────────────────────────────
  const onReceber = useCallback((codigo: string) => {
    const linhas: typeof recv["linhas"] = [];
    let total = 0; let desc = "";
    quadros.forEach(q => { if (!q.detalhado) return; q.materiais.forEach(m => {
      if (m.codigo === codigo && m.comprado > 0) {
        linhas.push({ quadroId: q.id, quadroCod: q.codigo, aCaminho: m.comprado, prazo: m.prazo });
        total += m.comprado; desc = m.descricao;
      }
    }); });
    if (total <= 0) return;
    setRecv({ codigo, descricao: desc, aCaminho: total, linhas });
  }, [quadros]);

  const doReceber = useCallback((codigo: string, qty: number) => {
    const toRecv = qty;
    setQuadros(prev => {
      let remaining = toRecv;
      return prev.map(q => !q.detalhado ? q : ({
        ...q, materiais: q.materiais.map(m => {
          if (m.codigo !== codigo || remaining <= 0 || m.comprado <= 0) return m;
          const mm = { ...m };
          const r = Math.min(mm.comprado, remaining);
          mm.comprado -= r; remaining -= r;
          const need = Math.max(0, mm.necessaria - mm.reservado);
          const toRes = Math.min(need, r);
          mm.reservado += toRes;
          mm.estoque += (r - toRes);
          mm.status = recalcStatus(mm);
          return mm;
        }),
      }));
    });
    setRecv(null);
    toast({ description: `${qty} un recebidas · ${codigo}` });
  }, [toast]);

  // ── Empenhar ───────────────────────────────────────────────────────────────
  const onEmpenhar = useCallback((codigo: string) => {
    let pool = 0; let need = 0;
    quadros.forEach(q => { if (!q.detalhado) return; q.materiais.forEach(m => {
      if (m.codigo !== codigo) return;
      pool += m.estoque;
      need += Math.max(0, m.necessaria - m.reservado);
    }); });
    const empenhar = Math.min(pool, need);
    if (empenhar <= 0) return;
    setQuadros(prev => {
      let p = pool;
      return prev.map(q => !q.detalhado ? q : ({
        ...q, materiais: q.materiais.map(m => {
          if (m.codigo !== codigo) return { ...m };
          const mm = { ...m, estoque: 0 };
          const nd = Math.max(0, mm.necessaria - mm.reservado);
          const take = Math.min(nd, p);
          if (take > 0) { mm.reservado += take; p -= take; }
          mm.status = recalcStatus(mm);
          return mm;
        }),
      }));
    });
    toast({ description: `${empenhar} un empenhadas · ${codigo}` });
  }, [quadros, toast]);

  // ── Consumir ───────────────────────────────────────────────────────────────
  const onConsumir = useCallback((quadroId: string, codigo: string) => {
    setQuadros(prev => prev.map(q => q.id !== quadroId ? q : ({
      ...q, materiais: q.materiais.map(m => m.codigo !== codigo ? m : { ...m, baixa: true, status: "reservado" as const }),
    })));
    toast({ description: `Consumo registrado · ${codigo} · ${quadroId}` });
  }, [toast]);

  const GRID_COLS = "28px 1fr 120px 72px 78px 82px 82px 68px 78px 130px";

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-5 border-b border-border/60 bg-card">
        {/* Breadcrumb row */}
        <div className="flex items-center justify-between gap-6 flex-wrap">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground/60 uppercase">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-primary/10 text-primary">
                <Package className="h-2.5 w-2.5" />
              </span>
              {OBRA_META.codigo} · {OBRA_META.cliente}
            </p>
            <h1 className="page-title">
              Estoque &amp; Ciclo de Material
            </h1>
            <p className="page-subtitle max-w-lg">
              Um saldo por código, no escopo da obra. O material percorre <span className="text-foreground/80 font-medium">A caminho → Em estoque → Empenhado → Consumido</span>.
            </p>
          </div>

          {/* Summary stats */}
          <div className="flex items-stretch gap-3 flex-shrink-0">
            {[
              { label: "Em estoque", value: tot.saldoFisico, icon: Package, color: "text-status-cooling", bg: "bg-[hsl(36,58%,38%)]/8 dark:bg-[hsl(38,70%,62%)]/10" },
              { label: "Livre",      value: tot.livre,       icon: Boxes,   color: "text-status-success", bg: "bg-[hsl(158,48%,28%)]/8 dark:bg-[hsl(152,46%,52%)]/10" },
              { label: "A receber",  value: tot.aCaminho,    icon: Truck,   color: tot.aCaminho > 0 ? "text-status-info" : "text-muted-foreground", bg: "bg-[hsl(212,80%,42%)]/8 dark:bg-[hsl(212,74%,60%)]/10" },
            ].map((k, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-2.5 rounded-[8px] border border-border/50 bg-card min-w-[120px]">
                <div className={cn("flex items-center justify-center w-7 h-7 rounded-[6px]", k.bg)}>
                  <k.icon className={cn("h-3.5 w-3.5", k.color)} />
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 whitespace-nowrap">{k.label}</p>
                  <p className={cn("font-mono text-[18px] font-bold tabular-nums leading-tight", k.color)}>
                    {k.value.toLocaleString("pt-BR")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Search + alert */}
        <div className="flex items-center gap-3 mt-4">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40 pointer-events-none" />
            <input type="search" placeholder="Buscar código, componente, fabricante…"
              value={query} onChange={e => setQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-[12.5px] border border-border/60 rounded-[8px] bg-background text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all" />
          </div>
          {aReceber > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-status-info/8 border border-status-info/15">
              <Truck className="h-3.5 w-3.5 text-status-info" />
              <span className="text-[11.5px] text-status-info font-medium">
                {aReceber} {aReceber === 1 ? "código" : "códigos"} aguardando recebimento
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col p-5 md:p-7 space-y-6 min-h-0">
        {/* Lifecycle chart */}
        <Lifecycle tot={tot} />

        {/* Ledger table */}
        <div className="flex-1 flex flex-col border border-border rounded-[6px] bg-card overflow-hidden min-h-0">
          <div className="flex-1 overflow-y-auto overflow-x-auto min-h-0">
            <div className="min-w-[860px] flex flex-col min-h-full">
              {/* Head */}
              <div className="flex-shrink-0 grid items-center gap-2 px-4 h-9 border-b border-border/50 bg-muted/20 text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground sticky top-0 z-10"
            style={{ gridTemplateColumns: GRID_COLS }}>
            <div />
            <div>Código · componente</div>
            <div>Fabricante</div>
            <div className="text-right">Nec.</div>
            <div className="text-right">A caminho</div>
            <div className="text-right">Em estoque</div>
            <div className="text-right">Empenhado</div>
            <div className="text-right">Livre</div>
            <div className="text-right">Consumido</div>
            <div />
          </div>

          {rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-14 text-muted-foreground">
              <AlertCircle className="h-5 w-5 text-border" />
              <p className="text-[12.5px]">Nenhum resultado para a busca.</p>
            </div>
          )}

          {rows.map(c => {
            const st = ledgerStatus(c);
            const isOpen = openRows.has(c.codigo);
            const podeEmpenhar = Math.min(c.livre, Math.max(0, c.necessaria - c.empenhado));
            const cob = c.necessaria ? Math.min(1, c.empenhado / c.necessaria) : 1;
            return (
              <div key={c.codigo} className="border-t border-border/20 first:border-t-0">
                {/* Main row */}
                <div className={cn("grid items-center gap-2 px-4 py-3 min-w-[860px] transition-colors", isOpen ? "bg-muted/20" : "hover:bg-accent/10")}
                  style={{ gridTemplateColumns: GRID_COLS }}>
                  <button onClick={() => toggle(c.codigo)}
                    className="h-5 w-5 rounded flex items-center justify-center text-muted-foreground/50 hover:text-muted-foreground hover:bg-accent/30 transition-colors">
                    <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
                  </button>

                  <div className="cursor-pointer min-w-0" onClick={() => toggle(c.codigo)}>
                    <p className="font-mono text-[10.5px] text-muted-foreground">{c.codigo}</p>
                    <p className="text-[12.5px] font-medium text-foreground leading-tight mt-px">{c.descricao}</p>
                    {/* Coverage bar */}
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className="flex-1 h-[3px] bg-border/40 rounded-full max-w-[120px] overflow-hidden">
                        <div className="h-full bg-status-success rounded-full transition-all"
                          style={{ width: `${Math.round(cob * 100)}%` }} />
                      </div>
                      <span className="text-[9.5px] text-muted-foreground/60 font-mono">{c.empenhado}/{c.necessaria} emp.</span>
                    </div>
                  </div>

                  <p className="text-[11.5px] text-muted-foreground truncate">{c.fabricante}</p>
                  <p className="font-mono text-[12.5px] tabular-nums text-right text-muted-foreground">{c.necessaria}</p>

                  <div className="text-right">
                    {c.aCaminho > 0
                      ? <span className="font-mono text-[12.5px] font-semibold text-status-info">{c.aCaminho}</span>
                      : <span className="text-[12px] text-muted-foreground/30">—</span>}
                  </div>
                  <div className="text-right">
                    {c.saldoFisico > 0
                      ? <span className="font-mono text-[12.5px] font-semibold text-foreground">{c.saldoFisico}</span>
                      : <span className="text-[12px] text-muted-foreground/30">—</span>}
                  </div>
                  <div className="text-right">
                    {c.empenhado > 0
                      ? <span className="font-mono text-[12.5px] tabular-nums text-foreground">{c.empenhado}</span>
                      : <span className="text-[12px] text-muted-foreground/30">—</span>}
                  </div>
                  <div className="text-right">
                    {c.livre > 0
                      ? <span className="font-mono text-[12.5px] font-semibold text-status-cooling">{c.livre}</span>
                      : <span className="text-[12px] text-muted-foreground/30">0</span>}
                  </div>
                  <div className="text-right">
                    {c.consumido > 0
                      ? <span className="font-mono text-[12.5px] tabular-nums text-muted-foreground">{c.consumido}</span>
                      : <span className="text-[12px] text-muted-foreground/30">—</span>}
                  </div>

                  <div className="flex justify-end">
                    {c.aCaminho > 0 ? (
                      <Button size="sm" className="h-7 gap-1 text-[11.5px] bg-primary hover:bg-primary/90"
                        onClick={() => onReceber(c.codigo)}>
                        <Download className="h-3 w-3" />Receber {c.aCaminho}
                      </Button>
                    ) : podeEmpenhar > 0 ? (
                      <Button size="sm" variant="outline" className="h-7 gap-1 text-[11.5px] text-primary border-primary/30 hover:bg-primary/5"
                        onClick={() => onEmpenhar(c.codigo)}>
                        <Boxes className="h-3 w-3" />Empenhar {podeEmpenhar}
                      </Button>
                    ) : (
                      <StatusPill variant={st.variant} label={st.label} />
                    )}
                  </div>
                </div>

                {/* Breakdown by quadro */}
                {isOpen && (
                  <div className="border-t border-border/15 bg-muted/5">
                    <div className="grid items-center gap-2 px-4 pl-12 h-8 border-b border-border/10 text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground"
                      style={{ gridTemplateColumns: "1fr 80px 80px 80px 80px 100px" }}>
                      <span>Quadro</span><span className="text-right">Necessária</span><span className="text-right">Empenhado</span>
                      <span className="text-right">Livre</span><span className="text-right">A receber</span><span>Situação</span>
                    </div>
                    {c.linhas.map((l, i) => {
                      const falta = Math.max(0, l.necessaria - l.empenhado);
                      const podeConsumir = !l.baixa && l.empenhado >= l.necessaria;
                      return (
                        <div key={l.quadroId + i}
                          className="grid items-center gap-2 px-4 pl-12 py-2 border-b border-border/5 last:border-b-0 hover:bg-accent/5"
                          style={{ gridTemplateColumns: "1fr 80px 80px 80px 80px 100px" }}>
                          <div>
                            <span className="font-mono text-[10.5px] text-muted-foreground mr-1.5">{l.quadroId}</span>
                            <span className="text-[11.5px]">{l.quadroCod}</span>
                          </div>
                          <p className="font-mono text-[12px] text-right text-muted-foreground">{l.necessaria}</p>
                          <p className={cn("font-mono text-[12px] text-right", l.empenhado === 0 ? "text-muted-foreground/30" : "text-foreground")}>{l.empenhado || "—"}</p>
                          <p className={cn("font-mono text-[12px] text-right", l.livre === 0 ? "text-muted-foreground/30" : "text-status-cooling")}>{l.livre || "—"}</p>
                          <div className="text-right">
                            {l.aCaminho > 0
                              ? <span className="font-mono text-[12px] text-status-info">{l.aCaminho}{l.prazo ? ` · ${l.prazo}` : ""}</span>
                              : <span className="text-muted-foreground/30">—</span>}
                          </div>
                          <div>
                            {l.baixa
                              ? <StatusPill variant="neutral" label="Consumido" />
                              : podeConsumir
                                ? <Button size="sm" variant="outline" className="h-6 gap-1 text-[11px] text-status-success border-status-success/30"
                                    onClick={() => onConsumir(l.quadroId, c.codigo)}>
                                    <CheckCheck className="h-3 w-3" />Consumir
                                  </Button>
                                : falta > l.livre && l.aCaminho === 0
                                  ? <StatusPill variant="risk" label={`Faltando ${falta - l.livre}`} />
                                  : <StatusPill variant="cooling" label="Parcial" />}
                          </div>
                        </div>
                      );
                    })}
                    {/* Children history (removed, component missing) */}
                  </div>
                )}
              </div>
            );
          })}
            </div>
          </div>
        </div>

        <p className="flex items-center gap-1.5 mt-3 text-[11px] text-muted-foreground/60">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          <b>Receber</b> move <i>A caminho → Em estoque</i>; <b>Empenhar</b> reserva o saldo livre ao quadro. <b>Consumir</b> registra a baixa de produção. Saldo físico = estoque livre + empenhado.
        </p>
      </div>

      {/* Receive dialog */}
      {recv && (
        <ReceiveDialog data={recv} onClose={() => setRecv(null)} onConfirm={doReceber} />
      )}
    </div>
  );
}
