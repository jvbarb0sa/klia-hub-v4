import { useState } from 'react';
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
import { Building2, ChevronLeft, ChevronRight, ClipboardList, LayoutGrid, User, AlertTriangle } from 'lucide-react';

const steps = [
  { key: 'company', label: 'Empresa', icon: Building2 },
  { key: 'projects', label: 'Obras', icon: LayoutGrid },
  { key: 'user', label: 'Dados', icon: User },
  { key: 'review', label: 'Revisão', icon: ClipboardList },
] as const;

const portalRoles: { value: PortalRole; label: string; description: string }[] = [
  { value: 'contato_principal', label: 'Contato Principal', description: 'Responsável principal pelo projeto' },
  { value: 'acompanhante', label: 'Acompanhante', description: 'Acompanha o andamento das obras' },
  { value: 'aprovador', label: 'Aprovador', description: 'Aprova documentos e etapas' },
  { value: 'observador', label: 'Observador', description: 'Acesso somente leitura' },
];

export interface InviteFormData {
  companyId: string;
  projectIds: string[];
  name: string;
  email: string;
  role: string;
  phone: string;
  portalRole: PortalRole;
}

const emptyForm: InviteFormData = {
  companyId: '', projectIds: [], name: '', email: '', role: '', phone: '', portalRole: 'acompanhante',
};

interface InviteUserWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InviteFormData) => void;
  /** Pre-fill for editing */
  initialData?: InviteFormData;
  editMode?: boolean;
}

export function InviteUserWizard({ open, onOpenChange, onSubmit, initialData, editMode }: InviteUserWizardProps) {
  const { clients } = useClientStore();
  const { projects: allProjects } = useProjectStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<InviteFormData>(initialData ?? { ...emptyForm });
  const [createClientOpen, setCreateClientOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  function handleOpenChange(v: boolean) {
    if (!v) { setStep(0); setForm(initialData ?? { ...emptyForm }); }
    onOpenChange(v);
  }

  // Reset form when initialData changes (edit mode)
  const [prevInitial, setPrevInitial] = useState(initialData);
  if (initialData !== prevInitial) {
    setPrevInitial(initialData);
    setForm(initialData ?? { ...emptyForm });
    setStep(editMode ? 0 : 0);
  }

  const companyProjects = form.companyId
    ? allProjects.filter((p) => p.clientId === form.companyId)
    : [];

  const selectedCompany = clients.find((c) => c.id === form.companyId);

  function canNext(): boolean {
    switch (step) {
      case 0: return !!form.companyId;
      case 1: return form.projectIds.length > 0;
      case 2: return !!form.name.trim() && !!form.email.trim();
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
          {/* Step 0: Company */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Empresa</Label>
                {clients.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <AlertTriangle className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground" />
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

          {/* Step 1: Projects */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Obras vinculadas à {selectedCompany?.company}</Label>
                {companyProjects.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <AlertTriangle className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground" />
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

          {/* Step 2: User details */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome completo" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="email@empresa.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cargo</Label>
                  <Input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="Ex: Engenheiro" />
                </div>
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="(11) 99999-9999" />
                </div>
              </div>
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
            </div>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-foreground">Resumo do convite</h3>
              <div className="border border-border rounded-lg divide-y divide-border text-sm">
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
                  <span className="text-muted-foreground">Papel no portal</span>
                  <span className="font-medium">{portalRoleLabel}</span>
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
              <Button onClick={handleSubmit}>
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
