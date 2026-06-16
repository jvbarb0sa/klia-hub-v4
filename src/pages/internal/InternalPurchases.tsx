import { useState, useMemo } from "react";
import { ShoppingCart, CheckSquare, Square, Layers, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// ─── Mock data (shared model — in prod this comes from a store/context) ─────
interface PurchaseItem {
  id: string;
  codigo: string;
  descricao: string;
  fabricante: string;
  tipo: string;
  aComprar: number;
  quadros: number;
  estoqueAtual: number;
}

const MOCK_ITEMS: PurchaseItem[] = [
  { id: "p1", codigo: "DJ-3P-100-20", descricao: "Disjuntor 3P 100A 20kA", fabricante: "ABB", tipo: "Disjuntor", aComprar: 24, quadros: 4, estoqueAtual: 2 },
  { id: "p2", codigo: "CONT-3P-25",   descricao: "Contator tripolar 25A",  fabricante: "Schneider", tipo: "Contator", aComprar: 5, quadros: 1, estoqueAtual: 3 },
  { id: "p3", codigo: "RELE-SOB-25",  descricao: "Relé de sobrecarga 18–25A", fabricante: "Schneider", tipo: "Relé", aComprar: 8, quadros: 1, estoqueAtual: 0 },
  { id: "p4", codigo: "INV-7.5CV",    descricao: "Inversor de frequência 7,5CV", fabricante: "WEG", tipo: "Inversor", aComprar: 2, quadros: 1, estoqueAtual: 0 },
  { id: "p5", codigo: "BAR-FNT-1000", descricao: "Barramento F+N+T 1000A", fabricante: "Steck", tipo: "Barramento", aComprar: 1, quadros: 1, estoqueAtual: 0 },
  { id: "p6", codigo: "DPS-275-15",   descricao: "DPS Classe II 275V 15kA", fabricante: "Clamper", tipo: "DPS", aComprar: 1, quadros: 1, estoqueAtual: 1 },
];

const TIPOS = [...new Set(MOCK_ITEMS.map((i) => i.tipo))];

const FORNECEDORES = ["Dimensional Elétrica", "Elgin Distribuidora", "WEG Vendas Diretas", "ABB Distribuição"];

export default function InternalPurchases() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [fornecedor, setFornecedor] = useState(FORNECEDORES[0]);
  const { toast } = useToast();

  const toggleItem = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => prev.size === MOCK_ITEMS.length ? new Set() : new Set(MOCK_ITEMS.map((i) => i.id)));
  };

  const selectedItems = MOCK_ITEMS.filter((i) => selected.has(i.id));
  const totalUnidades = selectedItems.reduce((s, i) => s + i.aComprar, 0);
  const totalQuadros = new Set(selectedItems.flatMap(() => [])).size;

  const grouped = useMemo(() => {
    return TIPOS.map((tipo) => ({
      tipo,
      items: MOCK_ITEMS.filter((i) => i.tipo === tipo),
    })).filter((g) => g.items.length > 0);
  }, []);

  const handleConfirmar = () => {
    toast({ description: `Pedido criado · ${selectedItems.length} itens · ${totalUnidades} un · ${fornecedor}` });
    setSelected(new Set());
  };

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Compras consolidadas
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Solicitação de Compra
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Revise e emita pedidos de compra para os materiais faltando na obra.
            </p>
          </div>
          <div className="flex items-stretch gap-0 flex-shrink-0">
            {[
              { label: "Códigos a comprar", value: `${MOCK_ITEMS.length}` },
              { label: "Unidades totais", value: `${MOCK_ITEMS.reduce((s, i) => s + i.aComprar, 0)}` },
            ].map((k, i) => (
              <div key={i} className="px-5 border-l border-border/60 first:pl-0 first:border-l-0">
                <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                <p className="font-mono text-[20px] font-medium tabular-nums mt-0.5 text-foreground">{k.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-5 space-y-6 min-h-0">
        <div className="overflow-x-auto min-h-0">
          <div className="border border-border rounded-[6px] bg-card overflow-hidden min-w-[900px]">
            {/* Table head */}
            <div className="grid items-center gap-3 px-4 h-9 bg-muted/60 border-b border-border"
              style={{ gridTemplateColumns: "30px 1fr 110px 70px 64px 64px 64px 64px" }}>
              <button onClick={toggleAll} className="text-muted-foreground hover:text-foreground transition-colors">
                {selected.size === MOCK_ITEMS.length
                  ? <CheckSquare className="h-4 w-4 text-primary" />
                  : <Square className="h-4 w-4" />}
              </button>
              {["Código / Descrição", "Fabricante", "Tipo", "A comprar", "Estoque", "Quadros", ""].map((h, i) => (
                <span key={i} className={cn("text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground", i >= 3 && "text-right")}>
                  {h}
                </span>
              ))}
            </div>

            {grouped.map(({ tipo, items }) => (
              <div key={tipo}>
                {/* Group row */}
                <div className="flex items-center gap-2 px-4 py-2 bg-muted/30 border-b border-border/40">
                  <Package className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.03em] text-muted-foreground">{tipo}</span>
                  <span className="font-mono text-[10px] text-muted-foreground/60">{items.length}</span>
                </div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={cn(
                      "grid items-center gap-3 px-4 py-3 border-b border-border/20 last:border-b-0 cursor-pointer transition-colors",
                      selected.has(item.id) ? "bg-muted" : "hover:bg-accent/30"
                    )}
                    style={{ gridTemplateColumns: "30px 1fr 110px 70px 64px 64px 64px 64px" }}
                  >
                    <div className="flex items-center justify-center">
                      {selected.has(item.id)
                        ? <CheckSquare className="h-4 w-4 text-primary" />
                        : <Square className="h-4 w-4 text-muted-foreground/40" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[10.5px] text-muted-foreground">{item.codigo}</p>
                      <p className="text-[12.5px] font-medium text-foreground mt-0.5">{item.descricao}</p>
                    </div>
                    <p className="text-[12px] text-muted-foreground">{item.fabricante}</p>
                    <p className="text-[12px] text-muted-foreground">{item.tipo}</p>
                    <p className="font-mono text-[13px] font-semibold text-status-risk text-right">{item.aComprar}</p>
                    <p className="font-mono text-[12.5px] text-muted-foreground text-right">{item.estoqueAtual}</p>
                    <div className="flex justify-end">
                      <span className="inline-grid place-items-center min-w-[24px] h-5 px-1.5 font-mono text-[11px] rounded-full bg-muted text-muted-foreground">
                        {item.quadros}
                      </span>
                    </div>
                    <div />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar (sticky) */}
      {selected.size > 0 && (
        <div className="flex-shrink-0 flex items-center justify-between gap-4 p-3 bg-card border border-border rounded-[6px] shadow-sm">
          <p className="text-[12.5px] text-muted-foreground">
            <span className="font-semibold text-foreground">{selected.size} itens</span>
            {" · "}
            <span className="font-semibold text-foreground">{totalUnidades} un.</span>
            {" selecionados"}
          </p>
          <div className="flex items-center gap-3">
            <select
              value={fornecedor}
              onChange={(e) => setFornecedor(e.target.value)}
              className="h-10 sm:h-8 px-2.5 border border-input rounded text-[12px] text-foreground bg-card"
            >
              {FORNECEDORES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <Button size="sm" onClick={handleConfirmar} className="h-10 sm:h-8 gap-1.5 text-[12px] bg-primary hover:bg-primary/90">
              <ShoppingCart className="h-3.5 w-3.5" />
              Gerar SC consolidada
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
