import { useState, useMemo } from "react";
import { usePurchases, useReceivePurchase } from "@/hooks/useInventory";
import { Package, Clock, CheckCircle2, ChevronRight, Truck, AlertCircle, Search, FileText, Calendar, Building2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function StatusBadge({ status }: { status: string }) {
  if (status === "entregue") {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-status-success/20 bg-status-success/10 text-status-success">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span className="text-[11px] font-bold uppercase tracking-wider">Entregue</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-status-info/20 bg-status-info/10 text-status-info">
      <Clock className="w-3.5 h-3.5" />
      <span className="text-[11px] font-bold uppercase tracking-wider">Pendente</span>
    </div>
  );
}

function formatDateSafe(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "dd/MM/yy");
  } catch {
    return "—";
  }
}

export default function InternalPurchases() {
  const { data: ordersData, isLoading } = usePurchases();
  const orders = ordersData || [];
  
  const { mutateAsync: receivePurchase } = useReceivePurchase();
  const { toast } = useToast();
  
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "pendente" | "entregue">("todos");
  const [confirmingOrder, setConfirmingOrder] = useState<{
    id: string;
    fornecedor: string;
    totalUnidades: number;
    items: any[];
  } | null>(null);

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
        (o.fornecedor || "").toLowerCase().includes(q) || 
        (o.id || "").toLowerCase().includes(q) ||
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
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-5">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-foreground/5 flex items-center justify-center border border-border">
                <ShoppingCart className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">Pedidos de Compra (SC)</h1>
                <p className="text-[13px] text-muted-foreground mt-0.5">Gestão de suprimentos e recebimentos</p>
              </div>
            </div>
            <p className="text-[12px] text-muted-foreground mt-4 flex items-center gap-2 flex-wrap">
              <span className="font-mono-data text-foreground font-medium">{kpis.total}</span>
              <span>emitidos</span>
              <span className="text-border" aria-hidden>·</span>
              <span className={cn("font-mono-data font-medium", kpis.pendentes > 0 ? "text-amber-600 dark:text-amber-500" : "text-foreground")}>{kpis.pendentes}</span>
              <span>pendentes</span>
              <span className="text-border" aria-hidden>·</span>
              <span className="font-mono-data text-emerald-600 dark:text-emerald-500 font-medium">{kpis.entregues}</span>
              <span>entregues</span>
            </p>
          </div>
        </div>

        {/* Toolbar Densa */}
        <div className="flex items-stretch h-9 rounded-[6px] border border-border bg-card overflow-hidden shrink-0">
          {/* Search */}
          <div className="relative flex items-center flex-1 min-w-[220px] max-w-[420px] pl-2.5 bg-card">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0 pointer-events-none" />
            <input
              type="search" 
              placeholder="Buscar SC, fornecedor ou material..."
              value={search} 
              onChange={e => setSearch(e.target.value)}
              className="h-full w-full border-0 bg-transparent text-xs px-2 placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus:ring-offset-0 shadow-none"
            />
          </div>

          <div className="w-px bg-border/60" />

          {/* Status Filter */}
          <div className="flex items-center px-1 gap-0.5 bg-card">
            {[
              { key: "todos", label: "Todos", count: kpis.total }, 
              { key: "pendente", label: "Pendentes", count: kpis.pendentes }, 
              { key: "entregue", label: "Entregues", count: kpis.entregues }
            ].map(f => {
              const active = filter === f.key;
              return (
                <button 
                  key={f.key} 
                  onClick={() => setFilter(f.key as any)}
                  className={cn(
                    "h-7 px-2.5 text-[11px] rounded-[4px] transition-colors flex items-center gap-1.5",
                    active
                      ? "bg-foreground text-background font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                  )}
                >
                  {f.label}
                  <span className={cn("font-mono text-[9px] opacity-70", active ? "text-background" : "text-muted-foreground")}>
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Content Area ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-6 min-h-0 bg-muted/20 relative">
        <div className="max-w-[1200px] mx-auto space-y-3">
          
          {/* Header da Tabela */}
          <div className="grid items-center gap-3 px-4 h-11 border border-border rounded-xl bg-muted/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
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
                    "bg-card border rounded-lg overflow-hidden transition-all duration-200",
                    isExpanded ? "border-foreground/30 shadow-sm ring-1 ring-foreground/10" : "border-border hover:border-foreground/20 hover:shadow-sm"
                  )}
                >
                  <div 
                    className="w-full grid gap-3 items-center px-4 py-3.5 text-left cursor-pointer bg-card hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                    style={{ gridTemplateColumns: "32px 140px 1fr 140px 100px 100px 110px" }}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggle(order.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggle(order.id);
                      }
                    }}
                  >
                    <div className="flex justify-center">
                      <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", isExpanded && "rotate-90 text-primary")} />
                    </div>
                    
                    <div className="flex flex-col">
                      <p className="font-mono text-[13px] font-semibold text-foreground tracking-tight">{shortId}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Solicitação</p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded bg-muted border border-border flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-foreground" />
                      </div>
                      <p className="text-[13px] font-semibold text-foreground truncate max-w-[250px]" title={order.fornecedor}>
                        {order.fornecedor}
                      </p>
                    </div>

                    <div className="flex flex-col items-end pr-4">
                      <p className="font-mono text-[13px] font-medium text-foreground">{order.total_unidades} un.</p>
                      <p className="text-[11px] text-muted-foreground">{order.purchase_items?.length || 0} códigos</p>
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="font-mono text-[12px] font-medium text-foreground">{formatDateSafe(order.created_at)}</p>
                    </div>

                    <div className="flex flex-col items-center">
                      <p className="font-mono text-[12px] font-medium text-foreground">{order.prazo || "—"}</p>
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
                        className="overflow-hidden border-t border-border bg-muted/10"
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
                                onClick={() => setConfirmingOrder({
                                  id: order.id,
                                  fornecedor: order.fornecedor,
                                  totalUnidades: order.total_unidades,
                                  items: order.purchase_items,
                                })} 
                                className="bg-foreground text-background hover:bg-foreground/90 gap-2"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                Confirmar Entrega
                              </Button>
                            )}
                          </div>

                          {/* Grid de Itens */}
                          <div className="rounded-xl border border-border bg-card overflow-hidden">
                            <div className="grid items-center px-4 py-3 bg-muted/80 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                               style={{ gridTemplateColumns: "1fr 140px 80px 160px" }}>
                              <div>Item / Descrição</div>
                              <div>Código</div>
                              <div className="text-right">Qtd.</div>
                              <div className="pl-6">Quadros Destino</div>
                            </div>
                            
                            <div className="divide-y divide-border">
                              {order.purchase_items.map((item: any) => (
                                <div key={item.id} className="grid items-center px-4 py-3.5 hover:bg-muted/40 transition-colors"
                                  style={{ gridTemplateColumns: "1fr 140px 80px 160px" }}>
                                  <div className="pr-4">
                                    <p className="text-[13px] font-semibold text-foreground leading-snug">{item.descricao}</p>
                                    <p className="text-[11.5px] text-muted-foreground mt-0.5">{item.fabricante}</p>
                                  </div>
                                  <div className="flex items-center">
                                    <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-medium bg-muted text-foreground border border-border">
                                      {item.material_code}
                                    </span>
                                  </div>
                                  <p className="font-mono text-[14px] font-bold text-foreground text-right">{item.quantidade}</p>
                                  <p className="text-[11.5px] text-muted-foreground truncate pl-6 font-mono font-medium" title={item.quadros_relacionados}>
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

      <AlertDialog open={!!confirmingOrder} onOpenChange={(open) => !open && setConfirmingOrder(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Recebimento de Materiais</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja dar entrada no estoque físico para a solicitação de compra do fornecedor <strong>{confirmingOrder?.fornecedor}</strong> com total de <strong>{confirmingOrder?.totalUnidades} unidades</strong>? Esta ação atualizará o livro-razão de materiais da obra.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-foreground text-background hover:bg-foreground/90"
              onClick={() => {
                if (confirmingOrder) {
                  handleReceive(confirmingOrder.id, confirmingOrder.items);
                  setConfirmingOrder(null);
                }
              }}
            >
              Confirmar Entrada
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

