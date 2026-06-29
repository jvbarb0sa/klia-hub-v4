import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useUpdateCostStatus } from '@/hooks/mutations';
import type { CostStatus } from '@/types';

const statusLabels: Record<CostStatus, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  paid: 'Pago',
};

interface CostStatusSelectProps {
  costId: string;
  currentStatus: CostStatus;
  className?: string;
  triggerClassName?: string;
}

export function CostStatusSelect({ costId, currentStatus, className, triggerClassName }: CostStatusSelectProps) {
  const [pendingStatus, setPendingStatus] = useState<CostStatus | null>(null);
  const updateStatus = useUpdateCostStatus();

  function handleSelect(value: string) {
    const newStatus = value as CostStatus;
    if (newStatus === currentStatus) return;
    setPendingStatus(newStatus);
  }

  function handleConfirm() {
    if (!pendingStatus) return;
    updateStatus.mutate({ costId, status: pendingStatus });
    setPendingStatus(null);
  }

  return (
    <div className={className}>
      <Select value={currentStatus} onValueChange={handleSelect}>
        <SelectTrigger className={triggerClassName ?? "h-8 w-[120px] text-xs border-0 bg-transparent hover:bg-accent/40"}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="pending">Pendente</SelectItem>
          <SelectItem value="approved">Aprovado</SelectItem>
          <SelectItem value="paid">Pago</SelectItem>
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
