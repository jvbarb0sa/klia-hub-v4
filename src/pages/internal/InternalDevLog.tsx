import React, { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useDevLogs, DevLogCategory } from '@/hooks/useDevLogs';
import { Sparkles, Wrench, Shield, Settings2, Activity, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/components/AuthProvider';
import { toast } from 'sonner';

const categoryConfig: Record<DevLogCategory, { icon: React.ElementType, color: string, bg: string, label: string }> = {
  feature: { icon: Sparkles, color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', label: 'Nova Funcionalidade' },
  bugfix: { icon: Wrench, color: 'text-orange-500', bg: 'bg-orange-500/10 border-orange-500/20', label: 'Correção de Bug' },
  security: { icon: Shield, color: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/20', label: 'Segurança' },
  refactor: { icon: Settings2, color: 'text-purple-500', bg: 'bg-purple-500/10 border-purple-500/20', label: 'Refatoração' },
  other: { icon: Activity, color: 'text-zinc-400', bg: 'bg-zinc-500/10 border-zinc-500/20', label: 'Outros' },
};

export default function InternalDevLog() {
  const { logs, isLoading, addLog } = useDevLogs();
  const { user } = useAuth();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'feature' as DevLogCategory,
    changes: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  // Group logs by date
  const groupedLogs = logs?.reduce((acc, log) => {
    if (!acc[log.date]) {
      acc[log.date] = [];
    }
    acc[log.date].push(log);
    return acc;
  }, {} as Record<string, typeof logs>);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) {
      toast.error('O título é obrigatório');
      return;
    }
    
    setIsSubmitting(true);
    try {
      await addLog.mutateAsync({
        date: formData.date,
        author: user?.user_metadata?.first_name 
          ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim() 
          : 'Equipe Klia',
        title: formData.title,
        description: formData.description || null,
        category: formData.category,
        changes: formData.changes ? formData.changes.split('\n').filter(Boolean) : null,
      });
      
      toast.success('Log de produção registrado com sucesso!');
      setIsDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        category: 'feature',
        changes: '',
        date: format(new Date(), 'yyyy-MM-dd')
      });
    } catch (error: any) {
      toast.error('Erro ao registrar log: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/[0.03] via-background to-background pointer-events-none" />
      
      <div className="flex items-center justify-between px-8 py-6 border-b border-border/40 relative z-10 bg-background/50 backdrop-blur-sm">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Diário de Produção</h1>
          <p className="text-sm text-muted-foreground mt-1">Histórico interno de desenvolvimento, atualizações e correções do KLIA HUB.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Novo Registro
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Registrar Atualização</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Data</label>
                <Input 
                  type="date" 
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Categoria</label>
                <Select value={formData.category} onValueChange={(v: DevLogCategory) => setFormData({...formData, category: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryConfig).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center gap-2">
                          <config.icon className={`w-4 h-4 ${config.color}`} />
                          {config.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Título</label>
                <Input 
                  placeholder="Ex: Fase P0.4 - Hardening de RLS" 
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Descrição (opcional)</label>
                <Textarea 
                  placeholder="Detalhes adicionais sobre a entrega..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Lista de Alterações (1 por linha)</label>
                <Textarea 
                  placeholder="- Bloqueio de acesso a tabelas financeiras&#10;- Remoção de policies permissivas"
                  value={formData.changes}
                  onChange={e => setFormData({...formData, changes: e.target.value})}
                  rows={4}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar Registro
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <ScrollArea className="flex-1 relative z-10">
        <div className="max-w-4xl mx-auto p-8 pb-20">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : !logs || logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed rounded-xl border-border/60 bg-muted/10">
              <Activity className="w-10 h-10 text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-medium text-foreground">Nenhum registro encontrado</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                O diário está vazio. Comece a registrar as entregas de desenvolvimento para que a equipe acompanhe a evolução.
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {Object.entries(groupedLogs || {}).map(([date, dayLogs]) => {
                const dateObj = new Date(date + 'T12:00:00'); // Force midday to avoid timezone shifts
                return (
                  <div key={date} className="relative">
                    {/* Date Header */}
                    <div className="flex items-center gap-4 mb-6 sticky top-0 z-20 bg-background/95 backdrop-blur py-2 -mx-2 px-2 rounded-lg">
                      <div className="h-px bg-border/60 flex-1" />
                      <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                        {format(dateObj, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
                      </div>
                      <div className="h-px bg-border/60 flex-1" />
                    </div>

                    {/* Timeline items for this day */}
                    <div className="space-y-6 relative pl-6">
                      {/* Timeline connecting line */}
                      <div className="absolute left-[27px] top-4 bottom-4 w-px bg-border/40 pointer-events-none" />

                      {dayLogs.map((log) => {
                        const config = categoryConfig[log.category];
                        const Icon = config.icon;
                        const timeString = format(new Date(log.created_at), 'HH:mm');
                        
                        return (
                          <div key={log.id} className="relative group">
                            {/* Timeline node */}
                            <div className={`absolute -left-6 mt-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-background z-10 ${config.bg}`}>
                              <Icon className={`w-3 h-3 ${config.color}`} />
                            </div>

                            <div className="pl-6">
                              <div className="bg-card border border-border/50 rounded-xl p-5 shadow-sm transition-all hover:shadow-md hover:border-border/80">
                                <div className="flex items-start justify-between gap-4 mb-3">
                                  <div>
                                    <div className="flex items-center gap-2.5 mb-1.5">
                                      <Badge variant="outline" className={`font-medium ${config.color} ${config.bg} border-transparent`}>
                                        {config.label}
                                      </Badge>
                                      <span className="text-xs text-muted-foreground font-medium">
                                        por {log.author} às {timeString}
                                      </span>
                                    </div>
                                    <h3 className="text-base font-semibold text-foreground tracking-tight">
                                      {log.title}
                                    </h3>
                                  </div>
                                </div>
                                
                                {log.description && (
                                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                                    {log.description}
                                  </p>
                                )}
                                
                                {log.changes && log.changes.length > 0 && (
                                  <div className="bg-muted/30 rounded-lg p-4 border border-border/40">
                                    <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2.5 opacity-80">
                                      Alterações
                                    </h4>
                                    <ul className="space-y-2">
                                      {log.changes.map((change, idx) => (
                                        <li key={idx} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                                          <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 shrink-0" />
                                          <span className="leading-snug">{change}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
