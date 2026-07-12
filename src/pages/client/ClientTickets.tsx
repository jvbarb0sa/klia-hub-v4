import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  HelpCircle, ListChecks, FileText, Wrench, MapPin, MoreHorizontal,
  Plus, Loader2, Paperclip, X, Search, AlertTriangle, Inbox,
  Circle, CheckCircle2, MinusCircle,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { useProjectStore } from '@/stores/projectStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { LoadingState } from '@/components/loading/LoadingState';
import {
  ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle, ResponsiveModalDescription,
} from '@/components/ui/responsive-modal';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { useHaptics } from '@/hooks/useHaptics';

type TicketType = 'duvida' | 'solicitacao' | 'documento' | 'ajuste' | 'acesso_local' | 'outro';
type TicketUrgency = 'normal' | 'alta';
type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

interface Ticket {
  id: string;
  project_id: string;
  type: TicketType;
  urgency: TicketUrgency;
  description: string;
  attachments: string[];
  status: TicketStatus;
  requested_by: string;
  resolved_at: string | null;
  internal_note: string | null;
  created_at: string;
}

const typeMeta: Record<TicketType, { label: string; icon: typeof HelpCircle }> = {
  duvida:        { label: 'Dúvida',           icon: HelpCircle },
  solicitacao:   { label: 'Solicitação',      icon: ListChecks },
  documento:     { label: 'Documento',        icon: FileText },
  ajuste:        { label: 'Ajuste',           icon: Wrench },
  acesso_local:  { label: 'Acesso ao local',  icon: MapPin },
  outro:         { label: 'Outro',            icon: MoreHorizontal },
};

const statusMeta: Record<TicketStatus, { label: string; tone: string; icon: typeof Circle }> = {
  open:        { label: 'Aberto',       tone: 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/5',           icon: Circle },
  in_progress: { label: 'Em andamento', tone: 'border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/5',               icon: Loader2 },
  resolved:    { label: 'Resolvido',    tone: 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5',   icon: CheckCircle2 },
  closed:      { label: 'Fechado',      tone: 'border-border text-muted-foreground bg-secondary/40',                              icon: MinusCircle },
};

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

const ClientTickets = () => {
  const { user } = useAuth();
  const { projects } = useProjectStore();
  const { toast } = useToast();

  const [ready, setReady] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const haptics = useHaptics();

  // form
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<TicketType>('duvida');
  const [urgency, setUrgency] = useState<TicketUrgency>('normal');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    const { data, error } = await (supabase as any)
      .from('tickets')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast({ title: 'Erro ao carregar chamados', description: error.message, variant: 'destructive' });
      return;
    }
    setTickets((data || []) as Ticket[]);
  };

  useEffect(() => {
    loadTickets().finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setProjectId(projects[0]?.id || '');
    setType('duvida');
    setUrgency('normal');
    setDescription('');
    setFiles([]);
  };

  const openDialog = () => {
    haptics.trigger('light');
    if (projects.length > 0) setProjectId(projects[0].id);
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!user) return;
    if (!projectId) {
      toast({ title: 'Selecione um projeto', variant: 'destructive' });
      return;
    }
    // Garante que o projeto pertence ao escopo acessível do usuário (evita path forjado)
    if (!projects.some((p) => p.id === projectId)) {
      toast({ title: 'Projeto inválido', description: 'Você não tem acesso a este projeto.', variant: 'destructive' });
      return;
    }
    if (!description.trim() || description.trim().length < 8) {
      toast({ title: 'Descreva o chamado', description: 'Mínimo de 8 caracteres.', variant: 'destructive' });
      return;
    }
    if (description.length > 2000) {
      toast({ title: 'Descrição muito longa', description: 'Máximo de 2000 caracteres.', variant: 'destructive' });
      return;
    }
    // UUID guard: user.id e projectId devem ser UUIDs válidos para casar com a policy do storage
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRe.test(user.id) || !uuidRe.test(projectId)) {
      toast({ title: 'Identificadores inválidos', variant: 'destructive' });
      return;
    }
    const ALLOWED_MIME = [
      'image/jpeg', 'image/png', 'image/webp', 'image/heic',
      'application/pdf',
    ];
    const MAX_FILES = 5;
    if (files.length > MAX_FILES) {
      toast({ title: 'Muitos arquivos', description: `Máximo de ${MAX_FILES} anexos por chamado.`, variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      // Upload attachments
      const urls: string[] = [];
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`Arquivo "${file.name}" excede 10 MB.`);
        }
        if (file.size === 0) {
          throw new Error(`Arquivo "${file.name}" está vazio.`);
        }
        if (file.type && !ALLOWED_MIME.includes(file.type)) {
          throw new Error(`Tipo não permitido: ${file.name} (${file.type}).`);
        }
        // Sanitiza o nome: remove separadores de path e caracteres perigosos
        const safeName = file.name
          .replace(/[\\/]+/g, '_')
          .replace(/[^\w.-]+/g, '_')
          .slice(-80) || 'arquivo';
        const path = `${user.id}/${projectId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;
        // Sanity check final: path DEVE começar com {user.id}/{projectId}/
        const expectedPrefix = `${user.id}/${projectId}/`;
        if (!path.startsWith(expectedPrefix) || path.includes('..')) {
          throw new Error('Path de upload inválido.');
        }
        const { error: upErr } = await supabase.storage
          .from('ticket-attachments').upload(path, file, {
            contentType: file.type || 'application/octet-stream',
            upsert: false,
          });
        if (upErr) throw upErr;
        urls.push(path);
      }

      const { error } = await (supabase as any).from('tickets').insert({
        project_id: projectId,
        type,
        urgency,
        description: description.trim(),
        attachments: urls,
        requested_by: user.id,
      });
      if (error) throw error;

      haptics.trigger('success');
      toast({ title: 'Chamado registrado', description: 'A equipe vai retornar pelo canal de comunicação.' });
      setOpen(false);
      resetForm();
      loadTickets();
    } catch (e) {
      console.error('Erro ao registrar chamado:', e);
      toast({ 
        title: 'Não foi possível registrar', 
        description: 'Ocorreu um erro de conexão ou comunicação com o servidor. Tente novamente em instantes.', 
        variant: 'destructive' 
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(t =>
      t.description.toLowerCase().includes(q)
      || typeMeta[t.type].label.toLowerCase().includes(q)
    );
  }, [tickets, search]);

  const groups = useMemo(() => ({
    open: filtered.filter(t => t.status === 'open' || t.status === 'in_progress'),
    closed: filtered.filter(t => t.status === 'resolved' || t.status === 'closed'),
  }), [filtered]);

  if (!ready) return <LoadingState variant="cards" audience="client" />;

  return (
    <div className="min-h-full w-full flex flex-col bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.div {...fadeUp} className="flex items-end justify-between">
          <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Chamados</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">Solicitações estruturadas para a equipe da KL</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-[12px] text-muted-foreground">
            <span className="tabular-nums text-foreground">{groups.open.length}</span> em aberto
            <span className="text-muted-foreground/60"> · </span>
            <span className="tabular-nums text-foreground">{groups.closed.length}</span> finalizados
          </div>
          <Button size="sm" onClick={openDialog} className="h-10 sm:h-8 gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Abrir chamado
          </Button>
        </div>
        </motion.div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        <PullToRefresh onRefresh={async () => {
          await loadTickets();
        }}>
          <div className="flex flex-col px-5 md:px-7 py-5 pb-24 md:pb-8">
            {tickets.length === 0 ? (
        <motion.div {...fadeUp} transition={{ delay: 0.05 }}>
          <div className="rounded-[6px] border border-dashed border-border bg-card py-14 px-6 flex flex-col items-center text-center">
            <Inbox className="h-5 w-5 text-muted-foreground/40 mb-3" />
            <p className="text-[13px] font-medium text-foreground mb-1">Nenhum chamado aberto</p>
            <p className="text-[12px] text-muted-foreground max-w-[360px] mb-4">
              Use chamados para registrar dúvidas, solicitações ou ajustes — fica organizado e rastreável para os dois lados.
            </p>
            <Button size="sm" variant="outline" onClick={openDialog} className="h-10 sm:h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Abrir o primeiro chamado
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.div {...fadeUp} className="space-y-4">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Buscar chamado…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 sm:h-8 text-[13px] bg-card border-border placeholder:text-muted-foreground"
            />
          </div>

          <Tabs defaultValue="open" className="space-y-4">
            <TabsList>
              <TabsTrigger value="open" className="gap-1.5">
                Em aberto
                {groups.open.length > 0 && (
                  <span className="ml-1 text-[11px] text-muted-foreground tabular-nums">{groups.open.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="closed" className="gap-1.5">
                Finalizados
                {groups.closed.length > 0 && (
                  <span className="ml-1 text-[11px] text-muted-foreground tabular-nums">{groups.closed.length}</span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="open">
              <TicketList tickets={groups.open} projects={projects} />
            </TabsContent>
              <TabsContent value="closed">
                <TicketList tickets={groups.closed} projects={projects} />
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
          </div>
        </PullToRefresh>
      </div>

      <ResponsiveModal open={open} onOpenChange={setOpen}>
        <ResponsiveModalContent className="sm:max-w-lg p-0">
          <ResponsiveModalHeader className="px-6 pt-6 pb-2">
            <ResponsiveModalTitle>Abrir chamado</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Estruture o pedido para a equipe responder com clareza.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>

          <div className="space-y-4 px-6">
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Projeto</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="h-9 text-[13px]"><SelectValue placeholder="Selecione o projeto" /></SelectTrigger>
                <SelectContent>
                  {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Tipo</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(typeMeta) as TicketType[]).map(t => {
                  const Icon = typeMeta[t].icon;
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={cn(
                        'h-14 rounded-[6px] border text-[11.5px] font-medium flex flex-col items-center justify-center gap-1 transition-colors',
                        active
                          ? 'border-foreground/60 bg-secondary text-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary/40',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {typeMeta[t].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Urgência</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['normal', 'alta'] as TicketUrgency[]).map(u => {
                  const active = urgency === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUrgency(u)}
                      className={cn(
                        'h-9 rounded-[6px] border text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors',
                        active
                          ? u === 'alta'
                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'border-foreground/60 bg-secondary text-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary/40',
                      )}
                    >
                      {u === 'alta' && <AlertTriangle className="h-3 w-3" />}
                      {u === 'alta' ? 'Alta' : 'Normal'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Descrição</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 2000))}
                placeholder="Descreva o que precisa, com contexto suficiente para a equipe responder."
                rows={4}
                className="text-[13px]"
              />
              <p className="text-[10px] text-muted-foreground/70 tabular-nums text-right">
                {description.length}/2000
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Anexos</Label>
              <label className="flex items-center justify-center gap-2 h-9 rounded-[6px] border border-dashed border-border text-[12px] text-muted-foreground hover:bg-secondary/40 cursor-pointer transition-colors">
                <Paperclip className="h-3.5 w-3.5" />
                Adicionar fotos ou documentos
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setFiles(prev => [...prev, ...Array.from(e.target.files || [])])}
                />
              </label>
              {files.length > 0 && (
                <ul className="space-y-1">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 px-2 h-10 sm:h-7 rounded-[6px] bg-secondary/50 text-[12px]">
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-foreground"
                        aria-label="Remover anexo"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="px-6 pb-6 pt-4 border-t border-border/50 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Registrar chamado
            </Button>
          </div>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
};

function TicketList({ tickets, projects }: { tickets: Ticket[]; projects: { id: string; name: string }[] }) {
  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border bg-card/30 rounded-[6px] py-16 text-center px-4">
        <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
          <Inbox className="h-8 w-8 text-muted-foreground/60" />
        </div>
        <p className="text-[15px] font-semibold text-foreground mb-1">
          Nenhum chamado aberto
        </p>
        <p className="text-[13px] text-muted-foreground max-w-[360px] mx-auto leading-relaxed">
          Sua lista de chamados e solicitações de suporte está vazia no momento.
        </p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {tickets.map((t, index) => {
        const Icon = typeMeta[t.type].icon;
        const status = statusMeta[t.status];
        const project = projects.find(p => p.id === t.project_id);
        return (
          <motion.div 
            key={t.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3, ease: "easeOut" }}
            whileHover={{ y: -2, scale: 1.01 }}
            className="group rounded-[6px] border border-border/50 bg-card p-5 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/20 transition-all duration-300 flex flex-col gap-3.5 relative overflow-hidden cursor-pointer"
          >
             <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
             <div className="flex justify-between items-start gap-4">
               <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-[6px] bg-secondary/60 border border-border flex items-center justify-center group-hover:bg-primary/10 group-hover:border-primary/20 transition-colors duration-300">
                    <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors duration-300" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground/80 group-hover:text-primary/90 transition-colors duration-300">
                      {typeMeta[t.type].label}
                    </span>
                    <span className="text-[11px] text-muted-foreground/60 truncate max-w-[150px]">{project?.name || 'Projeto'}</span>
                  </div>
               </div>
               <span className={cn('shrink-0 inline-flex items-center gap-1.5 h-5 px-2 rounded-full border text-[9px] font-bold uppercase tracking-wider', status.tone)}>
                  <status.icon className="h-3 w-3" aria-hidden />
                  {status.label}
               </span>
             </div>
             
             <p className="text-[13.5px] text-foreground font-medium line-clamp-2 leading-relaxed flex-1 mt-1">
               {t.description}
             </p>

             <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/30">
                <div className="flex items-center gap-2">
                  {t.urgency === 'alta' && (
                    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-[6px] bg-amber-500/10 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 border border-amber-500/20">
                      <AlertTriangle className="h-3 w-3" /> Alta
                    </span>
                  )}
                  {t.attachments.length > 0 && (
                    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-[6px] bg-secondary/60 text-[10px] font-medium text-muted-foreground border border-border/50">
                      <Paperclip className="h-3 w-3" />
                      {t.attachments.length}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground/70 font-mono-data tabular-nums font-medium">
                  {format(new Date(t.created_at), "dd MMM · HH:mm", { locale: ptBR })}
                </span>
             </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default ClientTickets;
