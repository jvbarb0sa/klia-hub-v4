import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useUpdateStageStatus } from '@/hooks/mutations';
import { toast } from 'sonner';
import type { StageStatus } from '@/types';

const statusLabels: Record<StageStatus, string> = {
  pending: 'Pendente',
  in_progress: 'Em Andamento',
  completed: 'Concluído',
  blocked: 'Bloqueado',
};

interface StageStatusSelectProps {
  stageId: string;
  currentStatus: StageStatus;
  className?: string;
}

export function StageStatusSelect({ stageId, currentStatus, className }: StageStatusSelectProps) {
  const [pendingStatus, setPendingStatus] = useState<StageStatus | null>(null);
  const updateStatus = useUpdateStageStatus();

  function applyStatusUpdate(newStatus: StageStatus, previousStatus: StageStatus) {
    updateStatus.mutate({ stageId, status: newStatus });
    toast.info(`Status alterado para ${statusLabels[newStatus]}`, {
      action: {
        label: 'Desfazer',
        onClick: () => {
          updateStatus.mutate({ stageId, status: previousStatus });
          toast.success(`Alteração desfeita. Status mantido como ${statusLabels[previousStatus]}.`);
        },
      },
    });
  }

  function handleSelect(value: string) {
    const newStatus = value as StageStatus;
    if (newStatus === currentStatus) return;

    // Ações de bloqueio exigem confirmação explícita do impacto na operação
    if (newStatus === 'blocked') {
      setPendingStatus(newStatus);
      return;
    }

    // Demais alterações de status aplicam otimista com ação Desfazer (Undo)
    applyStatusUpdate(newStatus, currentStatus);
  }

  function handleConfirmBlocked() {
    if (!pendingStatus) return;
    applyStatusUpdate(pendingStatus, currentStatus);
    setPendingStatus(null);
  }

  return (
    <div className={className} onClick={(e) => e.stopPropagation()}>
      <Select value={currentStatus} onValueChange={handleSelect}>
        <SelectTrigger className="h-10 sm:h-7 w-[130px] text-xs border-0 bg-transparent hover:bg-accent/40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="pending">Pendente</SelectItem>
          <SelectItem value="in_progress">Em Andamento</SelectItem>
          <SelectItem value="completed">Concluído</SelectItem>
          <SelectItem value="blocked">Bloqueado</SelectItem>
        </SelectContent>
      </Select>

      <AlertDialog open={!!pendingStatus} onOpenChange={(open) => !open && setPendingStatus(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Bloqueio de Etapa</AlertDialogTitle>
            <AlertDialogDescription>
              Marcar esta etapa como <strong>BLOQUEADA</strong> notificará a equipe de engenharia e sinalizará interrupção no cronograma operacional da obra.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleConfirmBlocked}>
              Confirmar Bloqueio
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
