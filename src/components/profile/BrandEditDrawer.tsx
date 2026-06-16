import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Camera, Loader2 } from 'lucide-react';

interface BrandEditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentLogoUrl: string | null;
  companyName: string;
  onLogoUpdated: () => void;
}

export default function BrandEditDrawer({ open, onOpenChange, currentLogoUrl, companyName, onLogoUpdated }: BrandEditDrawerProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setEditAvatarPreview(null);
      setEditAvatarFile(null);
    }
    onOpenChange(isOpen);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditAvatarFile(file);
      setEditAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editAvatarFile) {
      toast({ title: 'Nenhuma nova logo selecionada', description: 'Por favor, selecione uma imagem.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      // The path we want is simply 'logo' because the AccountTab hardcodes fetching 'logo'
      // AccountTab: supabase.storage.from('company-assets').getPublicUrl('logo');
      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload('logo', editAvatarFile, { upsert: true, cacheControl: '0' });

      if (uploadError) throw uploadError;

      onLogoUpdated();
      onOpenChange(false);
      toast({ title: 'Marca atualizada com sucesso!' });
    } catch (err: any) {
      toast({ title: 'Erro ao atualizar a marca', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const currentPreview = editAvatarPreview ?? currentLogoUrl;

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-md overflow-y-auto rounded-[6px]">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-[15px] font-semibold">Gerenciar Marca</DialogTitle>
          <DialogDescription className="text-xs">
            Atualize o logotipo institucional da {companyName}. Esta imagem será exibida para todos os usuários do Workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Logo Upload */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative h-24 w-24 rounded-lg bg-background flex items-center justify-center overflow-hidden shrink-0 group ring-1 ring-border hover:ring-primary transition-all p-2"
            >
              {currentPreview ? (
                <img src={currentPreview} alt="Logo Preview" className="h-full w-full object-contain" />
              ) : (
                <span className="font-mono text-xl font-bold text-foreground">KL</span>
              )}
              <div className="hidden sm:flex absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg backdrop-blur-[2px]">
                <Camera className="h-5 w-5 text-foreground drop-shadow-md" />
              </div>
                <div className="sm:hidden absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 bg-background border border-border shadow-sm rounded-full p-1.5 text-foreground">
                  <Camera className="h-4 w-4" />
                </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/png, image/jpeg, image/svg+xml" className="hidden" onChange={handleAvatarChange} />
            <p className="text-xs text-muted-foreground">Clique para fazer o upload de uma nova imagem (PNG, JPG, SVG)</p>
          </div>

          <div className="space-y-4 pt-4 border-t border-border">
            {/* Informative fields */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">Nome do Workspace</Label>
              <Input value={companyName} disabled className="opacity-50" />
              <p className="text-[11px] text-muted-foreground/70">Alteração do nome do Workspace apenas via suporte</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" className={`flex-1 gap-1.5 ${saving ? 'opacity-80 pointer-events-none' : ''}`} disabled={saving || !editAvatarFile}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
