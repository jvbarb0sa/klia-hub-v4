import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { Camera, Loader2 } from 'lucide-react';

interface ProfileEditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storageBucket?: string;
}

export default function ProfileEditDrawer({ open, onOpenChange, storageBucket = 'company-assets' }: ProfileEditDrawerProps) {
  const { toast } = useToast();
  const { user, profile, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileName = profile?.full_name || user?.user_metadata?.full_name || '';
  const profileTitle = profile?.title || user?.user_metadata?.title || '';
  const profilePhone = profile?.phone || '';
  const profileEmail = user?.email || '';
  const profileAvatar = profile?.avatar_url || null;

  const [editName, setEditName] = useState(profileName);
  const [editTitle, setEditTitle] = useState(profileTitle);
  const [editPhone, setEditPhone] = useState(profilePhone);
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setEditName(profileName);
      setEditTitle(profileTitle);
      setEditPhone(profilePhone);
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
    if (!editName.trim()) {
      toast({ title: 'Nome é obrigatório', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      let avatarUrl = profile?.avatar_url || null;

      if (editAvatarFile && user) {
        const ext = editAvatarFile.name.split('.').pop();
        const path = `avatars/${user.id}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(storageBucket)
          .upload(path, editAvatarFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from(storageBucket).getPublicUrl(path);
        avatarUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('profiles').update({
        full_name: editName.trim(),
        title: editTitle.trim(),
        phone: editPhone.trim(),
        avatar_url: avatarUrl,
      }).eq('id', user!.id);

      if (error) throw error;

      await refreshProfile();
      onOpenChange(false);
      toast({ title: 'Perfil atualizado com sucesso' });
    } catch (err: any) {
      toast({ title: 'Erro ao salvar perfil', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const currentPreview = editAvatarPreview ?? profileAvatar;
  const initials = editName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-md overflow-y-auto rounded-[6px]">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-[15px] font-semibold">Editar perfil</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative h-20 w-20 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0 group ring-1 ring-border hover:ring-primary transition-all"
            >
              {currentPreview ? (
                <img src={currentPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="font-mono text-lg font-semibold text-muted-foreground">{initials}</span>
              )}
              <div className="hidden sm:flex absolute inset-0 bg-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                <Camera className="h-4 w-4 text-background" />
              </div>
                <div className="sm:hidden absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 bg-background border border-border shadow-sm rounded-full p-1.5 text-foreground">
                  <Camera className="h-4 w-4" />
                </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <p className="text-xs text-muted-foreground">Clique para alterar a foto</p>
          </div>

          {/* Fields */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name" className="text-xs font-medium text-muted-foreground">Nome</Label>
              <Input id="edit-name" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Seu nome" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-title" className="text-xs font-medium text-muted-foreground">Cargo</Label>
              <Input id="edit-title" value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Seu cargo" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-email" className="text-xs font-medium text-muted-foreground">E-mail</Label>
              <Input id="edit-email" type="email" value={profileEmail} disabled className="opacity-50" />
              <p className="text-[11px] text-muted-foreground/70">O e-mail não pode ser alterado</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-phone" className="text-xs font-medium text-muted-foreground">Telefone</Label>
              <Input id="edit-phone" type="tel" value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="+55 11 99999-9999" />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" className={`flex-1 gap-1.5 ${saving ? 'opacity-80 pointer-events-none' : ''}`} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
