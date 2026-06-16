import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProjectStore, getProjectCosts } from '@/stores/projectStore';
import { getClient } from '@/stores/clientStore';
import { useInstallments, usePayments, useAddInstallment, useDeleteInstallment, useAddPayment, useUpdateInstallment } from '@/hooks/useProjectFinancial';
import { useAddCost } from '@/hooks/useSupabaseMutations';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { FinancialHero } from '@/components/financial/FinancialHero';
import { InstallmentsTable } from '@/components/financial/InstallmentsTable';
import { NewInstallmentWizard } from '@/components/financial/NewInstallmentWizard';
import { ImportInstallmentsWizard } from '@/components/financial/ImportInstallmentsWizard';
import { PaymentTimeline } from '@/components/financial/PaymentTimeline';
import { ReceivablesChart } from '@/components/financial/ReceivablesChart';
import { EditCostDialog } from '@/components/EditCostDialog';
import { CostStatusSelect } from '@/components/CostStatusSelect';
import { StatusBadge } from '@/components/StatusBadge';
import { ArrowLeft, CreditCard, FileSpreadsheet, Plus, Receipt } from 'lucide-react';
import { LoadingState } from '@/components/loading/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';
import type { Cost, CostCategory, CostStatus } from '@/types';

const InternalProjectFinancial = () => {
  const { id } = useParams<{ id: string }>();
  const { projects } = useProjectStore();
  const project = projects.find(p => p.id === id);

  const { data: installments = [], isLoading: loadingInst } = useInstallments(id || '');
  const { data: payments = [], isLoading: loadingPay } = usePayments(id || '');
  const addInstallment = useAddInstallment();
  const deleteInstallment = useDeleteInstallment();
  const updateInstallment = useUpdateInstallment();
  const addPayment = useAddPayment();

  // Wizard open state lifted here so FinancialHero CTAs can trigger them
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  if (!project) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        <p>Projeto não encontrado.</p>
        <Link to="/internal/projects" className="text-primary hover:underline text-sm mt-2 inline-block">
          ← Voltar aos projetos
        </Link>
      </div>
    );
  }

  const client = getClient(project.clientId);
  const isLoading = loadingInst || loadingPay;
  const projectProgress = getProjectProgressWithChecklist(project.id);
  const projectCosts = getProjectCosts(project.id);

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3">
        <Link to={`/internal/projects/${id}`} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> {project.name}
        </Link>
        <span className="text-[11px] text-muted-foreground/50">•</span>
        <span className="text-[11px] text-muted-foreground">{client?.company || 'Cliente'}</span>
      </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5 space-y-5 overflow-y-auto">
      {isLoading ? (
        <LoadingState variant="financial" audience="internal" />
      ) : (
        <>
          {/* Financial Hero */}
          <FinancialHero
            installments={installments}
            payments={payments}
            budget={project.budget}
            projectProgress={projectProgress}
            onAddClick={() => setAddOpen(true)}
            onImportClick={() => setImportOpen(true)}
          />

          {/* Empty state when no installments */}
          {installments.length === 0 ? (
            <div className="panel px-6 py-12 text-center space-y-4">
              <CreditCard className="h-10 w-10 text-muted-foreground/25 mx-auto" />
              <div>
                <p className="text-[14px] font-semibold text-foreground">Configure o financeiro deste projeto</p>
                <p className="text-[12px] text-muted-foreground mt-1 max-w-md mx-auto">
                  Adicione as parcelas do contrato para acompanhar recebimentos, vencimentos e regras operacionais.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Button size="sm" className="h-9 text-[12px] gap-1.5" onClick={() => setAddOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Criar parcela
                </Button>
                <Button size="sm" variant="outline" className="h-9 text-[12px] gap-1.5" onClick={() => setImportOpen(true)}>
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Importar planilha
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Installments Table */}
              <InstallmentsTable
                installments={installments}
                payments={payments}
                projectId={project.id}
                budget={project.budget}
                onAddInstallment={(data) => addInstallment.mutate(data)}
                onDeleteInstallment={(data) => deleteInstallment.mutate(data)}
                onAddPayment={(data) => addPayment.mutate(data)}
                onUpdateInstallment={(data) => updateInstallment.mutate(data)}
                isAdding={addInstallment.isPending}
                isUpdating={updateInstallment.isPending}
              />

              {/* Chart + Timeline: 2-column on desktop */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                <div className="lg:col-span-3">
                  <ReceivablesChart installments={installments} payments={payments} />
                </div>
                <div className="lg:col-span-2">
                  <PaymentTimeline payments={payments} installments={installments} />
                </div>
              </div>
            </>
          )}

          {/* Costs Section */}
          <CostsSection costs={projectCosts} projectId={project.id} />

          {/* Wizards (always mounted so empty-state CTAs also work) */}
          <NewInstallmentWizard
            open={addOpen}
            onOpenChange={setAddOpen}
            existingInstallments={installments}
            projectId={project.id}
            budget={project.budget}
            onAdd={(data) => addInstallment.mutate(data)}
            isAdding={addInstallment.isPending}
          />
          <ImportInstallmentsWizard
            open={importOpen}
            onOpenChange={setImportOpen}
            existingInstallments={installments}
            projectId={project.id}
            budget={project.budget}
            onAdd={(data) => addInstallment.mutate(data)}
            isAdding={addInstallment.isPending}
          />
        </>
      )}
      </div>
    </div>
  );
};

/* ─── Costs Section ─── */
function CostsSection({ costs, projectId }: { costs: Cost[]; projectId: string }) {
  const [open, setOpen] = useState(false);
  const [editCost, setEditCost] = useState<Cost | null>(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CostCategory>('material');
  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<CostStatus>('pending');
  const { toast } = useToast();
  const addCostMutation = useAddCost();

  function handleSubmit() {
    if (!description || !amount || !date) return;
    addCostMutation.mutate({ projectId, description, amount: Number(amount) / 100, category, date, status, vendor: vendor || undefined });
    toast({ title: 'Custo registrado', description });
    setDescription(''); setAmount(''); setCategory('material'); setVendor(''); setDate(''); setStatus('pending');
    setOpen(false);
  }

  const total = costs.reduce((s, c) => s + c.amount, 0);

  return (
    <>
      <div className="panel">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Custos da Obra</h3>
              <p className="text-[11px] text-muted-foreground">
                {costs.length} {costs.length === 1 ? 'registro' : 'registros'} · Total: <span className="font-mono-data font-semibold text-foreground">{formatCurrency(total)}</span>
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> Novo Custo
          </Button>
        </div>

        {costs.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <Receipt className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground/20 mx-auto mb-2" />
            <p className="text-[13px] text-muted-foreground">Nenhum custo registrado neste projeto.</p>
            <Button size="sm" variant="ghost" className="mt-3 text-[12px]" onClick={() => setOpen(true)}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Lançar primeiro custo
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Descrição</th>
                  <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Categoria</th>
                  <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Fornecedor</th>
                  <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Status</th>
                  <th className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Valor</th>
                  <th className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground px-5 py-3">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {costs.map((cost) => (
                  <tr key={cost.id} className="hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => setEditCost(cost)}>
                    <td className="px-5 py-3 text-sm text-foreground">{cost.description}</td>
                    <td className="px-5 py-3"><StatusBadge status={cost.category as any} /></td>
                    <td className="px-5 py-3 text-sm text-muted-foreground">{cost.vendor || '-'}</td>
                    <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                      <CostStatusSelect costId={cost.id} currentStatus={cost.status} />
                    </td>
                    <td className="px-5 py-3 text-right font-mono-data text-sm text-foreground">
                      {formatCurrency(cost.amount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono-data text-sm text-muted-foreground">
                      {format(new Date(cost.date), 'dd/MM/yy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Cost Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Custo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Blocos cerâmicos, lote 4" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Valor (R$)</Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={amount ? formatCurrency(Number(amount) / 100) : ''}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setAmount(raw);
                  }}
                  placeholder="R$ 0,00"
                />
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as CostCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="material">Material</SelectItem>
                    <SelectItem value="labor">Mão de obra</SelectItem>
                    <SelectItem value="equipment">Equipamento</SelectItem>
                    <SelectItem value="subcontract">Subcontrato</SelectItem>
                    <SelectItem value="other">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Fornecedor (opcional)</Label>
              <Input value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Ex: Cerâmica São Paulo" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as CostStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pendente</SelectItem>
                    <SelectItem value="approved">Aprovado</SelectItem>
                    <SelectItem value="paid">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!description || !amount || !date}>Registrar Custo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditCostDialog cost={editCost} open={!!editCost} onOpenChange={(o) => !o && setEditCost(null)} />
    </>
  );
}

export default InternalProjectFinancial;
