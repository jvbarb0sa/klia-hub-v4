import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Lock, Smartphone, Monitor, ShieldCheck, QrCode, KeyRound, AlertTriangle } from 'lucide-react';

const sessions = [
  { id: 's1', browser: 'Chrome', device: 'MacBook Pro', location: 'São Paulo, BR', lastActive: 'Agora', icon: Monitor, current: true },
  { id: 's2', browser: 'Safari', device: 'iPhone 15 Pro', location: 'São Paulo, BR', lastActive: 'Há 2 horas', icon: Smartphone, current: false },
];

export default function SecurityTab() {
  const { toast } = useToast();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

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

  const handleToggle2FA = () => {
    if (twoFactorEnabled) {
      setTwoFactorEnabled(false);
      toast({ title: 'Autenticação em duas etapas desativada', variant: 'destructive' });
    } else {
      setTwoFactorEnabled(true);
      toast({ title: 'Autenticação em duas etapas ativada', description: 'Por favor, escaneie o QR Code em seu aplicativo.' });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* 2FA Section - Destaque */}
      <div className="bg-gradient-to-br from-card to-muted/20 border border-border rounded-[12px] p-1 overflow-hidden shadow-sm">
        <div className="bg-card rounded-[10px] p-5 md:p-6 h-full border border-background">
          <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
            <div className="flex items-start gap-4">
              <div className={`mt-1 h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${twoFactorEnabled ? 'bg-emerald-500/10' : 'bg-muted'}`}>
                {twoFactorEnabled ? <ShieldCheck className="h-5 w-5 text-emerald-600" /> : <ShieldCheck className="h-5 w-5 text-muted-foreground" />}
              </div>
              <div>
                <p className="text-base font-semibold text-foreground flex items-center gap-2">
                  Autenticação em duas etapas (2FA)
                  {twoFactorEnabled && (
                    <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 ring-1 ring-inset ring-emerald-500/20">
                      Ativo
                    </span>
                  )}
                </p>
                <p className="text-muted-foreground text-[13px] mt-1 max-w-lg">
                  Adicione uma camada extra de segurança à sua conta. Além da senha, você precisará de um código gerado pelo seu aplicativo autenticador.
                </p>
              </div>
            </div>
            <Button 
              variant={twoFactorEnabled ? 'outline' : 'default'} 
              className="shrink-0"
              onClick={handleToggle2FA}
            >
              {twoFactorEnabled ? 'Gerenciar 2FA' : 'Ativar 2FA'}
            </Button>
          </div>

          {twoFactorEnabled && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-6 pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div className="flex items-center gap-3 p-3 rounded-[8px] border border-border bg-background">
                 <QrCode className="h-5 w-5 text-muted-foreground" />
                 <div>
                   <p className="text-sm font-medium">Aplicativo Autenticador</p>
                   <p className="text-xs text-muted-foreground">Google Authenticator, Authy, etc.</p>
                 </div>
               </div>
               <div className="flex items-center gap-3 p-3 rounded-[8px] border border-border bg-background">
                 <KeyRound className="h-5 w-5 text-muted-foreground" />
                 <div>
                   <p className="text-sm font-medium">Códigos de Recuperação</p>
                   <p className="text-xs text-muted-foreground">8 códigos restantes</p>
                 </div>
               </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Senha */}
        <div className="bg-card border border-border rounded-[12px] p-5 shadow-sm">
          <SectionTitle>Senha e Credenciais</SectionTitle>
          <p className="text-muted-foreground text-[13px] mt-1 mb-5">Uma senha forte ajuda a prevenir acesso não autorizado à sua conta.</p>

          <div className="flex items-center justify-between gap-3 p-4 rounded-[8px] bg-muted/30 border border-border/50">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-[6px] bg-background border border-border flex items-center justify-center shrink-0">
                <Lock className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">Sua senha atual</p>
                <p className="text-[12px] text-muted-foreground mt-0.5">Última alteração: nunca</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setPasswordDialogOpen(true)}>Alterar senha</Button>
          </div>
        </div>

        {/* Dispositivos Conectados */}
        <div className="bg-card border border-border rounded-[12px] p-5 shadow-sm">
          <SectionTitle>Dispositivos Conectados</SectionTitle>
          <p className="text-muted-foreground text-[13px] mt-1 mb-5">Sessões ativas no momento.</p>

          <div className="space-y-3">
            {sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-[8px] bg-background border border-border">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <s.icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-foreground flex items-center gap-2">
                      {s.device} 
                      {s.current && <span className="text-[10px] uppercase tracking-wider text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-[4px]">Atual</span>}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{s.browser} · {s.location} · {s.lastActive}</p>
                  </div>
                </div>
                {!s.current && (
                  <Button variant="ghost" size="sm" className="h-10 sm:h-8 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive">
                    Revogar
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-border flex items-start gap-2 text-[12px] text-muted-foreground">
            <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />
            <p>Se você notar um dispositivo que não reconhece, altere sua senha imediatamente.</p>
          </div>
        </div>
      </div>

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
              <Button type="submit">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-base font-semibold text-foreground">{children}</h3>;
}
