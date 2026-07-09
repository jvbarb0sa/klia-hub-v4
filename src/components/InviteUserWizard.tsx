import { useMemo, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useClientStore } from '@/stores/clientStore';
import { CreateClientDialog } from '@/components/CreateClientDialog';
import { CreateProjectDialog } from '@/components/CreateProjectDialog';
import type { PortalRole } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Building2, ChevronLeft, ChevronRight, ClipboardList, LayoutGrid, User, AlertTriangle, ShieldCheck, Briefcase } from 'lucide-react';

export type AccountType = 'internal' | 'client';
export type InternalAccessLevel = 'admin' | 'engineer' | 'viewer';

type StepKey = 'type' | 'company' | 'projects' | 'user' | 'review';
interface StepDef { key: StepKey; label: string; icon: typeof Building2 }

const portalRoles: { value: PortalRole; label: string; description: string }[] = [
  { value: 'contato_principal', label: 'Contato Principal', description: 'Responsável principal pelo projeto' },
  { value: 'acompanhante', label: 'Acompanhante', description: 'Acompanha o andamento das obras' },
  { value: 'aprovador', label: 'Aprovador', description: 'Aprova documentos e etapas' },
  { value: 'observador', label: 'Observador', description: 'Acesso somente leitura' },
];

const internalAccessLevels: { value: InternalAccessLevel; label: string; description: string }[] = [
  { value: 'admin', label: 'Admin', description: 'Acesso total: exclusão de custos, gestão de outros internos' },
  { value: 'engineer', label: 'Engenheiro', description: 'Operação completa das obras, sem privilégios administrativos' },
  { value: 'viewer', label: 'Visualizador', description: 'Acesso somente leitura' },
];

export interface InviteFormData {
  accountType: AccountType;
  companyId: string;
  projectIds: string[];
  name: string;
  email: string;
  role: string;
  phone: string;
  portalRole: PortalRole;
  internalAccessLevel: InternalAccessLevel;
}

const emptyForm: InviteFormData = {
  accountType: 'client', companyId: '', projectIds: [], name: '', email: '', role: '', phone: '',
  portalRole: 'acompanhante', internalAccessLevel: 'engineer',
};

interface InviteUserWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InviteFormData) => void;
  /** Pre-fill for editing */
  initialData?: InviteFormData;
  editMode?: boolean;
  /** Quando definido, o tipo de conta é fixo e a etapa de escolha não aparece (ex: convite a partir da ficha de um cliente). */
  lockAccountType?: AccountType;
}

export function InviteUserWizard({ open, onOpenChange, onSubmit, initialData, editMode, lockAccountType }: InviteUserWizardProps) {
  const { clients } = useClientStore();
  const { projects: allProjects } = useProjectStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<InviteFormData>(initialData ?? { ...emptyForm, accountType: lockAccountType ?? 'client' });
  const [createClientOpen, setCreateClientOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  const steps: StepDef[] = useMemo(() => {
    const s: StepDef[] = [];
    if (!lockAccountType) s.push({ key: 'type', label: 'Tipo', icon: ShieldCheck });
    if (form.accountType === 'client') {
      s.push({ key: 'company', label: 'Empresa', icon: Building2 });
      s.push({ key: 'projects', label: 'Obras', icon: LayoutGrid });
    }
    s.push({ key: 'user', label: 'Dados', icon: User });
    s.push({ key: 'review', label: 'Revisão', icon: ClipboardList });
    return s;
  }, [lockAccountType, form.accountType]);

  const currentKey = steps[step]?.key ?? 'user';

  function resetForm() {
    setForm(initialData ?? { ...emptyForm, accountType: lockAccountType ?? 'client' });
    setStep(0);
  }

  function handleOpenChange(v: boolean) {
    if (!v) resetForm();
    onOpenChange(v);
  }

  // Reset form when initialData changes (edit mode)
  const [prevInitial, setPrevInitial] = useState(initialData);
  if (initialData !== prevInitial) {
    setPrevInitial(initialData);
    setForm(initialData ?? { ...emptyForm, accountType: lockAccountType ?? 'client' });
    setStep(0);
  }

  function setAccountType(type: AccountType) {
    setForm((f) => ({ ...f, accountType: type }));
  }

  const companyProjects = form.companyId
    ? allProjects.filter((p) => p.clientId === form.companyId)
    : [];

  const selectedCompany = clients.find((c) => c.id === form.companyId);

  function canNext(): boolean {
    switch (currentKey) {
      case 'type': return !!form.accountType;
      case 'company': return !!form.companyId;
      case 'projects': return form.projectIds.length > 0;
      case 'user': return !!form.name.trim() && !!form.email.trim();
      default: return true;
    }
  }

  function handleSubmit() {
    onSubmit(form);
    handleOpenChange(false);
  }

  function toggleProject(pid: string) {
    setForm((f) => ({
      ...f,
      projectIds: f.projectIds.includes(pid) ? f.projectIds.filter((x) => x !== pid) : [...f.projectIds, pid],
    }));
  }

  const portalRoleLabel = portalRoles.find((r) => r.value === form.portalRole)?.label ?? form.portalRole;
  const accessLevelLabel = internalAccessLevels.find((r) => r.value === form.internalAccessLevel)?.label ?? form.internalAccessLevel;

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editMode ? 'Editar Usuário' : 'Convidar Usuário'}</DialogTitle>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center gap-1 mb-2">
          {steps.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === step;
            const isDone = i < step;
            return (
              <div key={s.key} className="flex items-center gap-1 flex-1">
                <button
                  onClick={() => { if (isDone) setStep(i); }}
                  className={cn(
                    'flex items-center gap-1.5 text-xs font-medium px-2 py-1.5 rounded-md transition-colors w-full',
                    isActive && 'bg-primary/10 text-primary',
                    isDone && 'text-primary cursor-pointer hover:bg-primary/5',
                    !isActive && !isDone && 'text-muted-foreground',
                  )}
                  disabled={!isDone}
                  type="button"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
                {i < steps.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />}
              </div>
            );
          })}
        </div>

        <div className="min-h-[220px] py-2">
          {/* Step: Tipo de conta */}
          {currentKey === 'type' && (
            <div className="space-y-3">
              <Label>Que tipo de conta é essa?</Label>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountType('internal')}
                  className={cn(
                    'flex items-start gap-3 rounded-md border p-3 text-left transition-colors',
                    form.accountType === 'internal' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50',
                  )}
                >
                  <ShieldCheck className="h-5 w-5 mt-0.5 text-primary shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Integrante da equipe KL</p>
                    <p className="text-xs text-muted-foreground">Engenheiro, gestor ou admin. Não fica vinculado a uma empresa/obra específica.</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('client')}
                  className={cn(
                    'flex items-start gap-3 rounded-md border p-3 text-left transition-colors',
                    form.accountType === 'client' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50',
                  )}
                >
                  <Briefcase className="h-5 w-5 mt-0.5 text-primary shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Cliente</p>
                    <p className="text-xs text-muted-foreground">Acompanha as obras contratadas de uma empresa específica no portal do cliente.</p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Step: Company (somente cliente) */}
          {currentKey === 'company' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Empresa</Label>
                {clients.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <AlertTriangle className="h-10 w-10 sm:h-8 sm:w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Você precisa criar uma empresa antes de enviar acessos.</p>
                    <Button variant="outline" size="sm" onClick={() => setCreateClientOpen(true)}>Nova empresa</Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Select
                        value={form.companyId}
                        onValueChange={(v) => setForm((f) => ({ ...f, companyId: v, projectIds: [] }))}
                      >
                        <SelectTrigger><SelectValue placeholder="Selecione a empresa" /></SelectTrigger>
                        <SelectContent>
                          {clients.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.company}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button type="button" variant="outline" size="icon" onClick={() => setCreateClientOpen(true)} title="Nova empresa">
                        <Building2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step: Projects (somente cliente) */}
          {currentKey === 'projects' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Obras vinculadas à {selectedCompany?.company}</Label>
                {companyProjects.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <AlertTriangle className="h-10 w-10 sm:h-8 sm:w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Essa empresa ainda não possui obras cadastradas.</p>
                    <Button variant="outline" size="sm" onClick={() => setCreateProjectOpen(true)}>Nova obra</Button>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto border border-border rounded-md p-3">
                    {companyProjects.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <Checkbox
                          checked={form.projectIds.includes(p.id)}
                          onCheckedChange={() => toggleProject(p.id)}
                        />
                        <span>{p.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">{p.address}</span>
                      </label>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {form.projectIds.length} obra(s) selecionada(s)
                  </p>
                  {companyProjects.length > 0 && (
                    <Button variant="outline" size="sm" onClick={() => setCreateProjectOpen(true)} className="text-xs h-10 sm:h-7">
                      Nova obra
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step: User details */}
          {currentKey === 'user' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-name">Nome</Label>
                <Input id="invite-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome completo" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-email">Email</Label>
                <Input id="invite-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="email@empresa.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="invite-role">Cargo</Label>
                  <Input id="invite-role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder={form.accountType === 'internal' ? 'Ex: Engenheiro Eletricista' : 'Ex: Engenheiro'} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-phone">Telefone</Label>
                  <Input id="invite-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="(11) 99999-9999" />
                </div>
              </div>
              {form.accountType === 'internal' ? (
                <div className="space-y-2">
                  <Label>Nível de acesso</Label>
                  <Select value={form.internalAccessLevel} onValueChange={(v) => setForm((f) => ({ ...f, internalAccessLevel: v as InternalAccessLevel }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {internalAccessLevels.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          <div className="flex flex-col">
                            <span>{r.label}</span>
                            <span className="text-xs text-muted-foreground">{r.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Papel no portal</Label>
                  <Select value={form.portalRole} onValueChange={(v) => setForm((f) => ({ ...f, portalRole: v as PortalRole }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {portalRoles.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          <div className="flex flex-col">
                            <span>{r.label}</span>
                            <span className="text-xs text-muted-foreground">{r.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          {/* Step: Review */}
          {currentKey === 'review' && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-foreground">Resumo do convite</h3>
              <div className="border border-border rounded-lg divide-y divide-border text-sm">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">Tipo de conta</span>
                  <span className="font-medium">{form.accountType === 'internal' ? 'Equipe KL' : 'Cliente'}</span>
                </div>
                {form.accountType === 'client' && (
                  <>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-muted-foreground">Empresa</span>
                      <span className="font-medium">{selectedCompany?.company}</span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-muted-foreground">Obras</span>
                      <span className="font-medium">
                        {form.projectIds.map((id) => allProjects.find((p) => p.id === id)?.name).join(', ')}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">Nome</span>
                  <span className="font-medium">{form.name}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium font-mono-data text-xs">{form.email}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">Cargo</span>
                  <span className="font-medium">{form.role || '-'}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">{form.accountType === 'internal' ? 'Nível de acesso' : 'Papel no portal'}</span>
                  <span className="font-medium">{form.accountType === 'internal' ? accessLevelLabel : portalRoleLabel}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-muted-foreground">Status</span>
                  <span className="font-medium text-primary">Convidado</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex !justify-between">
          <div>
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)} className="gap-1">
                <ChevronLeft className="h-4 w-4" /> Voltar
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)}>Cancelar</Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext()} className="gap-1">
                Próximo <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={!canNext()}>
                {editMode ? 'Salvar' : 'Enviar Convite'}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <CreateClientDialog
      open={createClientOpen}
      onOpenChange={setCreateClientOpen}
      onCreated={(id) => setForm((f) => ({ ...f, companyId: id, projectIds: [] }))}
    />
    <CreateProjectDialog
      open={createProjectOpen}
      onOpenChange={setCreateProjectOpen}
      clientId={form.companyId}
      onCreated={(id) => setForm((f) => ({ ...f, projectIds: [...f.projectIds, id] }))}
    />
    </>
  );
}
