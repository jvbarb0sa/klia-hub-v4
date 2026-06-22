import { useState, useMemo } from "react";
import { usePurchases, useReceivePurchase } from "@/hooks/useInventory";
import { Package, Clock, CheckCircle2, ChevronRight, Truck, AlertCircle, Search, FileText, Calendar, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

function StatusBadge({ status }: { status: string }) {
  if (status === "entregue") {
    return (
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span className="text-[11px] font-medium uppercase tracking-wider">Entregue</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
      <Clock className="w-3.5 h-3.5" />
      <span className="text-[11px] font-medium uppercase tracking-wider">Pendente</span>
    </div>
  );
}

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
        o.purchase_items?.some((i: any) => (i.material_code || "").toLowerCase().includes(q) || (i.descricao || "").toLowerCase().includes(q))
      );
    }
    return list;
  }, [orders, filter, search]);

  const kpis = useMemo(() => {
    const pendentes = orders.filter(o => o.status === 'pendente');
    return {
      total: orders.length,
      pendentes: pendentes.length,
      entregues: orders.filter(o => o.status === 'entregue').length,
      unidadesPende: pendentes.reduce((acc, o) => acc + (o.total_unidades || 0), 0)
    };
  }, [orders]);

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      {/* ── Header Premium ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 pt-6 pb-5 border-b border-border bg-card/40 backdrop-blur-sm relative z-10">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Package className="w-4 h-4 text-muted-foreground/70" />
              <p className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Logística e Suprimentos
              </p>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Pedidos de Compra (SC)
            </h1>
            <p className="text-[13px] text-muted-foreground mt-1 max-w-[500px] leading-relaxed">
              Gerencie solicitações enviadas aos fornecedores. Audite os itens a caminho e dê entrada nas mercadorias assim que entregues.
            </p>
          </div>
          
          <div className="flex items-stretch gap-6 flex-shrink-0 bg-background/50 p-3 rounded-lg border border-border/50">
            <div className="flex flex-col justify-center">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Total Emitidos</p>
              <p className="font-mono text-xl font-medium tabular-nums mt-0.5 text-foreground">{kpis.total}</p>
            </div>
            <div className="w-px bg-border/60" />
            <div className="flex flex-col justify-center">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Pendentes (SC)</p>
              <p className={cn("font-mono text-xl font-medium tabular-nums mt-0.5", kpis.pendentes > 0 ? "text-amber-600 dark:text-amber-500" : "text-foreground")}>
                {kpis.pendentes}
              </p>
            </div>
            <div className="w-px bg-border/60" />
            <div className="flex flex-col justify-center">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Entregues</p>
              <p className="font-mono text-xl font-medium tabular-nums mt-0.5 text-emerald-600 dark:text-emerald-500">{kpis.entregues}</p>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 mt-6">
          <div className="relative w-80 flex-shrink-0 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40 h-4 w-4 transition-colors group-focus-within:text-primary" />
            <input
              type="search" placeholder="Buscar SC, fornecedor ou material..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-4 text-[13px] border border-input rounded-md bg-background/50 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
            />
          </div>

          <div className="flex items-center p-1 bg-muted/40 border border-border/60 rounded-md backdrop-blur-sm">
            {[
              { key: "todos", label: "Todos", count: kpis.total }, 
              { key: "pendente", label: "Pendentes", count: kpis.pendentes }, 
              { key: "entregue", label: "Entregues", count: kpis.entregues }
            ].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key as any)}
                className={cn("h-7 px-3.5 rounded-sm text-[12px] font-medium transition-all flex items-center gap-2",
                  filter === f.key 
                    ? "bg-background text-foreground shadow-sm ring-1 ring-border/50" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60")}>
                {f.label}
                <span className={cn("font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-muted", filter === f.key ? "text-foreground" : "text-muted-foreground/70")}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content Area ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-6 min-h-0 bg-muted/10 relative">
        <div className="max-w-[1200px] mx-auto space-y-3">
          
          {/* Header da Tabela */}
          <div className="grid items-center gap-3 px-4 h-10 border border-border/80 rounded-lg bg-card text-[10px] font-bold uppercase tracking-wider text-muted-foreground shadow-sm"
            style={{ gridTemplateColumns: "32px 140px 1fr 140px 100px 100px 110px" }}>
            <div />
            <div>Documento</div>
            <div>Fornecedor</div>
            <div className="text-right">Volume</div>
            <div className="text-center">Emissão</div>
            <div className="text-center">Previsão</div>
            <div className="text-right pr-2">Status</div>
          </div>

          {isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              <span className="text-[13px] animate-pulse">Sincronizando banco de dados...</span>
            </div>
          )}

          {!isLoading && visibleOrders.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                <FileText className="h-5 w-5 text-muted-foreground/50" />
              </div>
              <p className="text-[14px] font-medium text-foreground">Nenhuma solicitação encontrada</p>
              <p className="text-[13px] text-muted-foreground mt-1">Ajuste os filtros ou verifique a pesquisa.</p>
            </div>
          )}

          <AnimatePresence initial={false}>
            {!isLoading && visibleOrders.map(order => {
              const isPendente = order.status === "pendente";
              const isExpanded = expanded.has(order.id) || !!search;
              const shortId = `SC-${order.id.split('-')[0].toUpperCase()}`;
              
              return (
                <motion.div 
                  key={order.id}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className={cn(
                    "bg-card border rounded-lg overflow-hidden transition-shadow duration-200",
                    isExpanded ? "border-primary/20 shadow-md ring-1 ring-primary/5" : "border-border hover:border-border/80 hover:shadow-sm"
                  )}
                >
                  <div 
                    className="w-full grid gap-3 items-center px-4 py-3.5 text-left cursor-pointer bg-card hover:bg-muted/20 transition-colors"
                    style={{ gridTemplateColumns: "32px 140px 1fr 140px 100px 100px 110px" }}
                    onClick={() => toggle(order.id)}
                  >
                    <div className="flex justify-center">
                      <ChevronRight className={cn("h-4 w-4 text-muted-foreground/40 transition-transform duration-200", isExpanded && "rotate-90 text-primary/70")} />
                    </div>
                    
                    <div className="flex flex-col">
                      <p className="font-mono text-[13px] font-semibold text-foreground tracking-tight">{shortId}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Solicitação</p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded bg-muted/50 border border-border/50 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                      <p className="text-[13px] font-medium text-foreground truncate max-w-[250px]" title={order.fornecedor}>
                        {order.fornecedor}
                      </p>
                    </div>

                    <div className="flex flex-col items-end pr-4">
                      <p className="font-mono text-[13px] text-foreground">{order.total_unidades} un.</p>
                      <p className="text-[11px] text-muted-foreground">{order.purchase_items?.length || 0} códigos</p>
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="font-mono text-[12px] text-foreground">{format(parseISO(order.created_at), "dd/MM/yy")}</p>
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="font-mono text-[12px] text-foreground">{order.prazo || "—"}</p>
                    </div>

                    <div className="flex justify-end pr-1">
                      <StatusBadge status={order.status} />
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && order.purchase_items && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden border-t border-border/40 bg-muted/5"
                      >
                        <div className="p-5 md:p-6 lg:p-8">
                          {/* Sub-header do Documento */}
                          <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/40">
                            <div>
                              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                <FileText className="w-4 h-4 text-primary" /> Detalhamento da Solicitação
                              </h3>
                              <p className="text-[12px] text-muted-foreground mt-1">Os itens listados abaixo foram consolidados para este fornecedor.</p>
                            </div>
                            {isPendente && (
                              <Button 
                                size="sm" 
                                onClick={() => handleReceive(order.id, order.purchase_items)} 
                                className="bg-foreground text-background hover:bg-foreground/90 gap-2 shadow-sm"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                Confirmar Entrega
                              </Button>
                            )}
                          </div>

                          {/* Grid de Itens */}
                          <div className="rounded-md border border-border/50 bg-card overflow-hidden">
                            <div className="grid items-center px-4 py-2.5 bg-muted/40 border-b border-border/50 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                              style={{ gridTemplateColumns: "1fr 140px 80px 160px" }}>
                              <div>Item / Descrição</div>
                              <div>Código</div>
                              <div className="text-right">Qtd.</div>
                              <div className="pl-6">Quadros Destino</div>
                            </div>
                            
                            <div className="divide-y divide-border/30">
                              {order.purchase_items.map((item: any) => (
                                <div key={item.id} className="grid items-center px-4 py-3 hover:bg-accent/10 transition-colors"
                                  style={{ gridTemplateColumns: "1fr 140px 80px 160px" }}>
                                  <div className="pr-4">
                                    <p className="text-[13px] font-medium text-foreground leading-snug">{item.descricao}</p>
                                    <p className="text-[11.5px] text-muted-foreground mt-0.5">{item.fabricante}</p>
                                  </div>
                                  <div className="flex items-center">
                                    <span className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-muted text-muted-foreground border border-border/50">
                                      {item.material_code}
                                    </span>
                                  </div>
                                  <p className="font-mono text-[14px] font-medium text-foreground text-right">{item.quantidade}</p>
                                  <p className="text-[11.5px] text-muted-foreground truncate pl-6 font-mono" title={item.quadros_relacionados}>
                                    {item.quadros_relacionados}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                          
                          {/* Footer da tabela */}
                          <div className="flex justify-end mt-4 text-[12.5px] text-muted-foreground">
                            <span>Total de <b className="font-mono text-foreground">{order.total_unidades}</b> unidades nesta SC.</span>
                          </div>

                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

