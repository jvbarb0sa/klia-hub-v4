import { useState, useRef } from 'react';
import { format, parseISO, isPast, differenceInDays } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, CreditCard, AlertTriangle, CheckCircle2, Clock, Ban, Upload, FileText, X, Pencil, Filter } from 'lucide-react';
import { EditInstallmentDialog } from './EditInstallmentDialog';
import { NewInstallmentWizard } from './NewInstallmentWizard';
import { ImportInstallmentsWizard } from './ImportInstallmentsWizard';
import type { Installment, Payment } from '@/hooks/useProjectFinancial';

interface Props {
  installments: Installment[];
  payments: Payment[];
  projectId: string;
  budget?: number;
  onAddInstallment: (data: any) => void;
  onDeleteInstallment: (data: { id: string; projectId: string }) => void;
  onAddPayment: (data: any) => void;
  onUpdateInstallment: (data: { id: string; projectId: string; [key: string]: any }) => void;
  isAdding: boolean;
  isUpdating?: boolean;
  externalAddOpen?: boolean;
  onExternalAddOpenChange?: (open: boolean) => void;
  externalImportOpen?: boolean;
  onExternalImportOpenChange?: (open: boolean) => void;
}

const statusConfig: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  paid: { label: 'Pago', icon: <CheckCircle2 className="h-3.5 w-3.5" />, className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/50' },
  partial: { label: 'Parcial', icon: <Clock className="h-3.5 w-3.5" />, className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800/50' },
  pending: { label: 'Pendente', icon: <Clock className="h-3.5 w-3.5" />, className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/50' },
  overdue: { label: 'Vencido', icon: <AlertTriangle className="h-3.5 w-3.5" />, className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800/50' },
};

function getStatusMicrocopy(status: string, dueDate: string, paid: number, amount: number): string {
  const days = differenceInDays(parseISO(dueDate), new Date());
  switch (status) {
    case 'paid': return 'Recebido';
    case 'partial': return `Falta ${formatCurrency(amount - paid)}`;
    case 'overdue': return `Vencida há ${Math.abs(days)} dia${Math.abs(days) !== 1 ? 's' : ''}`;
    case 'pending':
      if (days <= 0) return 'Vence hoje';
      if (days <= 3) return `Vence em ${days} dia${days !== 1 ? 's' : ''}`;
      if (days <= 7) return `Vence em ${days} dias`;
      return 'Aguardando';
    default: return '';
  }
}

export function InstallmentsTable({ installments, payments, projectId, budget = 0, onAddInstallment, onDeleteInstallment, onAddPayment, onUpdateInstallment, isAdding, isUpdating, externalAddOpen, onExternalAddOpenChange, externalImportOpen, onExternalImportOpenChange }: Props) {
  const [internalAddOpen, setInternalAddOpen] = useState(false);
  const [internalImportOpen, setInternalImportOpen] = useState(false);

  const addOpen = externalAddOpen ?? internalAddOpen;
  const setAddOpen = onExternalAddOpenChange ?? setInternalAddOpen;
  const importOpen = externalImportOpen ?? internalImportOpen;
  const setImportOpen = onExternalImportOpenChange ?? setInternalImportOpen;
  const [payOpen, setPayOpen] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState<Installment | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Installment | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'order' | 'due_date'>('order');
  const [form, setForm] = useState({ description: '', amount: '', due_date: '', blocks_production: false, blocks_delivery: false, notes: '' });  // kept for edit form compatibility
  // editForm and editSubmitting moved to EditInstallmentDialog
  const [payForm, setPayForm] = useState({ amount: '', date: format(new Date(), 'yyyy-MM-dd'), notes: '' });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const openEdit = (inst: Installment) => {
    setEditOpen(inst);
  };

  const getInstallmentPaid = (installmentId: string) =>
    payments.filter(p => p.installment_id === installmentId).reduce((s, p) => s + Number(p.amount), 0);

  const getEffectiveStatus = (inst: Installment) => {
    const paid = getInstallmentPaid(inst.id);
    if (paid >= Number(inst.amount)) return 'paid';
    if (paid > 0) return 'partial';
    if (isPast(parseISO(inst.due_date)) && inst.status !== 'paid') return 'overdue';
    return inst.status;
  };

  const handleSubmit = (data: any) => {
    onAddInstallment(data);
    setAddOpen(false);
  };

  const handlePay = async () => {
    if (!payOpen || !payForm.amount) return;

    let proofUrl: string | null = null;

    if (proofFile) {
      setUploading(true);
      try {
        const ext = proofFile.name.split('.').pop() || 'pdf';
        const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(path, proofFile, { contentType: proofFile.type });
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('payment-proofs')
          .getPublicUrl(path);
        proofUrl = publicUrl;
      } catch (err) {
        console.error('Upload error:', err);
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    onAddPayment({
      installment_id: payOpen,
      project_id: projectId,
      amount: parseFloat(payForm.amount),
      date: payForm.date,
      notes: payForm.notes || null,
      proof_url: proofUrl,
      registered_by: null,
    });
    setPayForm({ amount: '', date: format(new Date(), 'yyyy-MM-dd'), notes: '' });
    setProofFile(null);
    setPayOpen(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        alert('Arquivo deve ter no máximo 15MB');
        return;
      }
      setProofFile(file);
    }
  };

  // Apply filters and sorting
  const filteredInstallments = installments
    .filter(inst => {
      if (statusFilter === 'all') return true;
      return getEffectiveStatus(inst) === statusFilter;
    })
    .sort((a, b) => {
      if (sortBy === 'due_date') {
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      }
      return a.order - b.order;
    });

  // Data hygiene warnings
  const warnings: string[] = [];
  const totalPct = installments.reduce((s, i) => s + Number(i.amount), 0);
  const noRuleCount = installments.filter(i => !i.blocks_production && !i.blocks_delivery).length;
  const noProofPayments = payments.filter(p => !p.proof_url).length;
  if (noRuleCount === installments.length && installments.length > 0) {
    warnings.push('Nenhuma parcela tem regra de bloqueio configurada');
  }
  if (noProofPayments > 0) {
    warnings.push(`${noProofPayments} pagamento${noProofPayments > 1 ? 's' : ''} sem comprovante`);
  }

  const paidCount = installments.filter(inst => getInstallmentPaid(inst.id) >= Number(inst.amount)).length;
  const paidPct = installments.length > 0 ? Math.round((paidCount / installments.length) * 100) : 0;

  return (
    <div className="panel">
      <div className="px-5 py-4 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-foreground">Parcelas</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {paidCount}/{installments.length} pagas · {paidPct}% concluído
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 sm:h-8 w-[130px] text-[11px]">
                <Filter className="h-3 w-3 mr-1" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pending">Pendentes</SelectItem>
                <SelectItem value="partial">Parciais</SelectItem>
                <SelectItem value="overdue">Vencidos</SelectItem>
                <SelectItem value="paid">Pagos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'order' | 'due_date')}>
              <SelectTrigger className="h-10 sm:h-8 w-[130px] text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="order">Ordem</SelectItem>
                <SelectItem value="due_date">Vencimento</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {/* Global progress bar */}
        {installments.length > 0 && (
          <div className="h-1.5 rounded-full bg-muted/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${paidPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Data hygiene warnings */}
      {warnings.length > 0 && (
        <div className="px-5 py-2.5 border-b border-border bg-amber-50/50 dark:bg-amber-950/10">
          {warnings.map((w, i) => (
            <p key={i} className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="h-3 w-3 shrink-0" /> {w}
            </p>
          ))}
        </div>
      )}

      {installments.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <CreditCard className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-[13px] text-muted-foreground/60">Nenhuma parcela cadastrada</p>
          <p className="text-[11px] text-muted-foreground/40 mt-1">Adicione as condições financeiras do contrato</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground/70">#</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground/70">Descrição</th>
                <th className="text-right px-4 py-2.5 font-semibold text-muted-foreground/70">Valor</th>
                <th className="text-right px-4 py-2.5 font-semibold text-muted-foreground/70">Pago</th>
                <th className="text-center px-4 py-2.5 font-semibold text-muted-foreground/70">Vencimento</th>
                <th className="text-center px-4 py-2.5 font-semibold text-muted-foreground/70">Status</th>
                <th className="text-center px-4 py-2.5 font-semibold text-muted-foreground/70">Regras</th>
                <th className="text-right px-4 py-2.5 font-semibold text-muted-foreground/70">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredInstallments.map((inst, idx) => {
                const paid = getInstallmentPaid(inst.id);
                const effectiveStatus = getEffectiveStatus(inst);
                const cfg = statusConfig[effectiveStatus];
                const microcopy = getStatusMicrocopy(effectiveStatus, inst.due_date, paid, Number(inst.amount));
                return (
                  <tr key={inst.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-muted-foreground">{idx + 1}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{inst.description}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(Number(inst.amount))}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{formatCurrency(paid)}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{format(parseISO(inst.due_date), "dd/MM/yyyy")}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <Badge variant="outline" className={`text-[10px] gap-1 ${cfg.className}`}>
                          {cfg.icon} {cfg.label}
                        </Badge>
                        {microcopy && (
                          <span className={`text-[9px] ${effectiveStatus === 'overdue' ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                            {microcopy}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {inst.blocks_production && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium" title="Bloqueia produção">
                            <Ban className="h-3 w-3 inline mr-0.5" />Prod
                          </span>
                        )}
                        {inst.blocks_delivery && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium" title="Bloqueia entrega">
                            <Ban className="h-3 w-3 inline mr-0.5" />Entrega
                          </span>
                        )}
                        {!inst.blocks_production && !inst.blocks_delivery && <span className="text-muted-foreground/40">-</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 p-0 text-muted-foreground hover:text-primary"
                          onClick={() => openEdit(inst)}
                          title="Editar parcela"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-10 sm:h-7 text-[11px] gap-1 text-emerald-600 hover:text-emerald-700"
                          onClick={() => { setPayOpen(inst.id); setPayForm({ ...payForm, amount: String(Number(inst.amount) - paid) }); }}
                          disabled={effectiveStatus === 'paid'}
                        >
                          <CreditCard className="h-3 w-3" /> Pagar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteConfirm(inst)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir parcela</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a parcela <strong>"{deleteConfirm?.description}"</strong>?
              {deleteConfirm && (deleteConfirm.blocks_production || deleteConfirm.blocks_delivery) && (
                <span className="block mt-2 text-destructive font-medium">
                  ⚠️ Esta parcela possui regras de bloqueio ativas. Removê-la pode liberar produção/entrega indevidamente.
                </span>
              )}
              <span className="block mt-2">Esta ação não pode ser desfeita.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteConfirm) {
                  onDeleteInstallment({ id: deleteConfirm.id, projectId });
                  setDeleteConfirm(null);
                }
              }}
            >
              Excluir parcela
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Installment Wizard */}
      <NewInstallmentWizard
        open={addOpen}
        onOpenChange={setAddOpen}
        existingInstallments={installments}
        projectId={projectId}
        budget={budget}
        onAdd={onAddInstallment}
        isAdding={isAdding}
      />

      {/* Import Wizard */}
      <ImportInstallmentsWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        existingInstallments={installments}
        projectId={projectId}
        budget={budget}
        onAdd={onAddInstallment}
        isAdding={isAdding}
      />

      {/* Register Payment Dialog */}
      <Dialog open={!!payOpen} onOpenChange={() => { setPayOpen(null); setProofFile(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-[15px]">Registrar Pagamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-[12px]">Valor recebido (R$)</Label>
              <Input type="number" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} className="h-9 text-[13px]" />
            </div>
            <div>
              <Label className="text-[12px]">Data do pagamento</Label>
              <Input type="date" value={payForm.date} onChange={e => setPayForm({ ...payForm, date: e.target.value })} className="h-9 text-[13px]" />
            </div>
            <div>
              <Label className="text-[12px]">Observações</Label>
              <Textarea value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })} placeholder="Ex: PIX, transferência..." className="text-[13px] min-h-[60px]" />
            </div>

            {/* Proof upload */}
            <div>
              <Label className="text-[12px]">Comprovante (opcional)</Label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={handleFileSelect}
              />
              {proofFile ? (
                <div className="mt-1.5 flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-muted/30">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-[12px] text-foreground truncate flex-1">{proofFile.name}</span>
                  <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                    {(proofFile.size / 1024).toFixed(0)} KB
                  </span>
                  <button
                    onClick={() => setProofFile(null)}
                    className="h-5 w-5 rounded-full flex items-center justify-center hover:bg-muted transition-colors shrink-0"
                  >
                    <X className="h-3 w-3 text-muted-foreground" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="mt-1.5 w-full flex items-center justify-center gap-2 px-3 py-3 rounded-lg border-2 border-dashed border-border hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[12px] text-muted-foreground">Boleto, PIX ou recibo (PDF, imagem)</span>
                </button>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => { setPayOpen(null); setProofFile(null); }}>Cancelar</Button>
            <Button size="sm" onClick={handlePay} disabled={!payForm.amount || uploading}>
              {uploading ? 'Enviando...' : 'Registrar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Installment Dialog */}
      <EditInstallmentDialog
        installment={editOpen}
        payments={payments}
        allInstallments={installments}
        budget={budget}
        isUpdating={isUpdating}
        onClose={() => setEditOpen(null)}
        onSave={(data) => onUpdateInstallment(data)}
      />
    </div>
  );
}
