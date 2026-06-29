import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAddProject } from '@/hooks/mutations';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const schema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(120),
  cep: z.string().max(9).optional().default(''),
  address: z.string().max(200).optional().default(''),
  description: z.string().max(500).optional().default(''),
  deadline: z.string().min(1, 'Prazo é obrigatório'),
});

type FormValues = z.infer<typeof schema>;

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  onCreated?: (projectId: string) => void;
}

export function CreateProjectDialog({ open, onOpenChange, clientId, onCreated }: CreateProjectDialogProps) {
  const { toast } = useToast();
  const addProjectMutation = useAddProject();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', cep: '', address: '', description: '', deadline: '' },
  });

  const handleOpenChange = (v: boolean) => {
    if (!v) form.reset();
    onOpenChange(v);
  };

  const onSubmit = (values: FormValues) => {
    addProjectMutation.mutate({
      name: values.name,
      clientId,
      description: values.description ?? '',
      address: values.address ?? '',
      startDate: new Date().toISOString().slice(0, 10),
      deadline: values.deadline,
      budget: 0,
      status: 'active',
    }, {
      onSuccess: () => {
        toast({ title: 'Obra criada', description: `"${values.name}" foi adicionada com sucesso.` });
        form.reset();
        onOpenChange(false);
        onCreated?.('');
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Obra</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Nome da obra *</FormLabel>
                <FormControl><Input placeholder="Ex: Ed. Aurora Tower" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem>
                <FormLabel>Endereço</FormLabel>
                <FormControl><Input placeholder="Rua, número, bairro, cidade" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Descrição</FormLabel>
                <FormControl><Textarea placeholder="Descrição breve da obra" rows={2} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="deadline" render={({ field }) => (
              <FormItem>
                <FormLabel>Prazo *</FormLabel>
                <FormControl><Input type="date" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancelar</Button>
              <Button type="submit" disabled={addProjectMutation.isPending}>
                {addProjectMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                {addProjectMutation.isPending ? 'Criando...' : 'Criar Obra'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
