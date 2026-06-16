import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { getStoreProjects, getStoreStages } from '@/stores/projectStore';
import { getStoreClients } from '@/stores/clientStore';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Loader2 } from 'lucide-react';

function getAllProjectsWithProgress() {
  const projects = getStoreProjects();
  const stages = getStoreStages();
  return projects.map(p => {
    const projectStages = stages.filter(s => s.projectId === p.id);
    const progress = projectStages.length > 0
      ? Math.round(projectStages.reduce((sum, s) => sum + s.progress, 0) / projectStages.length)
      : 0;
    return { ...p, progress };
  });
}

/* ── Step indicator ── */
function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
            i === current ? 'w-8 bg-primary' : i < current ? 'w-3 bg-primary/40' : 'w-3 bg-muted'
          }`}
        />
      ))}
    </div>
  );
}

const statusLabels: Record<string, string> = {
  active: 'Ativo',
  risk: 'Em risco',
  cooling: 'Esfriando',
  completed: 'Concluído',
  paused: 'Pausado',
  lost: 'Perdido',
};

export default function InternalOnboarding() {
  const { user, profile, refreshProfile } = useAuth();
  const storageKey = `internal-onboarding-done-${user?.id ?? 'unknown'}`;

  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [animating, setAnimating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    if (localStorage.getItem(storageKey)) return;
    // Check DB flag first - durable across browsers/devices
    if ((profile as any)?.onboarding_completed === true) {
      localStorage.setItem(storageKey, 'true');
      return;
    }
    // Fallback: if profile already has a name filled, skip onboarding silently
    if (profile?.full_name && profile.full_name.trim().length > 0) {
      localStorage.setItem(storageKey, 'true');
      return;
    }
    setVisible(true);
  }, [user?.id, storageKey, profile]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name) setName(profile.full_name);
      if (profile.title) setRole(profile.title);
      if (profile.avatar_url) setAvatarPreview(profile.avatar_url);
    }
  }, [profile]);

  const dismiss = async () => {
    if (name.trim() && user?.id) {
      setSaving(true);
      const saveOp = async () => {
        let avatarUrl: string | undefined;
        if (avatarFile) {
          const ext = avatarFile.name.split('.').pop() || 'jpg';
          const path = `${user.id}/avatar.${ext}`;
          const { error } = await supabase.storage.from('avatars').upload(path, avatarFile, { upsert: true });
          if (!error) {
            const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
            avatarUrl = urlData.publicUrl;
          }
        }
        await supabase.from('profiles').update({
          full_name: name.trim(),
          title: role.trim(),
          onboarding_completed: true,
          ...(avatarUrl && { avatar_url: avatarUrl }),
        } as any).eq('id', user.id);
        await refreshProfile();
      };
      const timeout = new Promise<void>((resolve) => setTimeout(resolve, 3000));
      try {
        await Promise.race([saveOp(), timeout]);
      } catch {
        // ignore errors - close modal regardless
      }
      setSaving(false);
    }
    localStorage.setItem(storageKey, 'true');
    setVisible(false);
  };

  const transition = useCallback((newStep: number) => {
    if (animating) return;
    setAnimating(true);
    setTimeout(() => {
      setStep(newStep);
      requestAnimationFrame(() => setAnimating(false));
    }, 200);
  }, [animating]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  if (!visible) return null;

  const contentClass = `transition-all duration-300 ease-out ${
    animating ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
  }`;

  const projects = getAllProjectsWithProgress();
  const clients = getStoreClients();
  const firstName = (name || profile?.full_name || '').split(' ')[0] || 'Usuário';

  return (
    <div className="fixed inset-0 z-tour flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-lg mx-4 bg-card rounded-[6px] shadow-premium-lg border border-border overflow-hidden">
        <div className={`px-10 pt-12 pb-6 ${contentClass}`}>

          {/* Step 0: Welcome */}
          {step === 0 && (
            <div>
              <p className="text-sm font-medium text-primary mb-2 tracking-wide">
                Olá, {firstName} 👋
              </p>
              <h2 className="font-display text-2xl font-semibold text-foreground tracking-tight mb-3">
                Bem-vindo ao Hub da Obra
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                Vamos configurar tudo em instantes. Você terá acesso completo a todos os projetos e ferramentas da equipe.
              </p>
            </div>
          )}

          {/* Step 1: Profile */}
          {step === 1 && (
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground tracking-tight mb-1">
                Complete seu Perfil
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Essas informações serão visíveis para a equipe.
              </p>

              <div className="w-full space-y-4 text-left">
                <div className="flex items-center gap-4 justify-center mb-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="relative h-20 w-20 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0 group border-2 border-dashed border-border hover:border-primary transition-colors"
                  >
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Camera className="h-6 w-6 text-muted-foreground" />
                    )}
                    <div className="hidden sm:flex absolute inset-0 bg-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                      <Camera className="h-5 w-5 text-background" />
                    </div>
                <div className="sm:hidden absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 bg-background border border-border shadow-sm rounded-full p-1.5 text-foreground">
                  <Camera className="h-4 w-4" />
                </div>
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onboard-name">Nome completo *</Label>
                  <Input id="onboard-name" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome completo" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="onboard-role">Cargo</Label>
                  <Input id="onboard-role" value={role} onChange={e => setRole(e.target.value)} placeholder="Ex: Engenheiro, Gerente" />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Confirm links */}
          {step === 2 && (
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground tracking-tight mb-1">
                Seus Vínculos
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Você tem acesso aos seguintes projetos.
              </p>

              <div className="w-full text-left space-y-3 max-h-[280px] overflow-y-auto pr-1">
                {clients.length > 0 && (
                  <div className="rounded-[6px] border border-border p-4 bg-muted/20">
                    <p className="text-xs text-muted-foreground mb-1">Empresa</p>
                    <p className="text-sm font-semibold text-foreground">{clients[0]?.company}</p>
                    {clients[0]?.cnpj && (
                      <p className="text-xs text-muted-foreground mt-0.5">CNPJ: {clients[0].cnpj}</p>
                    )}
                  </div>
                )}

                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[6px] border border-border p-4 bg-muted/20"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-foreground">{p.name}</p>
                      <Badge variant="outline" className="text-xs">
                        {statusLabels[p.status] ?? p.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <Progress value={p.progress} className="h-1.5 flex-1" />
                      <span className="text-xs text-muted-foreground font-mono-data w-8 text-right">{p.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-10 pb-8 flex flex-col items-center gap-5">
          <StepDots current={step} total={3} />

          <div className="flex items-center gap-3 w-full">
            {step > 0 && (
              <Button variant="outline" size="sm" onClick={() => transition(step - 1)} className="gap-1.5" disabled={animating || saving}>
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </Button>
            )}
            <div className="flex-1" />
            {step === 0 && (
              <Button onClick={() => transition(1)} size="sm" className="gap-1.5">
                Começar
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === 1 && (
              <Button onClick={() => transition(2)} size="sm" className="gap-1.5" disabled={animating || !name.trim()}>
                Próximo
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {step === 2 && (
              <Button onClick={dismiss} size="sm" className={`gap-1.5 ${saving ? 'opacity-80 pointer-events-none' : ''}`} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {saving ? 'Salvando...' : 'Confirmar e Acessar'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
