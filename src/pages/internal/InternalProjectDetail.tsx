import { useParams, Link } from 'react-router-dom';
import { ImportStagesWizard } from '@/components/ImportStagesWizard';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatCurrency } from '@/lib/utils';
import { EditStageDialog } from '@/components/EditStageDialog';
import { getProjectStages, getProjectCalls, getProjectTimeline, getProjectSpent } from '@/stores/projectStore';
import { useTeamStore, getTeamMember, getTeamMembers } from '@/stores/teamStore';
import { getClient, getStoreClients } from '@/stores/clientStore';
import { useProjectStore } from '@/stores/projectStore';
import { useAddDocument, useAddStage, useAddCall, useUpdateStage } from '@/hooks/useSupabaseMutations';
import { AddDocumentDialog } from '@/components/AddDocumentDialog';
import { useAddChecklistItem, useDeleteChecklistItem } from '@/hooks/useChecklistMutations';
import { useChecklistStore, getProjectProgressWithChecklist, getStageProgressWithChecklist, toggleChecklistItem, getChecklistItemState } from '@/stores/checklistStore';
import { StatusBadge } from '@/components/StatusBadge';
import { StageStatusSelect } from '@/components/StageStatusSelect';
import { StageProgress } from '@/components/StageProgress';
import { UpdateTimeline } from '@/components/UpdateTimeline';
import { DocumentList } from '@/components/DocumentList';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PhotoUploadSection } from '@/components/PhotoUploadSection';
import { ApprovalRequestSection } from '@/components/ApprovalRequestSection';
import { AttendeeSelector } from '@/components/AttendeeSelector';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { format, isPast, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { DocumentType, Project } from '@/types';
import { Textarea } from '@/components/ui/textarea';
import { useInstallments, usePayments } from '@/hooks/useProjectFinancial';
import { FinancialGateway } from '@/components/financial/FinancialGateway';
import { ArrowDown, ArrowLeft, ArrowUp, AlertTriangle, Calendar, Camera, ChevronDown, DollarSign, FileText, Image as ImageIcon, MapPin, MessageSquare, Pencil, Phone, Plus, ShieldCheck, Target, Upload, User, Wallet, X } from 'lucide-react';

const InternalProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { projects, documents: allDocuments } = useProjectStore();
  useChecklistStore();
  const { toast } = useToast();
  const addDocumentMutation = useAddDocument();
  const addStageMutation = useAddStage();
  const addCallMutation = useAddCall();
  const [uploadOpen, setUploadOpen] = useState(false);

  const project = projects.find((p) => p.id === id);
  const projectId = id ?? '';
  const { data: installments = [] } = useInstallments(projectId);
  const { data: financialPayments = [] } = usePayments(projectId);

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
  const stages = getProjectStages(project.id);
  const documents = allDocuments.filter(d => d.projectId === project.id);
  const projectCalls = getProjectCalls(project.id);
  
  const progress = getProjectProgressWithChecklist(project.id);
  const timeline = getProjectTimeline(project.id);
  const currentStage = stages.find((s) => s.id === project.currentStageId);
  const nextStage = stages.find((s) => s.status === 'pending');

  // document upload handled by AddDocumentDialog

  // Financial data for discovery
  const blocksProduction = installments.some(i => i.blocks_production && i.status !== 'paid' && financialPayments.filter(p => p.installment_id === i.id).reduce((s, p) => s + Number(p.amount), 0) < Number(i.amount));
  const blocksDelivery = installments.some(i => i.blocks_delivery && i.status !== 'paid' && financialPayments.filter(p => p.installment_id === i.id).reduce((s, p) => s + Number(p.amount), 0) < Number(i.amount));
  const overdueCount = installments.filter(i => {
    const paid = financialPayments.filter(p => p.installment_id === i.id).reduce((s, p) => s + Number(p.amount), 0);
    return paid < Number(i.amount) && isPast(parseISO(i.due_date));
  }).length;
  const totalContract = installments.reduce((s, i) => s + Number(i.amount), 0);
  const totalReceived = financialPayments.reduce((s, p) => s + Number(p.amount), 0);
  const hasFinancialAlert = blocksProduction || blocksDelivery || overdueCount > 0;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-8 pt-5 pb-4 border-b border-border bg-card">
      {/* Header */}
      {(() => {
        const daysToDeadline = differenceInDays(new Date(project.deadline), new Date());
        const overdue = daysToDeadline < 0;
        const alerts: string[] = [];
        if (overdueCount > 0) alerts.push(`${overdueCount} parcela${overdueCount > 1 ? 's' : ''} em atraso`);
        if (blocksProduction) alerts.push('bloqueia produção');
        if (blocksDelivery) alerts.push('bloqueia entrega');
        return (
          <div className="mb-6">
            <Link to="/internal/projects" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-3">
              <ArrowLeft className="h-3.5 w-3.5" /> Projetos
            </Link>
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="font-display text-xl font-semibold text-foreground tracking-tight">{project.name}</h1>
                  <StatusBadge status={project.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {client?.company || '—'}
                  {project.address ? <> · {project.address}</> : null}
                </p>
              </div>
              <div className="flex items-center gap-5 text-xs font-mono-data text-muted-foreground">
                <span><span className="text-foreground font-medium">{progress}%</span> concluído</span>
                <span>Etapa <span className="text-foreground">{currentStage?.name || '—'}</span></span>
                <span className={overdue ? 'text-status-risk' : ''}>
                  Prazo {format(new Date(project.deadline), "dd MMM yy", { locale: ptBR })}
                  {overdue ? ` · ${Math.abs(daysToDeadline)}d atraso` : daysToDeadline <= 14 ? ` · ${daysToDeadline}d` : ''}
                </span>
                {alerts.length > 0 && (
                  <span className="text-status-risk">{alerts.join(' · ')}</span>
                )}
              </div>
            </div>
            {project.description && (
              <p className="text-xs text-muted-foreground mt-2 max-w-3xl">{project.description}</p>
            )}
          </div>
        );
      })()}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 px-5 md:px-8 py-5 space-y-6 pb-24 md:pb-8">
      {/* Meta cards (essenciais) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <MetaCard icon={User} label="Cliente" value={client?.company || '-'} subtitle={client?.cnpj} />
        <MetaCard icon={MapPin} label="Local" value={project.address || '-'} />
        <MetaCard icon={Calendar} label="Prazo" value={format(new Date(project.deadline), "dd MMM yyyy", { locale: ptBR })} mono />
      </div>

      {/* Financial gateway module */}
      <FinancialGateway
        projectId={project.id}
        installments={installments}
        payments={financialPayments}
        budget={project.budget}
        overdueCount={overdueCount}
        blocksProduction={blocksProduction}
        blocksDelivery={blocksDelivery}
      />

      {/* Project location map */}
      {project.latitude && project.longitude && (
        <div className="mb-8">
          <ProjectLocationMap project={project} />
        </div>
      )}

      {/* Stage progress */}
      <div className="panel p-5 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Progresso Geral</h2>
            {nextStage && (
              <span className="text-xs text-muted-foreground">
                Próxima: <span className="text-foreground font-medium">{nextStage.name}</span>
              </span>
            )}
          </div>
          <span className="font-mono-data text-sm text-foreground font-semibold">{progress}%</span>
        </div>
        <StageProgress stages={stages} currentStageId={project.currentStageId} />
      </div>

      {/* Timeline - collapsible accordion */}
      <Collapsible className="mb-8 rounded-[6px] border border-border bg-card overflow-hidden">
        <CollapsibleTrigger className="flex items-center justify-between w-full px-5 py-3.5 cursor-pointer hover:bg-accent/60 transition-colors group">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Atualizações</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {timeline.length}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="border-t border-border/40 px-5 py-5">
            <UpdateTimeline entries={timeline} showVisibility />
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Secondary tabs */}
      <Tabs defaultValue="stages">
        <TabsList className="mb-6">
          <TabsTrigger value="stages">Etapas</TabsTrigger>
          <TabsTrigger value="documents">Documentos ({documents.length})</TabsTrigger>
          <TabsTrigger value="calls">Chamadas ({projectCalls.length})</TabsTrigger>
          <TabsTrigger value="photos" className="gap-1.5"><Camera className="h-3.5 w-3.5" />Fotos</TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5"><ShieldCheck className="h-3.5 w-3.5" />Aprovações</TabsTrigger>
        </TabsList>

        <TabsContent value="stages">
          <StagesTab stages={stages} projectId={project.id} />
        </TabsContent>

        <TabsContent value="documents">
          <div className="panel">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{documents.length} documentos</span>
              <Button size="sm" onClick={() => setUploadOpen(true)}>
                <Upload className="h-4 w-4 mr-1.5" /> Enviar Documento
              </Button>
            </div>
            <DocumentList documents={documents} />
          </div>
        </TabsContent>

        <TabsContent value="calls">
          <CallsTab calls={projectCalls} projectId={project.id} />
        </TabsContent>

        <TabsContent value="photos">
          <div className="panel p-5">
            <PhotoUploadSection projectId={project.id} />
          </div>
        </TabsContent>

        <TabsContent value="approvals">
          <div className="panel p-5">
            <ApprovalRequestSection projectId={project.id} />
          </div>
        </TabsContent>
      </Tabs>

      {/* UploadSimple Dialog */}
      <AddDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        projectId={project.id}
      />
      </div>
    </div>
  );
};

function MetaCard({ icon: Icon, label, value, subtitle, mono }: { icon: typeof User; label: string; value: string; subtitle?: string; mono?: boolean }) {
  return (
    <div className="panel p-4 flex items-center gap-3">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm font-medium text-foreground truncate ${mono ? 'font-mono-data' : ''}`}>{value}</p>
        {subtitle && <p className="text-xs text-muted-foreground font-mono-data truncate">{subtitle}</p>}
      </div>
    </div>
  );
}

function BudgetCard({ spent, budget }: { spent: number; budget: number }) {
  const pct = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const overBudget = spent > budget;
  const tone = overBudget ? 'text-destructive' : pct > 80 ? 'text-amber-600 dark:text-amber-400' : pct > 50 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400';
  const barColor = overBudget ? 'bg-destructive' : pct > 80 ? 'bg-amber-500' : pct > 50 ? 'bg-amber-400' : 'bg-emerald-500';

  return (
    <div className="panel p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <DollarSign className="h-4 w-4 text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground">Orçamento</p>
      </div>
      <p className="font-mono-data text-sm font-medium text-foreground">
        {formatCurrency(spent)} <span className="text-muted-foreground/60 font-normal">/ {formatCurrency(budget)}</span>
      </p>
      <div className="w-full h-[7px] rounded-full bg-muted/60 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={`text-[11px] font-mono-data font-semibold ${tone}`}>
        {overBudget
          ? `Excedido em ${formatCurrency(spent - budget)}`
          : spent === 0
            ? 'Sem custos registrados'
            : `${Math.round(pct)}% consumido`}
      </p>
    </div>
  );
}

function StagesTab({ stages, projectId }: { stages: import('@/types').Stage[]; projectId: string }) {
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [name, setName] = useState('');
  const [leaderId, setLeaderId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const { toast } = useToast();
  const addStageMutation = useAddStage();

  const teamMembers = getTeamMembers();

  function handleSubmit() {
    if (!name || !leaderId || !startDate || !endDate) return;
    const existing = stages.length;
    addStageMutation.mutate(
      { projectId, name, leaderId, startDate, endDate, order: existing + 1 },
      {
        onSuccess: () => {
          setName(''); setLeaderId(''); setStartDate(''); setEndDate('');
          setOpen(false);
        },
      }
    );
  }

  return (
    <>
      <div className="panel divide-y divide-border">
        <div className="px-5 py-3 border-b border-border flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{stages.length} etapas</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 mr-1.5" /> Importar
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Nova Etapa
            </Button>
          </div>
        </div>
        {stages.map((stage) => <StageRow key={stage.id} stage={stage} allStages={stages} />)}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Etapa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da etapa</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Fundação" />
            </div>
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select value={leaderId} onValueChange={setLeaderId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {teamMembers.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">Adicione membros na página de Equipe primeiro.</div>
                  ) : (
                    teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data início</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Data fim</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!name || !leaderId || !startDate || !endDate}>Criar Etapa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImportStagesWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        existingStages={stages}
        projectId={projectId}
        onAdd={(data) => addStageMutation.mutate(data)}
        isAdding={addStageMutation.isPending}
      />
    </>
  );
}

function StageRow({ stage, allStages }: { stage: import('@/types').Stage; allStages: import('@/types').Stage[] }) {
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState('');
  const addChecklistItem = useAddChecklistItem();
  const updateStageMutation = useUpdateStage();
  const leader = getTeamMember(stage.leaderId);
  const hasChecklist = stage.checklist && stage.checklist.length > 0;
  const resolvedChecklist = stage.checklist?.map(i => ({
    ...i,
    completed: getChecklistItemState(i.id, i.completed),
  }));
  const completedCount = resolvedChecklist?.filter(i => i.completed).length ?? 0;
  const totalCount = resolvedChecklist?.length ?? 0;
  const stageProgress = getStageProgressWithChecklist(stage);

  const sorted = [...allStages].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex(s => s.id === stage.id);
  const canMoveUp = idx > 0;
  const canMoveDown = idx < sorted.length - 1;

  function handleReorder(direction: 'up' | 'down') {
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    const other = sorted[swapIdx];
    if (!other) return;
    updateStageMutation.mutate({ id: stage.id, order: other.order });
    updateStageMutation.mutate({ id: other.id, order: stage.order });
  }

  function handleAddItem() {
    const label = newItemLabel.trim();
    if (!label) return;
    addChecklistItem.mutate({ stageId: stage.id, label, order: (stage.checklist?.length ?? 0) + 1 });
    setNewItemLabel('');
  }

  const rowContent = (
    <div className="flex items-center px-5 py-4 gap-4 cursor-pointer hover:bg-muted/40 transition-colors">
      <div className="w-8 h-10 sm:h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
        <span className="font-mono-data text-xs text-muted-foreground">{stage.order}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{stage.name}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {leader?.name || '-'} · {format(new Date(stage.startDate), 'dd/MM')} → {format(new Date(stage.endDate), 'dd/MM/yy')}
        </p>
      </div>
      {hasChecklist && (
        <span className="font-mono-data text-xs text-muted-foreground">{completedCount}/{totalCount} itens</span>
      )}
      <StageStatusSelect stageId={stage.id} currentStatus={stage.status} />
      <div className="w-24 flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${stageProgress}%` }} />
        </div>
        <span className="font-mono-data text-xs text-muted-foreground w-8 text-right">{stageProgress}%</span>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          className="p-1 rounded hover:bg-muted transition-colors disabled:opacity-30"
          disabled={!canMoveUp}
          onClick={(e) => { e.stopPropagation(); handleReorder('up'); }}
          title="Mover para cima"
        >
          <ArrowUp className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        <button
          className="p-1 rounded hover:bg-muted transition-colors disabled:opacity-30"
          disabled={!canMoveDown}
          onClick={(e) => { e.stopPropagation(); handleReorder('down'); }}
          title="Mover para baixo"
        >
          <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        <button
          className="p-1 rounded hover:bg-muted transition-colors"
          onClick={(e) => { e.stopPropagation(); setEditOpen(true); }}
          title="Editar etapa"
        >
          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
      <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </div>
  );

  return (
    <>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>{rowContent}</CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-5 pb-4 pl-[4.25rem] space-y-2">
            {stage.checklist?.map((item) => (
              <ChecklistItemRow key={item.id} item={item} stage={stage} />
            ))}
            <div className="flex items-center gap-2 pt-1">
              <Plus className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                className="text-xs bg-transparent border-none outline-none placeholder:text-muted-foreground/50 text-foreground flex-1"
                placeholder="Novo item... (Enter para adicionar)"
                value={newItemLabel}
                onChange={(e) => setNewItemLabel(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddItem(); }}
              />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
      <EditStageDialog stage={stage} open={editOpen} onOpenChange={setEditOpen} />
    </>
  );
}

function ChecklistItemRow({ item, stage }: { item: import('@/types').ChecklistItem; stage: import('@/types').Stage }) {
  const checked = getChecklistItemState(item.id, item.completed);
  const deleteChecklistItem = useDeleteChecklistItem();
  return (
    <div className="group flex items-center gap-2.5">
      <label className="flex items-center gap-2.5 cursor-pointer flex-1" onClick={(e) => { e.preventDefault(); toggleChecklistItem(item.id, item.completed, stage); }}>
        <Checkbox checked={checked} className="h-3.5 w-3.5" />
        <span className={`text-xs ${checked ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
          {item.label}
        </span>
      </label>
      <button
        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-destructive/10"
        onClick={() => deleteChecklistItem.mutate(item.id)}
      >
        <X className="h-3 w-3 text-destructive" />
      </button>
    </div>
  );
}

function CallsTab({ calls, projectId }: { calls: import('@/types').Call[]; projectId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const { toast } = useToast();
  const addCallMutation = useAddCall();

  function handleSubmit() {
    if (!title || !date) return;
    addCallMutation.mutate({ projectId, title, date: `${date}T${time}:00`, notes: notes || undefined, attendees: selectedAttendees });
    toast({ title: 'Chamada agendada', description: title });
    setTitle(''); setDate(''); setTime('10:00'); setNotes(''); setSelectedAttendees([]);
    setOpen(false);
  }

  return (
    <>
      <div className="panel divide-y divide-border">
        <div className="px-5 py-3 border-b border-border flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{calls.length} chamadas</span>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Phone className="h-4 w-4 mr-1.5" /> Agendar Chamada
          </Button>
        </div>
        {calls.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">Nenhuma chamada registrada.</div>
        ) : (
          calls.map((call) => {
            const attendeeNames = call.attendees.map((id) => {
              const member = getTeamMember(id);
              if (member) return member.name;
              const cl = getStoreClients().find((c: any) => c.id === id);
              return cl?.name || id;
            });

            return (
              <div key={call.id} className="flex items-center px-5 py-4 gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{call.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{call.notes || 'Sem notas'}</p>
                  <p className="text-xs text-muted-foreground mt-1">{attendeeNames.join(', ')}</p>
                </div>
                <StatusBadge status={call.status} />
                <div className="text-right">
                  <p className="font-mono-data text-sm text-foreground">
                    {format(new Date(call.date), "dd MMM", { locale: ptBR })}
                  </p>
                  {call.duration && (
                    <p className="font-mono-data text-xs text-muted-foreground">{call.duration}min</p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Agendar Chamada</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Título</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Alinhamento mensal" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Horário</Label>
                <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notas (opcional)</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Pauta ou observações..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Participantes</Label>
              <AttendeeSelector selected={selectedAttendees} onChange={setSelectedAttendees} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!title || !date}>Agendar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ─── Single-project location map ─── */
function ProjectLocationMap({ project }: { project: Project }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || !project.latitude || !project.longitude) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: false }).setView(
      [project.latitude, project.longitude], 16
    );
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const color = '#10b981';
    const icon = L.divIcon({
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32],
      html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:${color};border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);"><div style="transform:rotate(45deg);width:12px;height:12px;background:white;border-radius:50%;"></div></div>`,
    });

    const addressParts = [project.address, project.neighborhood, project.city, project.state].filter(Boolean);
    L.marker([project.latitude, project.longitude], { icon })
      .addTo(map)
      .bindPopup(`<strong>${project.name}</strong>${addressParts.length ? '<br/>' + addressParts.join(', ') : ''}`);

    return () => { map.remove(); mapInstanceRef.current = null; };
  }, [project.latitude, project.longitude, project.name, project.address, project.neighborhood, project.city, project.state]);

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Localização da Obra</span>
        {project.address && (
          <span className="ml-auto text-[12px] text-muted-foreground">{[project.address, project.city, project.state].filter(Boolean).join(', ')}</span>
        )}
      </div>
      <div ref={mapRef} className="h-[280px] w-full" />
    </div>
  );
}

export default InternalProjectDetail;
