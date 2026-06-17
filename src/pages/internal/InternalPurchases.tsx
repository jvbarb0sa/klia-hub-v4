import { useState, useMemo } from "react";
import { usePurchases, useReceivePurchase } from "@/hooks/useInventory";
import { Package, Clock, CheckCircle2, ChevronRight, Truck, AlertCircle, CheckSquare, Square, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function InternalPurchases() {
  const { data: ordersData, isLoading } = usePurchases();
  const orders = ordersData || [];
  
  const { mutateAsync: receivePurchase } = useReceivePurchase();
  const { toast } = useToast();
  
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "pendente" | "entregue">("todos");

  const toggle = (id: string) => {
    setExpanded(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const handleReceive = async (orderId: string, items: any[]) => {
    try {
      await receivePurchase({ orderId, items });
      toast({ description: `Mercadoria recebida e estoque atualizado.` });
    } catch (e: any) {
      toast({ title: "Erro ao dar entrada", description: e.message, variant: "destructive" });
    }
  };

  const visibleOrders = useMemo(() => {
    let list = orders;
    if (filter !== "todos") {
      list = list.filter(o => o.status === filter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(o => 
        o.fornecedor.toLowerCase().includes(q) || 
        o.id.toLowerCase().includes(q) ||
        o.purchase_items?.some((i: any) => i.codigo.toLowerCase().includes(q) || i.descricao.toLowerCase().includes(q))
      );
    }
    return list;
  }, [orders, filter, search]);

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Logística e Suprimentos
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Pedidos de Compra (SC)
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Acompanhe as solicitações e dê entrada (recebimento) nas mercadorias.
            </p>
          </div>
          
          <div className="flex items-stretch gap-0 flex-shrink-0">
            {[
              { label: "Total Emitidos", value: orders.length },
              { label: "Pendentes", value: orders.filter(o => o.status === 'pendente').length, risk: true },
              { label: "Entregues", value: orders.filter(o => o.status === 'entregue').length },
            ].map((k, i) => (
              <div key={i} className="px-5 border-l border-border/60 first:pl-0 first:border-l-0">
                <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                <p className={cn("font-mono text-[20px] font-medium tabular-nums mt-0.5", k.risk && k.value > 0 ? "text-status-warning" : "text-foreground")}>
                  {k.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3 mt-5 flex-wrap">
          <div className="relative w-72 flex-shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 h-3.5 w-3.5 pointer-events-none" />
            <input
              type="search" placeholder="Buscar SC, fornecedor ou item..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-[12.5px] border border-input rounded-md bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="flex items-center h-9 p-1 bg-muted/30 border border-border/50 rounded-md">
            {[{key:"todos", label:"Todos"}, {key:"pendente", label:"Pendentes"}, {key:"entregue", label:"Entregues"}].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key as any)}
                className={cn("h-7 px-3 rounded text-xs font-medium transition-all duration-200 cursor-pointer focus-visible:outline-none",
                  filter === f.key ? "bg-background text-foreground shadow-sm ring-1 ring-border/50" : "text-muted-foreground hover:text-foreground hover:bg-muted/50")}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-5 space-y-6 min-h-0">
        <div className="overflow-x-auto min-h-0">
          <div className="border border-border rounded-[6px] bg-card overflow-hidden min-w-[800px]">
            
            {isLoading && (
              <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                <span className="loading-spinner">Carregando SCs...</span>
              </div>
            )}

            {!isLoading && visibleOrders.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                <AlertCircle className="h-6 w-6 text-border" />
                <p className="text-[12.5px]">Nenhum pedido de compra encontrado.</p>
              </div>
            )}

            {!isLoading && visibleOrders.map(order => {
              const isPendente = order.status === "pendente";
              const isExpanded = expanded.has(order.id) || !!search;
              
              return (
                <div key={order.id} className="border-b border-border/30 last:border-b-0">
                  <div 
                    className={cn("w-full grid items-center gap-3 px-5 py-3.5 text-left transition-colors cursor-pointer",
                      isExpanded ? "bg-muted/30" : "hover:bg-accent/30"
                    )}
                    style={{ gridTemplateColumns: "18px 200px 1fr 100px 100px 120px" }}
                    onClick={() => toggle(order.id)}
                  >
                    <ChevronRight className={cn("h-4 w-4 text-muted-foreground/50 transition-transform", isExpanded && "rotate-90")} />
                    
                    <div>
                      <p className="font-mono text-[11px] text-muted-foreground">SC {order.id.split('-')[0].toUpperCase()}</p>
                      <p className="text-[13px] font-medium text-foreground mt-0.5">{order.fornecedor}</p>
                    </div>

                    <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                      <Package className="h-3.5 w-3.5" />
                      {order.total_unidades} unidades ({order.purchase_items?.length} itens)
                    </div>

                    <div>
                      <p className="text-[10px] uppercase font-medium text-muted-foreground">Emissão</p>
                      <p className="text-[12px] text-foreground">{format(parseISO(order.created_at), "dd/MM/yyyy")}</p>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase font-medium text-muted-foreground">Previsão</p>
                      <p className="text-[12px] text-foreground font-mono">{order.prazo || "—"}</p>
                    </div>

                    <div className="flex justify-end">
                      {isPendente ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-warning/10 text-status-warning border border-status-warning/20">
                          <Clock className="h-3 w-3" /> Pendente
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-success/10 text-status-success border border-status-success/20">
                          <CheckCircle2 className="h-3 w-3" /> Entregue
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded && order.purchase_items && (
                    <div className="bg-muted/10 border-t border-border/20 px-5 pl-[46px] py-3">
                      <div className="grid text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground pb-2 border-b border-border/10"
                        style={{ gridTemplateColumns: "1fr 120px 70px 140px" }}>
                        <span>Item / Fabricante</span><span>Código</span><span className="text-right">Qtd.</span><span>Destino</span>
                      </div>
                      
                      {order.purchase_items.map((item: any) => (
                        <div key={item.id} className="grid items-center gap-3 py-2 border-b border-border/10 last:border-b-0 hover:bg-accent/20"
                          style={{ gridTemplateColumns: "1fr 120px 70px 140px" }}>
                          <div>
                            <p className="text-[12.5px] font-medium text-foreground">{item.descricao}</p>
                            <p className="text-[11px] text-muted-foreground">{item.fabricante}</p>
                          </div>
                          <p className="font-mono text-[11px] text-muted-foreground">{item.material_code}</p>
                          <p className="font-mono text-[12.5px] font-semibold text-foreground text-right">{item.quantidade}</p>
                          <p className="font-mono text-[11px] text-muted-foreground truncate">{item.quadros_relacionados}</p>
                        </div>
                      ))}

                      {isPendente && (
                        <div className="mt-4 pt-4 border-t border-border/20 flex justify-end">
                          <Button size="sm" onClick={() => handleReceive(order.id, order.purchase_items)} className="bg-status-success hover:bg-status-success/90 text-white gap-2">
                            <Truck className="h-4 w-4" />
                            Confirmar Recebimento (Dar entrada)
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

