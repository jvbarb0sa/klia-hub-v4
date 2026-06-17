import { useState } from 'react';
import { useAddCall } from '@/hooks/useSupabaseMutations';
import { AttendeeSelector } from '@/components/AttendeeSelector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle } from '@/components/ui/responsive-modal';
import { useToast } from '@/hooks/use-toast';
import { PhoneCall } from 'lucide-react';

interface ProjectCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

export function ProjectCallDialog({ open, onOpenChange, projectId }: ProjectCallDialogProps) {
  const { toast } = useToast();
  const addCallMutation = useAddCall();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [attendees, setAttendees] = useState<string[]>([]);

  const reset = () => { setTitle(''); setDate(''); setTime('10:00'); setNotes(''); setAttendees([]); };

  const handleSubmit = () => {
    if (!title || !date) {
      toast({ title: 'Preencha os campos obrigatórios', description: 'Título e data são obrigatórios.', variant: 'destructive' });
      return;
    }
    addCallMutation.mutate({
      projectId,
      title,
      date: `${date}T${time}:00`,
      notes: notes || undefined,
      attendees,
    });
    toast({ title: 'Chamada solicitada', description: `"${title}" agendada com sucesso.` });
    reset();
    onOpenChange(false);
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="sm:max-w-md p-6 border-border/60 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] rounded-[24px]">
        <ResponsiveModalHeader className="mb-2">
          <ResponsiveModalTitle className="text-[20px] font-bold tracking-tight flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-primary" /> Solicitar Chamada
          </ResponsiveModalTitle>
        </ResponsiveModalHeader>
        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-[12px] font-semibold text-foreground/80 uppercase tracking-wider pl-1">Título *</Label>
            <Input className="h-12 sm:h-10 rounded-[12px] bg-accent/20 border-border/50 text-[15px] sm:text-[14px]" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Dúvida sobre acabamento" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[12px] font-semibold text-foreground/80 uppercase tracking-wider pl-1">Data *</Label>
              <Input className="h-12 sm:h-10 rounded-[12px] bg-accent/20 border-border/50 text-[15px] sm:text-[14px]" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label className="text-[12px] font-semibold text-foreground/80 uppercase tracking-wider pl-1">Horário</Label>
              <Input className="h-12 sm:h-10 rounded-[12px] bg-accent/20 border-border/50 text-[15px] sm:text-[14px]" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[12px] font-semibold text-foreground/80 uppercase tracking-wider pl-1">Pauta / Notas</Label>
            <Textarea className="resize-none rounded-[16px] bg-accent/20 border-border/50 text-[15px] sm:text-[14px] p-3" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tópicos a discutir..." rows={3} />
          </div>
          <div className="space-y-2">
            <Label className="text-[12px] font-semibold text-foreground/80 uppercase tracking-wider pl-1">Participantes</Label>
            <AttendeeSelector selected={attendees} onChange={setAttendees} />
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-6 sm:pt-4 border-t border-border/40 sm:border-0 mt-6 sm:mt-4">
          <Button variant="outline" className="w-full sm:w-auto rounded-full h-12 sm:h-10 text-[15px] sm:text-[14px] font-semibold border-border/60 hover:bg-accent/40" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} className="w-full sm:w-auto rounded-full h-12 sm:h-10 text-[15px] sm:text-[14px] font-bold shadow-sm">Agendar Chamada</Button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
