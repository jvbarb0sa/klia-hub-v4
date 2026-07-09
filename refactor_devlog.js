const fs = require('fs');

const content = `import React, { useState, useMemo, useCallback, memo } from 'react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Rocket, Wrench, Shield, Settings2, Activity, Plus, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/components/AuthProvider';
import { toast } from 'sonner';
import { useDevLogs, LogCategory, LogStatus } from '@/hooks/useDevLogs';

// --- CONFIGURATION ---
const categoryConfig: Record<LogCategory, { icon: React.ElementType, color: string, bg: string, label: string }> = {
  feature: { icon: Rocket, color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', label: 'Nova Funcionalidade' },
  bugfix: { icon: Wrench, color: 'text-rose-500', bg: 'bg-rose-500/10 border-rose-500/20', label: 'Correção de Bug' },
  security: { icon: Shield, color: 'text-purple-500', bg: 'bg-purple-500/10 border-purple-500/20', label: 'Segurança' },
  refactor: { icon: Settings2, color: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/20', label: 'Refatoração' },
  infrastructure: { icon: Activity, color: 'text-amber-500', bg: 'bg-amber-500/10 border-amber-500/20', label: 'Infraestrutura' }
};

// --- SUBCOMPONENTS ---

// 1. Timeline Item Component (Memoized for extreme performance)
const TimelineItem = memo(({ log, index }: { log: any, index: number }) => {
  const config = categoryConfig[log.category as LogCategory] || categoryConfig.infrastructure;
  const Icon = config.icon;
  const timeString = format(new Date(log.created_at), 'HH:mm');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: 'easeOut' }}
      className="relative group"
    >
      {/* Timeline node */}
      <div className={\`absolute -left-6 mt-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-background z-10 \${config.bg} shadow-sm transition-transform group-hover:scale-110\`}>
        <Icon className={\`w-3 h-3 \${config.color}\`} />
      </div>

      <div className="pl-6">
        <div className="bg-card border border-border/40 rounded-xl p-5 shadow-sm transition-all hover:shadow-md hover:border-border/80">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <Badge variant="outline" className={\`font-medium \${config.color} \${config.bg} border-transparent\`}>
                  {config.label}
                </Badge>
                <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <span>por</span>
                  <span className="text-foreground/80">{log.author}</span>
                  <span>às</span>
                  <span className="text-foreground/80">{timeString}</span>
                </span>
              </div>
              <h3 className="text-base font-semibold text-foreground tracking-tight leading-snug mt-1">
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
            <div className="bg-muted/30 rounded-lg p-4 border border-border/30 transition-colors hover:bg-muted/50">
              <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Settings2 className="w-3 h-3" />
                Alterações Técnicas
              </h4>
              <ul className="space-y-2">
                {log.changes.map((change: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground/80">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 shrink-0" />
                    <span className="leading-snug">{change}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});
TimelineItem.displayName = 'TimelineItem';

// 2. Form Component (Isolated responsibilities)
const DevLogForm = memo(({ onSubmit, isSubmitting, onCancel }: { onSubmit: (data: any) => Promise<void>, isSubmitting: boolean, onCancel: () => void }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'feature' as LogCategory,
    changes: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = 'Título é obrigatório';
    if (!formData.date) newErrors.date = 'Data é obrigatória';
    if (!formData.category) newErrors.category = 'Categoria é obrigatória';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Preencha os campos obrigatórios corretamente.');
      return;
    }
    await onSubmit(formData);
  }, [formData, validate, onSubmit]);

  return (
    <form onSubmit={handleSubmit} className="space-y-5 mt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date" className="text-sm font-medium">Data <span className="text-destructive">*</span></Label>
          <Input 
            id="date"
            type="date" 
            value={formData.date}
            onChange={e => setFormData(prev => ({...prev, date: e.target.value}))}
            className={errors.date ? 'border-destructive focus-visible:ring-destructive' : ''}
          />
          {errors.date && <p className="text-[10px] text-destructive">{errors.date}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="category" className="text-sm font-medium">Categoria <span className="text-destructive">*</span></Label>
          <Select 
            value={formData.category} 
            onValueChange={(v: LogCategory) => setFormData(prev => ({...prev, category: v}))}
          >
            <SelectTrigger id="category" className={errors.category ? 'border-destructive focus-visible:ring-destructive' : ''}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(categoryConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <config.icon className={\`w-4 h-4 \${config.color}\`} />
                    {config.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-[10px] text-destructive">{errors.category}</p>}
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="title" className="text-sm font-medium">Título <span className="text-destructive">*</span></Label>
        <Input 
          id="title"
          placeholder="Ex: Fase P0.4 - Hardening de RLS" 
          value={formData.title}
          onChange={e => setFormData(prev => ({...prev, title: e.target.value}))}
          className={errors.title ? 'border-destructive focus-visible:ring-destructive' : ''}
          maxLength={100}
        />
        {errors.title && <p className="text-[10px] text-destructive">{errors.title}</p>}
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="description" className="text-sm font-medium">Descrição Detalhada</Label>
        <Textarea 
          id="description"
          placeholder="Forneça o contexto técnico ou de negócios dessa atualização..."
          value={formData.description}
          onChange={e => setFormData(prev => ({...prev, description: e.target.value}))}
          rows={3}
          className="resize-none"
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="changes" className="text-sm font-medium flex items-center justify-between">
          <span>Alterações (1 por linha)</span>
          <span className="text-xs text-muted-foreground font-normal">Opcional</span>
        </Label>
        <Textarea 
          id="changes"
          placeholder="- Bloqueio de acesso a tabelas financeiras&#10;- Remoção de policies permissivas"
          value={formData.changes}
          onChange={e => setFormData(prev => ({...prev, changes: e.target.value}))}
          rows={4}
          className="font-mono text-sm resize-none"
        />
      </div>
      
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
          {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Rocket className="w-4 h-4 mr-2" />}
          Registrar
        </Button>
      </div>
    </form>
  );
});
DevLogForm.displayName = 'DevLogForm';

// --- MAIN COMPONENT ---
export default function InternalDevLog() {
  const { logs, isLoading, addLog } = useDevLogs();
  const { user } = useAuth();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Safely group logs using zero-trust approach for missing dates/values
  const groupedLogs = useMemo(() => {
    if (!Array.isArray(logs)) return {};
    
    return logs.reduce((acc, log) => {
      if (!log) return acc;
      const dateKey = log.date || format(new Date(), 'yyyy-MM-dd');
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(log);
      return acc;
    }, {} as Record<string, typeof logs>);
  }, [logs]);

  const handleCreateLog = useCallback(async (formData: any) => {
    setIsSubmitting(true);
    try {
      // Ensure zero-trust safe values before mutating
      const safeAuthor = user?.user_metadata?.first_name 
        ? \`\${user.user_metadata.first_name} \${user.user_metadata.last_name || ''}\`.trim() 
        : 'Sistemas KLIA';
        
      const safeChanges = formData.changes 
        ? formData.changes.split('\\n').map((s: string) => s.trim()).filter(Boolean) 
        : null;

      await addLog.mutateAsync({
        date: formData.date,
        author: safeAuthor,
        title: formData.title.trim(),
        description: formData.description?.trim() || null,
        category: formData.category,
        changes: safeChanges,
      });
      
      toast.success('Log de produção registrado com sucesso!', {
        description: \`A atualização "\${formData.title}" foi salva.\`
      });
      setIsDialogOpen(false);
    } catch (error: any) {
      console.error('[InternalDevLog] Mutation error:', error);
      toast.error('Falha ao registrar log de produção', {
        description: error.message || 'Houve um erro inesperado ao salvar. Tente novamente.'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [addLog, user]);

  const handleOpenChange = useCallback((open: boolean) => {
    if (isSubmitting) return; // Prevent closing while submitting
    setIsDialogOpen(open);
  }, [isSubmitting]);

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      {/* Background ambient gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/[0.04] via-background to-background pointer-events-none" />
      
      <div className="flex items-center justify-between px-8 py-6 border-b border-border/40 relative z-10 bg-background/60 backdrop-blur-md">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Rocket className="w-5 h-5 text-primary" />
            Diário de Produção
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl leading-relaxed">
            Histórico interno de desenvolvimento e implantações. Acompanhe a evolução arquitetural e funcional do KLIA HUB.
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5">
              <Plus className="w-4 h-4" />
              Novo Registro
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-primary" />
                Registrar Atualização
              </DialogTitle>
              <DialogDescription>
                Mantenha a equipe alinhada sobre as mudanças técnicas e melhorias em produção.
              </DialogDescription>
            </DialogHeader>
            <DevLogForm 
              onSubmit={handleCreateLog} 
              isSubmitting={isSubmitting} 
              onCancel={() => setIsDialogOpen(false)} 
            />
          </DialogContent>
        </Dialog>
      </div>

      <ScrollArea className="flex-1 relative z-10">
        <div className="max-w-4xl mx-auto p-8 pb-20 min-h-[60vh]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary/60 mb-4" />
              <p className="text-sm font-medium animate-pulse">Sincronizando registros...</p>
            </div>
          ) : !logs || logs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="flex flex-col items-center justify-center py-24 text-center border-2 border-dashed rounded-2xl border-border/40 bg-muted/10 shadow-sm"
            >
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-5">
                <Activity className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground tracking-tight">Sem registros até o momento</h3>
              <p className="text-sm text-muted-foreground mt-2 max-w-md leading-relaxed">
                Nenhuma atualização foi lançada ainda. Utilize este espaço para registrar patches de segurança, novas funcionalidades e correções.
              </p>
              <Button variant="outline" className="mt-6 gap-2" onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-4 h-4" /> Criar o primeiro registro
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-12">
              <AnimatePresence>
                {Object.entries(groupedLogs).sort(([dateA], [dateB]) => dateB.localeCompare(dateA)).map(([date, dayLogs]) => {
                  let dateObj;
                  try {
                    dateObj = parseISO(date);
                  } catch (e) {
                    dateObj = new Date();
                  }

                  return (
                    <motion.div 
                      key={date} 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="relative"
                    >
                      {/* Date Header */}
                      <div className="flex items-center gap-4 mb-6 sticky top-0 z-20 bg-background/95 backdrop-blur-sm py-3 -mx-2 px-2 rounded-xl shadow-sm">
                        <div className="h-px bg-border/60 flex-1" />
                        <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2">
                          {format(dateObj, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
                        </div>
                        <div className="h-px bg-border/60 flex-1" />
                      </div>

                      {/* Timeline container */}
                      <div className="space-y-6 relative pl-6">
                        {/* Continuous timeline line */}
                        <div className="absolute left-[27px] top-4 bottom-4 w-px bg-gradient-to-b from-border/80 via-border/40 to-transparent pointer-events-none" />

                        {dayLogs.map((log: any, idx: number) => (
                          <TimelineItem key={log.id} log={log} index={idx} />
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
\`;

fs.writeFileSync('src/pages/internal/InternalDevLog.tsx', content);
console.log('File successfully updated with 200% Batman mode optimizations.');
