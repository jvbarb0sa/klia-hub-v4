import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useDeleteProject } from '@/hooks/mutations';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import type { Project } from '@/types';

interface Props {
  project: Project | null;
  onClose: () => void;
}

export function DeleteProjectDialog({ project, onClose }: Props) {
  const { toast } = useToast();
  const deleteMutation = useDeleteProject();
  const [confirmName, setConfirmName] = useState('');

  const handleDelete = () => {
    if (!project) return;
    deleteMutation.mutate(project.id, {
      onSuccess: () => {
        toast({ title: 'Projeto excluído', description: `"${project.name}" foi removido.` });
        onClose();
      },
    });
  };

  return (
    <AlertDialog open={!!project} onOpenChange={open => { if (!open) { setConfirmName(''); onClose(); } }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir projeto?</AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <span className="block">Esta ação não pode ser desfeita. Todos os dados associados serão removidos permanentemente.</span>
            <span className="block text-sm">Para confirmar, digite <span className="font-semibold text-foreground">"{project?.name}"</span> abaixo:</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          value={confirmName}
          onChange={e => setConfirmName(e.target.value)}
          placeholder="Digite o nome do projeto"
          className="mt-1"
          autoFocus
        />
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setConfirmName('')}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleteMutation.isPending || confirmName !== project?.name}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-40"
          >
            {deleteMutation.isPending ? 'Excluindo...' : 'Excluir permanentemente'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
