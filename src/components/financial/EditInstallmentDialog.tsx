import { useState, useMemo, useEffect } from 'react';
import { format, parseISO, isPast, differenceInDays } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { Dialog, DialogContent, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  AlertTriangle, CheckCircle2, Clock, X, Receipt, Package, Truck,
  TrendingUp, ChevronDown, FileText, ShieldAlert, Loader2, Info,
  DollarSign, Ban
} from 'lucide-react';
import { openSignedUrl } from '@/lib/storage';
import type { Installment, Payment } from '@/hooks/useProjectFinancial';

interface EditInstallmentDialogProps {
  installment: Installment | null;
  payments: Payment[];
  allInstallments: Installment[];
  budget: number;
  isUpdating?: boolean;
  onClose: () => void;
  onSave: (data: { id: string; projectId: string; [key: string]: any }) => void;
}

const statusConfig: Record<string, { label: string; icon: React.ReactNode; className: string; dotColor: string }> = {
  paid: { label: 'Pago', icon: <CheckCircle2 className="h-3 w-3" />, className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/50', dotColor: 'bg-emerald-500' },
  partial: { label: 'Parcial', icon: <Clock className="h-3 w-3" />, className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800/50', dotColor: 'bg-blue-500' },
  pending: { label: 'Pendente', icon: <Clock className="h-3 w-3" />, className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/50', dotColor: 'bg-amber-500' },
  overdue: { label: 'Vencido', icon: <AlertTriangle className="h-3 w-3" />, className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800/50', dotColor: 'bg-red-500' },
};

function calculateStatus(paid: number, amount: number, dueDate: string): string {
  if (amount > 0 && paid >= amount) return 'paid';
  if (paid > 0) return 'partial';
  if (isPast(parseISO(dueDate))) return 'overdue';
  return 'pending';
}

export function EditInstallmentDialog({
  installment,
  payments,
  allInstallments,
  budget,
  isUpdating,
  onClose,
  onSave,
}: EditInstallmentDialogProps) {
  const [form, setForm] = useState({
    description: '',
    amount: '',
    due_date: '',
    received: '',
    blocks_production: false,
    blocks_delivery: false,
    notes: '',
    manualOverride: false,
    manualStatus: '' as string,
  });
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('financeiro');

  // Snapshot original values for dirty check
  const [original, setOriginal] = useState<typeof form | null>(null);

  useEffect(() => {
    if (installment) {
      const totalPaid = payments
        .filter(p => p.installment_id === installment.id)
        .reduce((s, p) => s + Number(p.amount), 0);
      const initialForm = {
        description: installment.description,
        amount: String(installment.amount),
        due_date: installment.due_date,
        received: String(totalPaid),
        blocks_production: installment.blocks_production,
        blocks_delivery: installment.blocks_delivery,
        notes: installment.notes || '',
        manualOverride: false,
        manualStatus: installment.status,
      };
      setForm(initialForm);
      setOriginal(initialForm);
      setActiveTab('financeiro');
      setSubmitting(false);
    }
  }, [installment, payments]);

  // Live computed values
  const computed = useMemo(() => {
    const amount = parseFloat(form.amount) || 0;
    const received = parseFloat(form.received) || 0;
    const remaining = Math.max(0, amount - received);
    const payPct = amount > 0 ? Math.min(100, Math.round((received / amount) * 100)) : 0;

    const autoStatus = calculateStatus(received, amount, form.due_date);
    const finalStatus = form.manualOverride ? form.manualStatus : autoStatus;

    const totalOther = allInstallments
      .filter(i => i.id !== installment?.id)
      .reduce((s, i) => s + Number(i.amount), 0);
    const newBudgetTotal = totalOther + amount;
    const budgetPct = budget > 0 ? Math.min(100, Math.round((newBudgetTotal / budget) * 100)) : 0;
    const overBudget = budget > 0 && newBudgetTotal > budget;

    return { amount, received, remaining, payPct, autoStatus, finalStatus, newBudgetTotal, budgetPct, overBudget };
  }, [form, allInstallments, installment, budget]);

  const isDirty = useMemo(() => {
    if (!original) return false;
    return (
      form.description !== original.description ||
      form.amount !== original.amount ||
      form.due_date !== original.due_date ||
      form.received !== original.received ||
      form.blocks_production !== original.blocks_production ||
      form.blocks_delivery !== original.blocks_delivery ||
      form.notes !== original.notes ||
      form.manualOverride !== original.manualOverride ||
      (form.manualOverride && form.manualStatus !== original.manualStatus)
    );
  }, [form, original]);

  const canSubmit = !!form.description && !!form.amount && !!form.due_date && isDirty && !submitting;

  const instPayments = payments.filter(p => p.installment_id === installment?.id) || [];

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit || !installment) return;
    setSubmitting(true);
    onSave({
      id: installment.id,
      projectId: installment.project_id,
      description: form.description,
      amount: parseFloat(form.amount),
      due_date: form.due_date,
      blocks_production: form.blocks_production,
      blocks_delivery: form.blocks_delivery,
      notes: form.notes || null,
      status: computed.finalStatus,
    });
    onClose();
    setSubmitting(false);
  };

  if (!installment) return null;

  const headerCfg = statusConfig[computed.finalStatus] || statusConfig.pending;
  const daysUntilDue = differenceInDays(parseISO(form.due_date), new Date());

  return (
    <Dialog open={!!installment} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[520px] p-0 gap-0 overflow-hidden [&>button:last-child]:hidden rounded-[6px]">
        <form onSubmit={handleSubmit}>
          {/* ─── HEADER: 3-zone financial identity ─── */}
          <div className="px-5 pt-5 pb-4 border-b border-border">
            {/* Top row: identity / status / financial summary */}
            <div className="flex items-start justify-between gap-4 mb-3">
              {/* Left: Identity */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <h2 className="text-[15px] font-semibold text-foreground tracking-tight">
                    Parcela #{installment.order}
                  </h2>
                </div>
                {form.description && (
                  <p className="text-[11px] text-muted-foreground truncate">{form.description}</p>
                )}
              </div>

              {/* Center: Status */}
              <div className="flex items-center">
                <Badge variant="outline" className={`text-[10px] gap-1 font-medium whitespace-nowrap ${headerCfg.className}`}>
                  {headerCfg.icon} {headerCfg.label}
                </Badge>
              </div>

              {/* Right: Financial + Close */}
              <div className="flex items-start gap-2">
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Recebido</p>
                  <p className="text-[16px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight">
                    {formatCurrency(parseFloat(form.received) || 0)}
                  </p>
                  <p className="text-[10px] text-muted-foreground tabular-nums">
                    de {formatCurrency(computed.amount)}
                  </p>
                </div>
                <DialogClose className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors -mt-0.5 -mr-1">
                  <X className="h-4 w-4" />
                </DialogClose>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
                  {computed.payPct}% recebido
                </span>
                {computed.remaining > 0 && (
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    Saldo: {formatCurrency(computed.remaining)}
                  </span>
                )}
              </div>
              <div className="h-2 rounded-full bg-muted/60 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    computed.payPct >= 100
                      ? 'bg-emerald-500'
                      : computed.payPct > 0
                        ? 'bg-blue-500'
                        : 'bg-muted-foreground/15'
                  }`}
                  style={{ width: `${computed.payPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* ─── TABS ─── */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
            <div className="px-5 pt-3">
              <TabsList className="grid w-full grid-cols-2 h-10 p-1 bg-muted/50 rounded-lg">
                <TabsTrigger
                  value="financeiro"
                  className="text-[12px] font-medium rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:font-semibold transition-all"
                >
                  <DollarSign className="h-3.5 w-3.5 mr-1.5" />
                  Financeiro
                </TabsTrigger>
                <TabsTrigger
                  value="regras"
                  className="text-[12px] font-medium rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:font-semibold transition-all"
                >
                  <Package className="h-3.5 w-3.5 mr-1.5" />
                  Regras
                </TabsTrigger>
              </TabsList>
            </div>

            {/* ─── FINANCEIRO TAB ─── */}
            <TabsContent value="financeiro" className="flex-1 m-0">
              <div className="px-5 py-4 space-y-4 max-h-[52vh] overflow-y-auto">
                {/* Description */}
                <div>
                  <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                    Descrição <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    className={`h-9 text-[13px] mt-1.5 ${!form.description ? 'border-destructive/50' : ''}`}
                    placeholder="Ex: Sinal, 1ª medição..."
                  />
                </div>

                {/* Amount + Due date */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Valor da parcela <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="number"
                      value={form.amount}
                      onChange={e => setForm({ ...form, amount: e.target.value })}
                      className={`h-9 text-[13px] mt-1.5 tabular-nums ${!form.amount ? 'border-destructive/50' : ''}`}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Vencimento <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={form.due_date}
                      onChange={e => setForm({ ...form, due_date: e.target.value })}
                      className={`h-9 text-[13px] mt-1.5 ${!form.due_date ? 'border-destructive/50' : ''}`}
                    />
                    {form.due_date && daysUntilDue <= 3 && daysUntilDue >= 0 && (
                      <p className="text-[10px] text-amber-600 mt-0.5 font-medium">
                        Vence em {daysUntilDue === 0 ? 'hoje' : `${daysUntilDue} dia${daysUntilDue > 1 ? 's' : ''}`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Valor recebido + Saldo restante */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Valor recebido
                    </Label>
                    <Input
                      type="number"
                      value={form.received}
                      onChange={e => setForm({ ...form, received: e.target.value })}
                      className="h-9 text-[13px] mt-1.5 tabular-nums text-emerald-600 dark:text-emerald-400 font-medium"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Saldo restante
                    </Label>
                    <div className="h-9 mt-1.5 px-3 flex items-center rounded-md bg-muted/40 border border-border">
                      <span className={`text-[13px] tabular-nums font-medium ${computed.remaining > 0 ? 'text-foreground' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatCurrency(computed.remaining)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Auto status */}
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${statusConfig[computed.autoStatus]?.dotColor || 'bg-muted'}`} />
                      <span className="text-[11px] font-medium text-foreground">
                        Status: {statusConfig[computed.autoStatus]?.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">calculado automaticamente</span>
                  </div>

                  {/* Manual override toggle */}
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50">
                    <Checkbox
                      id="manual-override"
                      checked={form.manualOverride}
                      onCheckedChange={(checked) => setForm({ ...form, manualOverride: !!checked })}
                      className="h-3.5 w-3.5"
                    />
                    <label htmlFor="manual-override" className="text-[11px] text-muted-foreground cursor-pointer">
                      Sobrescrever manualmente
                    </label>
                  </div>

                  {form.manualOverride && (
                    <div className="mt-2">
                      <Select value={form.manualStatus} onValueChange={v => setForm({ ...form, manualStatus: v })}>
                        <SelectTrigger className="h-10 sm:h-8 text-[12px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">
                            <span className="flex items-center gap-1.5"><Clock className="h-3 w-3 text-amber-500" /> Pendente</span>
                          </SelectItem>
                          <SelectItem value="partial">
                            <span className="flex items-center gap-1.5"><Clock className="h-3 w-3 text-blue-500" /> Parcial</span>
                          </SelectItem>
                          <SelectItem value="paid">
                            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Pago</span>
                          </SelectItem>
                          <SelectItem value="overdue">
                            <span className="flex items-center gap-1.5"><AlertTriangle className="h-3 w-3 text-destructive" /> Vencido</span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {/* Observations - reduced visual weight */}
                <div>
                  <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                    Observações
                  </Label>
                  <Textarea
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    className="text-[12px] min-h-[40px] mt-1.5 resize-y focus:min-h-[80px] transition-all duration-200"
                    placeholder="Notas internas sobre esta parcela..."
                  />
                </div>

                {/* Budget impact - consequence block */}
                {budget > 0 && (
                  <div className={`rounded-lg border p-3 ${computed.overBudget ? 'border-destructive/30 bg-destructive/5' : 'border-border bg-muted/10'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className={`h-3.5 w-3.5 ${computed.overBudget ? 'text-destructive' : 'text-muted-foreground'}`} />
                      <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider">Impacto no orçamento</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1.5">
                      <span className="tabular-nums">{formatCurrency(computed.newBudgetTotal)} de {formatCurrency(budget)}</span>
                      <span className={`tabular-nums font-semibold ${computed.overBudget ? 'text-destructive' : ''}`}>{computed.budgetPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${computed.overBudget ? 'bg-destructive' : 'bg-primary'}`}
                        style={{ width: `${Math.min(computed.budgetPct, 100)}%` }}
                      />
                    </div>
                    {computed.overBudget && (
                      <p className="text-[10px] text-destructive mt-1.5 flex items-center gap-1 font-medium">
                        <AlertTriangle className="h-3 w-3" />
                        Excede o orçamento em {formatCurrency(computed.newBudgetTotal - budget)}
                      </p>
                    )}
                  </div>
                )}

                {/* Payment history (contextual, collapsed) */}
                {instPayments.length > 0 && (
                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center justify-between w-full group py-1">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {instPayments.length} pagamento{instPayments.length > 1 ? 's' : ''} registrado{instPayments.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <ChevronDown className="h-3 w-3 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-1.5">
                      <div className="space-y-1">
                        {instPayments
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map(pay => (
                            <div key={pay.id} className="flex items-center gap-3 px-3 py-1.5 rounded-md bg-muted/20 border border-border/40">
                              <span className="text-[11px] font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                                {formatCurrency(Number(pay.amount))}
                              </span>
                              <span className="text-[10px] text-muted-foreground tabular-nums">
                                {format(parseISO(pay.date), "dd/MM/yyyy")}
                              </span>
                              <span className="flex-1" />
                              {pay.proof_url ? (
                                <button type="button" onClick={() => openSignedUrl(pay.proof_url!, 'payment-proofs')} className="text-[9px] text-emerald-600 hover:underline flex items-center gap-0.5">
                                  <FileText className="h-2.5 w-2.5" /> Comprovante
                                </button>
                              ) : (
                                <span className="text-[9px] text-muted-foreground/50 flex items-center gap-0.5">
                                  <ShieldAlert className="h-2.5 w-2.5" /> Sem comprovante
                                </span>
                              )}
                            </div>
                          ))}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            </TabsContent>

            {/* ─── REGRAS TAB ─── */}
            <TabsContent value="regras" className="flex-1 m-0">
              <div className="px-5 py-4 space-y-4 max-h-[52vh] overflow-y-auto">
                <p className="text-[11px] text-muted-foreground">
                  Defina quais ações ficam bloqueadas enquanto esta parcela não for quitada.
                </p>

                {/* Rule: Production */}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, blocks_production: !form.blocks_production })}
                  className={`w-full rounded-lg border-2 p-4 text-left transition-all ${
                    form.blocks_production
                      ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/15 dark:border-amber-600 shadow-sm'
                      : 'border-border bg-card hover:border-muted-foreground/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center ${
                        form.blocks_production
                          ? 'bg-amber-100 dark:bg-amber-900/30'
                          : 'bg-muted/50'
                      }`}>
                        <Package className={`h-4 w-4 ${form.blocks_production ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`} />
                      </div>
                      <div>
                        <span className={`text-[12px] font-semibold block ${form.blocks_production ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>
                          Bloquear Produção
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Impede início da produção enquanto não recebido
                        </span>
                      </div>
                    </div>
                    <div className={`h-5 w-9 rounded-full flex items-center transition-all duration-200 ${
                      form.blocks_production ? 'bg-amber-500 justify-end' : 'bg-muted-foreground/20 justify-start'
                    }`}>
                      <div className="h-4 w-4 rounded-full bg-white shadow-sm mx-0.5" />
                    </div>
                  </div>
                </button>

                {/* Rule: Delivery */}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, blocks_delivery: !form.blocks_delivery })}
                  className={`w-full rounded-lg border-2 p-4 text-left transition-all ${
                    form.blocks_delivery
                      ? 'border-red-400 bg-red-50/60 dark:bg-red-950/15 dark:border-red-600 shadow-sm'
                      : 'border-border bg-card hover:border-muted-foreground/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center ${
                        form.blocks_delivery
                          ? 'bg-red-100 dark:bg-red-900/30'
                          : 'bg-muted/50'
                      }`}>
                        <Truck className={`h-4 w-4 ${form.blocks_delivery ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'}`} />
                      </div>
                      <div>
                        <span className={`text-[12px] font-semibold block ${form.blocks_delivery ? 'text-red-700 dark:text-red-300' : 'text-foreground'}`}>
                          Bloquear Entrega
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Impede entrega final enquanto não recebido
                        </span>
                      </div>
                    </div>
                    <div className={`h-5 w-9 rounded-full flex items-center transition-all duration-200 ${
                      form.blocks_delivery ? 'bg-red-500 justify-end' : 'bg-muted-foreground/20 justify-start'
                    }`}>
                      <div className="h-4 w-4 rounded-full bg-white shadow-sm mx-0.5" />
                    </div>
                  </div>
                </button>
              </div>
            </TabsContent>
          </Tabs>

          {/* ─── CONSEQUENCES BLOCK ─── */}
          {isDirty && (
            <div className="px-5 py-3 border-t border-border bg-muted/10">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Consequências desta alteração
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <div className="flex items-center gap-1.5">
                  <div className={`h-1.5 w-1.5 rounded-full ${statusConfig[computed.finalStatus]?.dotColor || 'bg-muted'}`} />
                  <span className="text-[11px] text-foreground">
                    Status: <span className="font-medium">{statusConfig[computed.finalStatus]?.label}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-foreground tabular-nums">
                    Saldo: <span className="font-medium">{formatCurrency(computed.remaining)}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {form.blocks_production ? (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                      <Ban className="h-2.5 w-2.5" /> Produção bloqueada
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Produção liberada</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {form.blocks_delivery ? (
                    <span className="text-[11px] text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                      <Ban className="h-2.5 w-2.5" /> Entrega bloqueada
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Entrega liberada</span>
                  )}
                </div>
                {budget > 0 && (
                  <div className="col-span-2 flex items-center gap-1.5 mt-0.5">
                    <TrendingUp className="h-2.5 w-2.5 text-muted-foreground" />
                    <span className={`text-[11px] tabular-nums ${computed.overBudget ? 'text-destructive font-medium' : 'text-foreground'}`}>
                      Orçamento: {computed.budgetPct}% utilizado
                      {computed.overBudget && ' (excedido)'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── FOOTER ─── */}
          <div className="px-5 py-3 border-t border-border bg-background flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" className="h-9 text-[12px]" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="h-9 text-[12px] min-w-[130px]"
              disabled={!canSubmit}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar alterações'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
