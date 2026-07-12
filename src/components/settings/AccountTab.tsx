import { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import ProfileEditDrawer from '@/components/profile/ProfileEditDrawer';
import BrandEditDrawer from '@/components/profile/BrandEditDrawer';
import AccessLevelCard from '@/components/settings/AccessLevelCard';
import { motion } from 'framer-motion';

const companyData = {
  name: 'KL Engenharia Elétrica LTDA',
  cnpj: '56.104.172/0001-60',
  contact: 'contato@klengenharia.com.br',
};

export default function AccountTab() {
  const { user, profile } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [brandEditOpen, setBrandEditOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const profileName = profile?.full_name || user?.user_metadata?.full_name || '';
  const profileTitle = profile?.title || user?.user_metadata?.title || '';
  const profileAvatar = profile?.avatar_url || null;
  const profileEmail = user?.email || '';
  const profilePhone = profile?.phone || '';
  const initials = profileName.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '??';

  const fetchLogo = () => {
    const { data } = supabase.storage.from('company-assets').getPublicUrl('logo');
    fetch(data.publicUrl, { method: 'HEAD' }).then(res => {
      if (res.ok) setLogoUrl(data.publicUrl + '?t=' + Date.now());
    }).catch(() => {});
  };

  useEffect(() => {
    fetchLogo();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <AccessLevelCard />

      <div className="bg-card border border-border rounded-[8px] p-5 md:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-base font-semibold text-foreground">Foto de perfil</p>
            <p className="text-muted-foreground text-[13px] mt-1">JPG, GIF ou PNG. Tamanho máximo de 1MB.</p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="relative shrink-0 group cursor-pointer ring-offset-background transition-all hover:ring-2 hover:ring-primary/20 hover:ring-offset-2 rounded-[8px]"
              style={{ width: 72, height: 72 }}
            >
              <div className="w-full h-full overflow-hidden flex items-center justify-center rounded-[8px] border border-border/60 bg-muted">
                {profileAvatar ? (
                  <img src={profileAvatar} alt={profileName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/10">
                    <span className="font-mono text-base font-semibold text-primary">{initials}</span>
                  </div>
                )}
              </div>
              <div className="hidden sm:flex absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-[8px] bg-background/60 backdrop-blur-[2px]">
                <Camera className="h-5 w-5 text-foreground drop-shadow-sm" />
              </div>
                <div className="sm:hidden absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 bg-background border border-border shadow-sm rounded-full p-1.5 text-foreground">
                  <Camera className="h-4 w-4" />
                </div>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-[8px] p-5 md:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-base font-semibold text-foreground">Informações pessoais</p>
            <p className="text-muted-foreground text-[13px] mt-1">Atualize seus dados pessoais e como eles aparecem.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>Editar dados</Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Nome completo</span>
            <p className="text-sm font-medium text-foreground">{profileName || '-'}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">E-mail</span>
            <p className="text-sm font-medium text-foreground">{profileEmail || '-'}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Telefone</span>
            <p className="text-sm font-medium text-foreground">{profilePhone || '-'}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Cargo</span>
            <p className="text-sm font-medium text-foreground">{profileTitle || '-'}</p>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-[8px] p-5 md:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-base font-semibold text-foreground">Empresa / Workspace</p>
            <p className="text-muted-foreground text-[13px] mt-1">Sua conta está vinculada a este workspace.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setBrandEditOpen(true)}>Gerenciar Marca</Button>
        </div>
        <div className="flex items-center gap-4 p-4 rounded-[8px] bg-muted/30 border border-border/50">
          <div className="h-12 w-12 rounded-[6px] bg-background border border-border flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            {logoUrl ? (
              <img src={logoUrl} alt="" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="text-xs font-bold text-foreground">KL</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-foreground">{companyData.name}</p>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
              <span className="font-mono">{companyData.cnpj}</span>
              <span>·</span>
              <span>{companyData.contact}</span>
            </p>
          </div>
        </div>
      </div>

      <ProfileEditDrawer open={editOpen} onOpenChange={setEditOpen} storageBucket="avatars" />
      <BrandEditDrawer 
        open={brandEditOpen} 
        onOpenChange={setBrandEditOpen} 
        currentLogoUrl={logoUrl}
        companyName={companyData.name}
        onLogoUpdated={fetchLogo}
      />
    </motion.div>
  );
}
