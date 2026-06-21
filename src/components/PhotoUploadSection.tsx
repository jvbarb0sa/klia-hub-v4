import { useState, useRef } from 'react';
import { useProjectPhotos } from '@/hooks/useProjectPhotos';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getProjectStages } from '@/stores/projectStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { Camera, Image as ImageIcon, Upload, X } from 'lucide-react';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { addPhotoToOfflineQueue } from '@/lib/offlineQueue';
import { useOfflineQueue } from '@/hooks/useOfflineQueue';

interface PhotoUploadSectionProps {
  projectId: string;
}

export function PhotoUploadSection({ projectId }: PhotoUploadSectionProps) {
  const { data: photos, isLoading } = useProjectPhotos(projectId);
  const stages = getProjectStages(projectId);
  const qc = useQueryClient();
  const { pendingCount } = useOfflineQueue();

  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [stageId, setStageId] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      if (!navigator.onLine) {
        for (const file of files) {
          await addPhotoToOfflineQueue({
            projectId,
            stageId: stageId || null,
            caption: caption || null,
            file,
            uploadedBy: user.id,
          });
        }
        return 'offline';
      }

      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${projectId}/${crypto.randomUUID()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('project-photos')
          .upload(path, file, { upsert: true });
        if (uploadErr) throw uploadErr;

        const { data: urlData } = supabase.storage
          .from('project-photos')
          .getPublicUrl(path);

        const { error } = await supabase.from('project_photos').insert({
          project_id: projectId,
          stage_id: stageId || null,
          url: urlData.publicUrl,
          caption: caption || null,
          uploaded_by: user.id,
        });
        if (error) throw error;
      }
      return 'online';
    },
    onSuccess: (status) => {
      if (status === 'offline') {
        toast.info(`${files.length} foto(s) salva(s) no dispositivo. Serão enviadas quando a rede voltar.`);
      } else {
        qc.invalidateQueries({ queryKey: ['project_photos', projectId] });
        toast.success(`${files.length} foto(s) enviada(s)`);
      }
      resetForm();
    },
    onError: () => toast.error('Erro ao enviar fotos'),
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
    setPreviews(selected.map(f => URL.createObjectURL(f)));
  }

  function resetForm() {
    setFiles([]);
    setPreviews([]);
    setCaption('');
    setStageId('');
    setOpen(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Fotos da Obra</h3>
          <div className="flex items-center gap-2 mt-0.5">
            <p className="text-xs text-muted-foreground">{photos?.length || 0} fotos registradas</p>
            {pendingCount > 0 && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 animate-pulse">
                {pendingCount} offline pendente
              </span>
            )}
          </div>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Camera className="h-4 w-4 mr-1.5" /> Enviar Fotos
        </Button>
      </div>

      {/* Recent photos preview grid */}
      {photos && photos.length > 0 && (
        <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
          {photos.slice(0, 12).map(photo => (
            <div key={photo.id} className="aspect-square rounded-md overflow-hidden bg-muted">
              <OptimizedImage src={photo.url} alt={photo.caption || ''} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )}

      {/* UploadSimple dialog */}
      <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); setOpen(o); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Enviar Fotos da Obra</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" className="hidden" accept="image/*" multiple onChange={handleFileChange} />
              {previews.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {previews.map((src, i) => (
                    <OptimizedImage key={i} src={src} alt="" className="h-20 w-full object-cover rounded-md" />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <ImageIcon className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Clique para selecionar fotos</span>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Etapa (opcional)</Label>
              <Select value={stageId} onValueChange={setStageId}>
                <SelectTrigger><SelectValue placeholder="Selecione a etapa" /></SelectTrigger>
                <SelectContent>
                  {stages.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Legenda (opcional)</Label>
              <Textarea value={caption} onChange={e => setCaption(e.target.value)} placeholder="Descreva o que aparece na foto..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancelar</Button>
            <Button onClick={() => uploadMutation.mutate()} disabled={files.length === 0 || uploadMutation.isPending}>
              {uploadMutation.isPending ? 'Enviando...' : `Enviar ${files.length} foto(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
