import { useState } from 'react';
import { useApprovals, useRespondApproval, type Approval } from '@/hooks/useApprovals';
import { getProjectStages } from '@/stores/projectStore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle2, Clock, ShieldCheck, XCircle, ArrowRight, FileText, ListChecks, Camera, Sparkles } from 'lucide-react';
import { SwipeToApprove } from '@/components/ui/swipe-to-approve';

interface ClientApprovalsProps {
  projectId: string;
}

const statusConfig = {
  pending: { label: 'Aguardando sua decisão', icon: Clock, className: 'text-status-warning bg-status-warning/10' },
  approved: { label: 'Aprovado', icon: CheckCircle2, className: 'text-status-success bg-status-success/10' },
  rejected: { label: 'Rejeitado', icon: XCircle, className: 'text-destructive bg-destructive/10' },
};

export function ClientApprovals({ projectId }: ClientApprovalsProps) {
  const { data: approvals, isLoading } = useApprovals(projectId);
  const respondMutation = useRespondApproval();
  const stages = getProjectStages(projectId);
  const { toast } = useToast();

  const [respondingTo, setRespondingTo] = useState<Approval | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const [responseAction, setResponseAction] = useState<'approved' | 'rejected'>('approved');
  const [justResolved, setJustResolved] = useState<string | null>(null);

  const pending = approvals?.filter(a => a.status === 'pending') || [];
  const resolved = approvals?.filter(a => a.status !== 'pending') || [];

  function handleRespond() {
    if (!respondingTo) return;
    const id = respondingTo.id;
    const action = responseAction;

    const runMutation = async () => {
      if (respondMutation.isPending) return;
      try {
        await respondMutation.mutateAsync({
          approvalId: id,
          projectId,
          status: action,
          responseNote: responseNote.trim() || undefined,
        });

        // Visual feedback
        setJustResolved(id);
        toast({
          title: action === 'approved' ? '✓ Aprovação confirmada' : '✗ Aprovação rejeitada',
          description: respondingTo.title,
        });
        setTimeout(() => setJustResolved(null), 2000);

        setRespondingTo(null);
        setResponseNote('');
      } catch (error) {
        console.error('Erro ao responder aprovação:', error);
        toast({
          title: 'Não foi possível registrar a resposta',
          description: 'Ocorreu um erro de conexão. Tente novamente em instantes.',
          variant: 'destructive'
        });
      }
    };

    if (action === 'approved') {
      setTimeout(() => { void runMutation(); }, 400); // Wait for the swipe checkmark animation to be visible
    } else {
      void runMutation();
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!approvals || approvals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="h-14 w-14 rounded-[6px] bg-muted flex items-center justify-center mb-4">
          <ShieldCheck className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground mb-1">Nenhuma aprovação pendente</p>
        <p className="text-xs text-muted-foreground">Quando a equipe solicitar sua aprovação, ela aparecerá aqui.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {pending.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-status-warning">
              {pending.length} pendente{pending.length !== 1 ? 's' : ''}
            </p>
            {pending.map(a => {
              const stageName = a.stageId ? stages.find(s => s.id === a.stageId)?.name : null;
              const currentStage = a.stageId ? stages.find(s => s.id === a.stageId) : null;
              const nextStage = currentStage
                ? stages.find(s => s.order === currentStage.order + 1)
                : null;
              const checklistCount = currentStage?.checklist?.length ?? 0;
              const checklistDone = currentStage?.checklist?.filter(c => c.completed).length ?? 0;
              const isJustResolved = justResolved === a.id;
              return (
                <div
                  key={a.id}
                  className={cn(
                    'panel p-4 border-l-4 border-l-status-warning transition-all duration-500',
                    isJustResolved && 'opacity-40 scale-[0.98]'
                  )}
                >
                  {isJustResolved ? (
                    <div className="flex items-center justify-center py-4 gap-2">
                      <CheckCircle2 className="h-5 w-5 text-status-success" />
                      <span className="text-sm font-medium text-status-success">Resposta registrada</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-[14px] font-semibold text-foreground mb-1">{a.title}</p>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-4">
                        {stageName && <span>{stageName} ·</span>}
                        <span>{format(new Date(a.createdAt), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}</span>
                      </div>

                      <div className="space-y-3 mb-4 rounded-[6px] border border-border/60 bg-muted/30 p-3">
                        <ContextRow
                          icon={FileText}
                          label="O que você está aprovando"
                          value={a.description?.trim() || `Confirmação de "${a.title}".`}
                        />
                        <ContextRow
                          icon={Sparkles}
                          label="Por que isso importa"
                          value={
                            nextStage
                              ? `Sua decisão libera a próxima etapa: ${nextStage.name}.`
                              : currentStage
                                ? `Confirma o avanço da etapa ${currentStage.name} e mantém o cronograma.`
                                : 'Mantém o cronograma da obra em movimento e evita retrabalho.'
                          }
                        />
                        <ContextRow
                          icon={a.photoUrls.length > 0 ? Camera : ListChecks}
                          label="Evidências"
                          value={
                            [
                              a.photoUrls.length > 0 ? `${a.photoUrls.length} foto${a.photoUrls.length > 1 ? 's' : ''} anexada${a.photoUrls.length > 1 ? 's' : ''}` : null,
                              checklistCount > 0 ? `Checklist ${checklistDone}/${checklistCount} concluído` : null,
                              currentStage ? 'Documentos visíveis na etapa' : null,
                            ].filter(Boolean).join(' · ') || 'Sem anexos. Solicite mais detalhes se precisar.'
                          }
                        />
                        <ContextRow
                          icon={ArrowRight}
                          label="Depois da aprovação"
                          value={
                            nextStage
                              ? `A equipe inicia: ${nextStage.name}.`
                              : 'A equipe avança para a validação final do projeto.'
                          }
                        />
                        {a.photoUrls.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {a.photoUrls.map((url, i) => (
                              <img key={i} src={url} alt="" className="h-16 w-16 rounded-md object-cover border border-border/60" />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => { setRespondingTo(a); setResponseAction('approved'); }} className="gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Aprovar
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => { setRespondingTo(a); setResponseAction('rejected'); }} className="gap-1.5 text-destructive hover:text-destructive">
                          <XCircle className="h-3.5 w-3.5" /> Rejeitar
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {resolved.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mt-4">Histórico de decisões</p>
            {resolved.map(a => {
              const config = statusConfig[a.status];
              const Icon = config.icon;
              const currentStage = a.stageId ? stages.find(s => s.id === a.stageId) : null;
              const stageName = currentStage?.name ?? '—';
              const nextStage = currentStage
                ? stages.find(s => s.order === currentStage.order + 1)
                : null;
              const decisionLabel = a.status === 'approved' ? 'Aprovado' : 'Rejeitado';
              const decisionTone = a.status === 'approved' ? 'text-status-success' : 'text-destructive';
              const respondedDate = a.respondedAt
                ? format(new Date(a.respondedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                : '—';
              return (
                <div key={a.id} className="panel p-0 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5 bg-muted/30">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                        Recibo de decisão
                      </p>
                    </div>
                    <div className={cn('flex items-center gap-1.5 text-[11px] font-semibold', decisionTone)}>
                      <Icon className="h-3.5 w-3.5" />
                      {config.label}
                    </div>
                  </div>
                  <div className="p-4 space-y-2.5">
                    <ReceiptRow label="Marco" value={a.title} />
                    <ReceiptRow label="Etapa" value={stageName} />
                    <ReceiptRow label="Decisão" value={decisionLabel} valueClass={cn('font-semibold', decisionTone)} />
                    <ReceiptRow label="Responsável" value="Cliente" />
                    <ReceiptRow label="Data" value={respondedDate} mono />
                    <ReceiptRow
                      label="Próxima etapa"
                      value={
                        a.status === 'approved'
                          ? (nextStage?.name ?? 'Validação final do projeto')
                          : 'Aguardando novo envio da equipe'
                      }
                    />
                    {a.responseNote && (
                      <div className="pt-2 mt-1 border-t border-border/50">
                        <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground/60 mb-1">
                          Comentário
                        </p>
                        <p className="text-[12px] text-foreground leading-snug">"{a.responseNote}"</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Response dialog */}
      <Dialog open={!!respondingTo} onOpenChange={(o) => { if (!o) setRespondingTo(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {responseAction === 'approved' ? 'Confirmar Aprovação' : 'Confirmar Rejeição'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-foreground">{respondingTo?.title}</p>
            {respondingTo?.description && (
              <p className="text-xs text-muted-foreground">{respondingTo.description}</p>
            )}
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">Comentário (opcional)</p>
              <Textarea
                value={responseNote}
                onChange={e => setResponseNote(e.target.value)}
                placeholder={responseAction === 'approved' ? 'Pode seguir conforme proposto...' : 'Motivo da rejeição...'}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="mt-4 pt-2 border-t border-border/40 sm:border-0 sm:pt-0 sm:mt-0 flex flex-col sm:flex-row gap-2">
            <Button variant="ghost" className="w-full sm:w-auto rounded-full h-14 sm:h-12" onClick={() => setRespondingTo(null)}>Cancelar</Button>
            {responseAction === 'approved' ? (
              <div className="w-full sm:w-[260px]">
                <SwipeToApprove 
                  onApprove={handleRespond} 
                  isLoading={respondMutation.isPending} 
                />
              </div>
            ) : (
              <Button
                onClick={handleRespond}
                disabled={respondMutation.isPending}
                className="w-full sm:w-auto rounded-full h-14 sm:h-12 px-8 font-bold shadow-sm"
                variant="destructive"
              >
                Confirmar Rejeição
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ContextRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0 mt-[3px]" />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground/60">{label}</p>
        <p className="text-[12px] text-foreground leading-snug">{value}</p>
      </div>
    </div>
  );
}

function ReceiptRow({ label, value, mono, valueClass }: { label: string; value: string; mono?: boolean; valueClass?: string }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 items-baseline">
      <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-muted-foreground/60">{label}</p>
      <p className={cn('text-[12px] text-foreground leading-snug', mono && 'font-mono-data', valueClass)}>{value}</p>
    </div>
  );
}
