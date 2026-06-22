import { useState } from 'react';
import { useApprovals, useCreateApproval, type Approval } from '@/hooks/useApprovals';
import { getProjectStages } from '@/stores/projectStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { CheckCircle2, Clock, Plus, XCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ApprovalRequestSectionProps {
  projectId: string;
}

const statusConfig = {
  pending: { label: 'Pendente', icon: Clock, className: 'text-status-warning bg-status-warning/10' },
  approved: { label: 'Aprovado', icon: CheckCircle2, className: 'text-status-success bg-status-success/10' },
  rejected: { label: 'Rejeitado', icon: XCircle, className: 'text-destructive bg-destructive/10' },
};

export function ApprovalRequestSection({ projectId }: ApprovalRequestSectionProps) {
  const { data: approvals, isLoading } = useApprovals(projectId);
  const createApproval = useCreateApproval();
  const stages = getProjectStages(projectId);
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stageId, setStageId] = useState('');

  async function handleSubmit() {
    if (!title.trim() || createApproval.isPending) return;
    try {
      await createApproval.mutateAsync({
        projectId, title: title.trim(),
        description: description.trim(),
        stageId: stageId || undefined,
      });
      toast({ title: 'Solicitação criada', description: 'Aprovação pendente.' });
      setTitle(''); setDescription(''); setStageId('');
      setOpen(false);
    } catch (e) {
      console.error('Erro ao solicitar aprovação:', e);
      toast({
        title: 'Falha ao solicitar',
        description: 'Verifique sua conexão e tente novamente.',
        variant: 'destructive',
      });
    }
  }

  const pending = approvals?.filter(a => a.status === 'pending') || [];
  const resolved = approvals?.filter(a => a.status !== 'pending') || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Aprovações</h3>
          <p className="text-xs text-muted-foreground">
            {pending.length} pendente{pending.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" /> Solicitar Aprovação
        </Button>
      </div>

      {(!approvals || approvals.length === 0) && !isLoading && (
        <p className="text-xs text-muted-foreground py-6 text-center">Nenhuma aprovação solicitada ainda.</p>
      )}

      <div className="space-y-2">
        {[...pending, ...resolved].map(approval => (
          <ApprovalCard key={approval.id} approval={approval} stages={stages} />
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Solicitar Aprovação</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Título *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Escolha do porcelanato" />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Detalhes da aprovação..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Etapa (opcional)</Label>
              <Select value={stageId} onValueChange={setStageId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {stages.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!title.trim() || createApproval.isPending}>
              {createApproval.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Solicitar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApprovalCard({ approval, stages }: { approval: Approval; stages: any[] }) {
  const config = statusConfig[approval.status];
  const Icon = config.icon;
  const stageName = approval.stageId ? stages.find(s => s.id === approval.stageId)?.name : null;

  return (
    <div className="panel p-4 flex items-start gap-3">
      <div className={cn('h-10 w-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center shrink-0', config.className)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-[13px] font-medium text-foreground truncate">{approval.title}</p>
          <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded-full', config.className)}>
            {config.label}
          </span>
        </div>
        {approval.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{approval.description}</p>
        )}
        <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted-foreground">
          {stageName && <span>{stageName}</span>}
          <span>·</span>
          <span>{format(new Date(approval.createdAt), "dd MMM yyyy", { locale: ptBR })}</span>
        </div>
        {approval.responseNote && (
          <p className="text-xs text-foreground mt-2 p-2 bg-muted/50 rounded-md">
            "{approval.responseNote}"
          </p>
        )}
      </div>
    </div>
  );
}
