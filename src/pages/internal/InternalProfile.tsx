import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import ProfileEditDrawer from '@/components/profile/ProfileEditDrawer';
import { Activity, Bell, Camera, Clock, Lock, Mail, Settings, Globe, Monitor, Moon, Plug, Shield, LogOut, Smartphone, Sun, Trash2, User } from 'lucide-react';
import AuditTab from '@/components/compliance/AuditTab';
import IntegrationsTab from '@/components/settings/IntegrationsTab';

/* ── Static data ──────────────────────────────────────── */

const companyData = {
  name: 'KL Engenharia Elétrica LTDA',
  cnpj: '56.104.172/0001-60',
  contact: 'contato@klengenharia.com.br',
};

const sessions = [
  { id: 's1', browser: 'Chrome', device: 'Desktop', lastActive: 'Agora', icon: Monitor, current: true },
  { id: 's2', browser: 'Safari', device: 'iPhone 15', lastActive: 'Há 2 horas', icon: Smartphone, current: false },
];

/* ── Component ────────────────────────────────────────── */

export default function InternalProfile() {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const { theme, setTheme } = useTheme();

  const profileName = profile?.full_name || user?.user_metadata?.full_name || '';
  const profileTitle = profile?.title || user?.user_metadata?.title || '';
  const profileAvatar = profile?.avatar_url || null;
  const profileEmail = user?.email || '';
  const profilePhone = profile?.phone || '';
  const initials = profileName.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '??';

  const [activeTab, setActiveTab] = useState<'account' | 'preferences' | 'security' | 'compliance' | 'integrations'>('account');
  const [editOpen, setEditOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [language, setLanguage] = useState('pt-BR');
  const [timezone, setTimezone] = useState('america-sao-paulo');
  const [dailySummary, setDailySummary] = useState(true);
  const [notifications, setNotifications] = useState({ push: true, sms: false, email: true });

  // Company logo (read-only display)
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.storage.from('company-assets').getPublicUrl('logo');
    fetch(data.publicUrl, { method: 'HEAD' }).then(res => {
      if (res.ok) setLogoUrl(data.publicUrl + '?t=' + Date.now());
    }).catch(() => {});
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) { toast({ title: 'Preencha todos os campos', variant: 'destructive' }); return; }
    if (newPassword.length < 6) { toast({ title: 'A nova senha deve ter pelo menos 6 caracteres', variant: 'destructive' }); return; }
    if (newPassword !== confirmPassword) { toast({ title: 'As senhas não coincidem', variant: 'destructive' }); return; }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) { toast({ title: 'Erro ao alterar senha', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Senha alterada com sucesso' });
    setNewPassword('');
    setConfirmPassword('');
    setPasswordDialogOpen(false);
  };

  const tabs = [
    { key: 'account' as const, label: 'Minha conta', icon: User },
    { key: 'preferences' as const, label: 'Preferências', icon: Settings },
    { key: 'security' as const, label: 'Segurança', icon: Shield },
    { key: 'compliance' as const, label: 'Compliance & Auditoria', icon: Activity },
    { key: 'integrations' as const, label: 'Integrações', icon: Plug },
  ];

  return (
    <>
      <div className="flex flex-col h-full overflow-hidden bg-background">
        <div className="flex-shrink-0 px-4 md:px-9 pt-6 md:pt-8 pb-0 border-b border-border bg-card">
          {/* Title */}
          <h1 className="text-[22px] md:text-[20px] font-semibold tracking-[-0.01em] text-foreground mb-5">Minha conta</h1>

          {/* Mobile: chip grid (sem scroll-X) — Desktop: tabs horizontais */}
          <div className="md:hidden mb-5" role="tablist" aria-label="Seções da conta">
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-[6px] border border-border bg-card">
              {tabs.map(tab => {
                const active = activeTab === tab.key;
                const isLast = tabs.length % 2 === 1 && tab.key === tabs[tabs.length - 1].key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`${isLast ? 'col-span-2' : ''} flex items-center justify-center gap-2 h-11 px-3 rounded-[6px] text-[13.5px] font-medium transition-colors ${
                      active
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 active:bg-muted'
                    }`}
                  >
                    <tab.icon className={`h-4 w-4 ${active ? '' : 'text-muted-foreground'}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden md:block">
            <div className="flex">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 h-9 px-3 text-[13px] whitespace-nowrap shrink-0 -mb-px border-b transition-colors ${
                    activeTab === tab.key
                      ? 'font-medium text-foreground border-b-foreground'
                      : 'text-muted-foreground border-b-transparent hover:text-foreground'
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-6 md:px-9 md:py-8 space-y-6 pb-24 md:pb-8">
          {/* ═══ TAB: MINHA CONTA ═══ */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              {/* Foto de perfil */}
              <SectionCard>
                <SectionRow
                  left={
                    <div>
                      <SectionTitle>Foto de perfil</SectionTitle>
                      <p className="text-muted-foreground text-[13px] mt-1">JPG ou PNG · máx. 1MB · 250×250px</p>
                    </div>
                  }
                  right={
                    <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="relative shrink-0 group cursor-pointer"
                        style={{ width: 72, height: 72 }}
                      >
                        <div className="w-full h-full overflow-hidden flex items-center justify-center rounded-[6px] border-2 border-border">
                          {profileAvatar ? (
                            <img src={profileAvatar} alt={profileName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-navy">
                              <span className="font-mono text-base font-semibold text-white">{initials}</span>
                            </div>
                          )}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-[6px] bg-foreground/30">
                          <Camera className="h-5 w-5 text-white" />
                        </div>
                      </button>
                  }
                />
              </SectionCard>

              {/* Informações pessoais */}
              <SectionCard>
                <div className="flex items-center justify-between mb-5">
                  <SectionTitle>Informações pessoais</SectionTitle>
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>Editar</Button>
                </div>
                <div className="space-y-0">
                  <InfoRow label="Nome completo" value={profileName} />
                  <InfoRow label="Telefone" value={profilePhone || '-'} />
                  <InfoRow label="E-mail" value={profileEmail} />
                  <InfoRow label="Cargo" value={profileTitle || '-'} last />
                </div>
              </SectionCard>

              {/* Empresa — faixa densa read-only */}
              <div className="flex items-center gap-2.5 flex-wrap md:flex-nowrap px-1 pt-2 text-[12px] text-muted-foreground">
                <div className="h-6 w-6 rounded-[4px] bg-muted flex items-center justify-center border border-border overflow-hidden shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[9px] font-semibold text-muted-foreground">KL</span>
                  )}
                </div>
                <span className="text-foreground font-medium truncate">{companyData.name}</span>
                <span className="text-border hidden md:inline">·</span>
                <span className="font-mono-data shrink-0">{companyData.cnpj}</span>
                <span className="text-border hidden md:inline">·</span>
                <span className="truncate min-w-0">{companyData.contact}</span>
              </div>
            </div>
          )}

          {/* ═══ TAB: PREFERÊNCIAS ═══ */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <SectionCard>
                <SectionTitle>Geral</SectionTitle>
                <p className="text-muted-foreground text-[13px] mt-1 mb-5">Configurações gerais da sua conta.</p>

                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">Resumo diário</p>
                      <p className="text-xs text-muted-foreground/70">Receba um resumo diário por email.</p>
                    </div>
                    <Switch checked={dailySummary} onCheckedChange={setDailySummary} />
                  </div>
                  <div className="h-px bg-border/50" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Globe className="h-3.5 w-3.5" />Idioma</Label>
                      <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pt-BR">Português (BR)</SelectItem>
                          <SelectItem value="en-US" disabled>English (US)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="h-3.5 w-3.5" />Fuso horário</Label>
                      <Select value={timezone} onValueChange={setTimezone}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="america-sao-paulo">América/São Paulo (GMT-3)</SelectItem>
                          <SelectItem value="america-manaus">América/Manaus (GMT-4)</SelectItem>
                          <SelectItem value="america-fortaleza">América/Fortaleza (GMT-3)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard>
                <SectionTitle>Notificações</SectionTitle>
                <p className="text-muted-foreground text-[13px] mt-1 mb-5">Escolha como deseja ser notificado sobre atualizações, documentos e aprovações.</p>

                {([
                  { key: 'push' as const, label: 'Notificações Push', desc: 'Alertas em tempo real no navegador e dispositivo.', icon: Bell },
                  { key: 'email' as const, label: 'E-mail', desc: 'Resumos e notificações importantes por email.', icon: Mail },
                ]).map((item, i, arr) => (
                  <div key={item.key}>
                    <div className="flex items-center justify-between py-3.5">
                      <div className="flex items-center gap-3">
                        <item.icon className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{item.label}</p>
                          <p className="text-xs text-muted-foreground/70">{item.desc}</p>
                        </div>
                      </div>
                      <Switch
                        checked={notifications[item.key]}
                        onCheckedChange={checked => setNotifications(prev => ({ ...prev, [item.key]: checked }))}
                      />
                    </div>
                    {i < arr.length - 1 && <div className="h-px bg-border/50" />}
                  </div>
                ))}
              </SectionCard>

              <SectionCard>
                <div className="flex items-center justify-between">
                  <div>
                    <SectionTitle>Aparência</SectionTitle>
                    <p className="text-muted-foreground text-[13px] mt-1">Personalize o tema do sistema.</p>
                  </div>
                  <div className="inline-flex border border-border rounded-[6px] bg-card p-0.5 h-9">
                    {[
                      { value: 'light', label: 'Claro', icon: Sun },
                      { value: 'dark', label: 'Escuro', icon: Moon },
                      { value: 'system', label: 'Sistema', icon: Monitor },
                    ].map(opt => {
                      const active = theme === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => setTheme(opt.value)}
                          className={`flex items-center gap-1.5 px-3 h-full rounded-[5px] text-[12px] transition-colors ${
                            active ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <opt.icon className="h-3.5 w-3.5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SectionCard>

              <div className="flex justify-end">
                <Button onClick={() => toast({ title: 'Preferências salvas' })}>Salvar preferências</Button>
              </div>
            </div>
          )}

          {/* ═══ TAB: SEGURANÇA ═══ */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <SectionCard>
                <SectionTitle>Acesso</SectionTitle>
                <p className="text-muted-foreground text-[13px] mt-1 mb-5">Gerencie suas credenciais de acesso.</p>

                <div className="flex items-center justify-between gap-3 rounded-[6px] border border-border bg-muted/30 px-3.5 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-[6px] border border-border bg-card flex items-center justify-center shrink-0">
                      <Lock className="h-4 w-4 text-foreground/70" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-foreground leading-tight">Senha</p>
                      <p className="text-[12px] text-muted-foreground mt-0.5">Última alteração: nunca</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="shrink-0" onClick={() => setPasswordDialogOpen(true)}>Alterar</Button>
                </div>
              </SectionCard>

              <SectionCard>
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div>
                    <SectionTitle>Dispositivos conectados</SectionTitle>
                    <p className="text-muted-foreground text-[13px] mt-1">{sessions.length} {sessions.length === 1 ? 'sessão ativa' : 'sessões ativas'} na sua conta.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {sessions.map(s => (
                    <div
                      key={s.id}
                      className="flex items-center gap-3 rounded-[6px] border border-border bg-muted/30 px-3.5 py-3"
                    >
                      <div className="h-9 w-9 rounded-[6px] border border-border bg-card flex items-center justify-center shrink-0">
                        <s.icon className="h-4 w-4 text-foreground/70" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="text-[13.5px] font-medium text-foreground leading-tight truncate">{s.browser} · {s.device}</p>
                          {s.current && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[10.5px] font-medium uppercase tracking-wide shrink-0">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Atual
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-muted-foreground mt-0.5">{s.current ? 'Sessão em uso agora' : `Ativa ${s.lastActive.toLowerCase()}`}</p>
                      </div>
                      {!s.current && (
                        <button
                          onClick={() => toast({ title: 'Sessão encerrada' })}
                          aria-label="Encerrar sessão"
                          className="h-9 w-9 rounded-[6px] border border-border bg-card hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive text-muted-foreground transition-colors flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {sessions.filter(s => !s.current).length > 0 && (
                  <div className="pt-4 mt-4 border-t border-border/50">
                    <button
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] text-[13px] font-medium text-destructive hover:bg-destructive/10 transition-colors"
                      onClick={() => toast({ title: 'Todas as sessões foram encerradas' })}
                    >
                      <LogOut className="h-3.5 w-3.5" />Encerrar outras sessões
                    </button>
                  </div>
                )}
              </SectionCard>
            </div>
          )}

          {/* ═══ TAB: COMPLIANCE ═══ */}
          {activeTab === 'compliance' && <AuditTab />}

          {/* ═══ TAB: INTEGRAÇÕES ═══ */}
          {activeTab === 'integrations' && <IntegrationsTab />}
        </div>
      </div>

      {/* Password Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="sm:max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Alterar senha</DialogTitle>
            <DialogDescription>Defina uma nova senha para sua conta.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-pw" className="text-xs">Nova senha</Label>
              <Input id="new-pw" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-pw" className="text-xs">Confirmar senha</Label>
              <Input id="confirm-pw" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••" />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setPasswordDialogOpen(false)}>Cancelar</Button>
              <Button type="submit">Salvar senha</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ProfileEditDrawer open={editOpen} onOpenChange={setEditOpen} storageBucket="avatars" />
    </>
  );
}

/* ── Sub-components ───────────────────────────────────── */

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-[6px] p-5 md:p-6">
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-base font-semibold text-foreground">{children}</p>;
}

function SectionRow({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex-1">{left}</div>
      <div className="shrink-0">{right}</div>
    </div>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-3 ${last ? '' : 'border-b border-border/50'}`}>
      <span className="text-[13px] font-medium text-muted-foreground shrink-0">{label}</span>
      <span className="text-sm font-medium text-foreground text-right truncate min-w-0">{value}</span>
    </div>
  );
}
