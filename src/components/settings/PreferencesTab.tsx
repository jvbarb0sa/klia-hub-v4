import { useState } from 'react';
import { useTheme } from 'next-themes';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { Globe, Clock, Sun, Moon, Monitor, Bell, Mail, Smartphone, Mailbox } from 'lucide-react';

export default function PreferencesTab() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  
  const [language, setLanguage] = useState('pt-BR');
  const [timezone, setTimezone] = useState('america-sao-paulo');
  const [dailySummary, setDailySummary] = useState(true);
  const [notifications, setNotifications] = useState({ push: true, sms: false, email: true });

  const handleSave = () => {
    toast({ title: 'Preferências salvas com sucesso', description: 'Suas configurações foram atualizadas.' });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Bento Grid: Configurações Regionais & Tema */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Regional */}
        <div className="bg-card border border-border rounded-[12px] p-5 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Globe className="h-4 w-4 text-primary" />
            </div>
            <p className="font-semibold text-foreground">Regional</p>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-muted-foreground">Idioma do sistema</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                  <SelectItem value="en-US" disabled>English (US) - Em breve</SelectItem>
                  <SelectItem value="es-ES" disabled>Español - Em breve</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground"><Clock className="h-3.5 w-3.5" /> Fuso horário local</label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="america-sao-paulo">América/São Paulo (GMT-3)</SelectItem>
                  <SelectItem value="america-manaus">América/Manaus (GMT-4)</SelectItem>
                  <SelectItem value="america-fortaleza">América/Fortaleza (GMT-3)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Tema */}
        <div className="bg-card border border-border rounded-[12px] p-5 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <Moon className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="font-semibold text-foreground">Aparência do Sistema</p>
          </div>
          <p className="text-sm text-muted-foreground mb-6 flex-1">
            Escolha o tema que melhor se adapta ao seu ambiente de trabalho ou sincronize com o seu sistema operacional.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'light', label: 'Claro', icon: Sun },
              { value: 'dark', label: 'Escuro', icon: Moon },
              { value: 'system', label: 'Auto', icon: Monitor },
            ].map(opt => {
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center justify-center gap-2 p-3 rounded-[8px] border transition-all ${
                    active 
                      ? 'border-primary bg-primary/5 text-primary' 
                      : 'border-border bg-background text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <opt.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Notificações Bento */}
      <div className="bg-card border border-border rounded-[12px] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full bg-orange-500/10 flex items-center justify-center">
            <Bell className="h-4 w-4 text-orange-500" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Comunicações e Alertas</p>
            <p className="text-[13px] text-muted-foreground">Configure como você quer receber atualizações sobre seus projetos.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3 p-4 rounded-[8px] border border-border bg-background transition-colors hover:border-primary/30">
            <Mailbox className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">Resumo Diário</p>
                <Switch checked={dailySummary} onCheckedChange={setDailySummary} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">Um e-mail matinal consolidando todas as novidades e pendências do dia.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-[8px] border border-border bg-background transition-colors hover:border-primary/30">
            <Monitor className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">Notificações Push</p>
                <Switch checked={notifications.push} onCheckedChange={checked => setNotifications(p => ({ ...p, push: checked }))} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">Alertas instantâneos no seu navegador enquanto você trabalha.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-[8px] border border-border bg-background transition-colors hover:border-primary/30">
            <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">Alertas por E-mail</p>
                <Switch checked={notifications.email} onCheckedChange={checked => setNotifications(p => ({ ...p, email: checked }))} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">Receba um e-mail imediato para eventos críticos e aprovações.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-[8px] border border-border bg-background transition-colors hover:border-primary/30 opacity-70">
            <Smartphone className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">Mensagens SMS</p>
                <Switch disabled checked={notifications.sms} onCheckedChange={checked => setNotifications(p => ({ ...p, sms: checked }))} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">Indisponível no seu plano atual. Requer plano Enterprise.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} className="shadow-sm">Salvar preferências</Button>
      </div>
    </motion.div>
  );
}
