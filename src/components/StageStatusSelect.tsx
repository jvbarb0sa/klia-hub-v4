import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useUpdateStageStatus } from '@/hooks/useSupabaseMutations';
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

  function handleSelect(value: string) {
    const newStatus = value as StageStatus;
    if (newStatus === currentStatus) return;
    setPendingStatus(newStatus);
  }

  function handleConfirm() {
    if (!pendingStatus) return;
    updateStatus.mutate({ stageId, status: pendingStatus });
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
            <AlertDialogTitle>Confirmar alteração de status</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja alterar o status de <strong>{statusLabels[currentStatus]}</strong> para{' '}
              <strong>{pendingStatus ? statusLabels[pendingStatus] : ''}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
