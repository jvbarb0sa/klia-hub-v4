import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { getTeamMembers } from '@/stores/teamStore';
import { useUpdateStage, useDeleteStage } from '@/hooks/mutations';
import type { Stage } from '@/types';
import { Trash2 } from 'lucide-react';

interface Props {
  stage: Stage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditStageDialog({ stage, open, onOpenChange }: Props) {
  const [name, setName] = useState(stage.name);
  const [leaderId, setLeaderId] = useState(stage.leaderId);
  const [startDate, setStartDate] = useState(stage.startDate);
  const [endDate, setEndDate] = useState(stage.endDate);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  const teamMembers = getTeamMembers();
  const updateStageMutation = useUpdateStage();
  const deleteStageMutation = useDeleteStage();

  function handleSave() {
    if (!name || !leaderId || !startDate || !endDate) return;
    updateStageMutation.mutate(
      { id: stage.id, name, leaderId, startDate, endDate },
      { onSuccess: () => onOpenChange(false) }
    );
  }

  function handleDelete() {
    deleteStageMutation.mutate(stage.id, {
      onSuccess: () => {
        setDeleteOpen(false);
        onOpenChange(false);
      },
    });
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Etapa</DialogTitle>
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
                    <div className="px-3 py-2 text-xs text-muted-foreground">Nenhum membro disponível.</div>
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
          <DialogFooter className="flex !justify-between">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => { setDeleteConfirmName(''); setDeleteOpen(true); }}
            >
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button
                onClick={handleSave}
                disabled={!name || !leaderId || !startDate || !endDate || updateStageMutation.isPending}
              >
                {updateStageMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir etapa</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é irreversível. Todos os itens do checklist serão removidos.
              <br /><br />
              Digite <strong className="text-foreground">{stage.name}</strong> para confirmar:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={deleteConfirmName}
            onChange={(e) => setDeleteConfirmName(e.target.value)}
            placeholder="Digite o nome da etapa"
          />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmName('')}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteStageMutation.isPending || deleteConfirmName !== stage.name}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteStageMutation.isPending ? 'Excluindo...' : 'Excluir permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
