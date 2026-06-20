import { useParams, Link, useSearchParams } from 'react-router-dom';
import { getProjectDocuments, getProjectCalls, getProjectTimeline, getProjectUpdates, getProjectStages, getStoreProjects } from '@/stores/projectStore';
import { getTeamMember, getTeamMembers } from '@/stores/teamStore';
import { getStoreClients } from '@/stores/clientStore';
import { useProjectStore } from '@/stores/projectStore';
import { useAddComment } from '@/hooks/useSupabaseMutations';
import { useChecklistStore, getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { useApprovals } from '@/hooks/useApprovals';
import { useProjectPhotos } from '@/hooks/useProjectPhotos';
import { StatusBadge } from '@/components/StatusBadge';
import { UpdateTimeline } from '@/components/UpdateTimeline';
import { DocumentList } from '@/components/DocumentList';
import { ClientStageChecklist } from '@/components/ClientStageChecklist';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProjectGallery } from '@/components/ProjectGallery';
import { ClientApprovals } from '@/components/ClientApprovals';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { MentionTextarea } from '@/components/MentionTextarea';
import { EmptyState } from '@/components/EmptyState';
import { SuccessAnimation } from '@/components/SuccessAnimation';
import { LoadingState } from '@/components/loading/LoadingState';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Camera, ChevronDown, ClipboardList, FileText, Image, MessageSquare, Phone, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProjectDetailHero } from '@/components/client-project/ProjectDetailHero';
import { ProjectCallDialog } from '@/components/client-project/ProjectCallDialog';
import { ProjectLocationMap } from '@/components/ProjectLocationMap';
import { motion, AnimatePresence } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.02 } },
};

const ClientProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [comment, setComment] = useState('');
  const { toast } = useToast();
  useProjectStore();
  useChecklistStore();
  const addCommentMutation = useAddComment();
  const project = getStoreProjects().find(p => p.id === id);

  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(tabParam || 'updates');

  useEffect(() => {
    if (tabParam) setActiveTab(tabParam);
  }, [tabParam]);

  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Hydration delay for skeleton
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const { data: approvals } = useApprovals(id || '');
  const pendingApprovals = approvals?.filter(a => a.status === 'pending').length || 0;

  const photosQuery = useProjectPhotos(id || '');
  const photosData = photosQuery.data;
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const newPhotosCount = photosData?.filter(p => new Date(p.createdAt) > sevenDaysAgo).length || 0;

  async function handleGenerateReport() {
    if (!project) return;
    setGeneratingReport(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-report', {
        body: { projectId: project.id },
      });
      if (error) throw error;
      const blob = new Blob([data.html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      toast({ title: 'Relatório gerado', description: 'O relatório foi aberto em uma nova aba.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Erro ao gerar relatório', variant: 'destructive' });
    } finally {
      setGeneratingReport(false);
    }
  }

  if (!ready) {
    return <LoadingState variant="detail" audience="client" />;
  }

  if (!project) {
    return (
      <div className="p-6 md:p-8 text-center text-muted-foreground">
        <p>Projeto não encontrado.</p>
        <Link to="/client/projects" className="text-primary hover:underline text-sm mt-2 inline-block">← Voltar</Link>
      </div>
    );
  }

  const stages = getProjectStages(project.id);
  const timeline = getProjectTimeline(project.id).filter(e => e.isClientVisible);
  const documents = getProjectDocuments(project.id);
  const projectCalls = getProjectCalls(project.id);
  const projectUpdates = getProjectUpdates(project.id);
  const progress = getProjectProgressWithChecklist(project.id);
  const currentStage = stages.find(s => s.id === project.currentStageId)
    || stages.find(s => s.status === 'in_progress')
    || stages.find(s => s.status === 'pending');
  const nextStage = stages.find(s => s.status === 'pending');
  const daysLeft = differenceInDays(new Date(project.deadline), new Date());

  const handleSendComment = () => {
    if (!comment.trim()) return;
    const latestUpdate = projectUpdates.find(u => u.isClientVisible);
    if (latestUpdate) {
      addCommentMutation.mutate({ updateId: latestUpdate.id, content: comment.trim() });
    }
    setComment('');
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 1200);
    toast({ title: 'Comentário enviado', description: 'Sua mensagem foi registrada.' });
  };

  const tabConfig = [
    { value: 'updates', label: 'Atualizações', icon: MessageSquare, count: timeline.length },
    { value: 'gallery', label: 'Galeria', icon: Camera, badge: newPhotosCount > 0 ? newPhotosCount : undefined, badgeColor: 'bg-primary' },
    { value: 'documents', label: 'Documentos', icon: FileText, count: documents.length },
    { value: 'calls', label: 'Chamadas', icon: Phone, count: projectCalls.length },
    { value: 'approvals', label: 'Aprovações', icon: ShieldCheck, badge: pendingApprovals > 0 ? pendingApprovals : undefined, badgeColor: 'bg-destructive' },
  ];

  return (
    <motion.div className="flex-1 flex flex-col w-full bg-background" initial="initial" animate="animate" variants={stagger}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col">
        
        <div className="flex-1 flex flex-col pb-24 md:pb-8">
          {/* Header Area (Now Scrollable) */}
          <motion.div variants={fadeUp} className="px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-6">
            <ProjectDetailHero
              project={project}
              stages={stages}
              progress={progress}
              currentStage={currentStage}
              nextStage={nextStage}
              daysLeft={daysLeft}
              generatingReport={generatingReport}
              onGenerateReport={handleGenerateReport}
            />

            <div className="relative w-full overflow-hidden pb-4">
              <TabsList className="inline-flex h-11 items-center justify-start rounded-full bg-muted/50 p-1 text-muted-foreground overflow-x-auto hide-scrollbar flex-nowrap w-full md:w-auto">
                {tabConfig.map(tab => {
                  const isActive = activeTab === tab.value;
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className={cn(
                        'relative flex items-center justify-center gap-2 h-9 px-4 transition-all duration-200 whitespace-nowrap min-w-fit outline-none rounded-full data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                        isActive 
                          ? 'text-foreground font-semibold' 
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="client-project-tabs"
                          className="absolute inset-0 bg-background rounded-full shadow-sm"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2">
                        <tab.icon className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive ? "text-primary" : "text-muted-foreground/60"
                        )} />
                        <span className="text-[13px] tracking-tight">{tab.label}</span>
                        {(tab.count !== undefined || tab.badge !== undefined) && (
                          <span className={cn(
                            'text-[10px] min-w-[18px] h-[18px] flex items-center justify-center rounded-full font-bold px-1.5 transition-colors ml-0.5',
                            isActive 
                              ? 'bg-primary/15 text-primary' 
                              : 'bg-muted-foreground/10 text-muted-foreground'
                          )}>
                            {tab.count ?? tab.badge}
                          </span>
                        )}
                      </span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>
          </motion.div>

          {/* Tab Content Area */}
          <div className="flex-1 flex flex-col space-y-6 p-5 md:px-7 py-6">
            <TabsContent value="updates" className="mt-0">
              <motion.div className="space-y-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                {/* Quick Comment box at top for faster access */}
                <div className="rounded-[6px] p-5 border border-border bg-card/60 backdrop-blur-xl shadow-sm mb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-[14px] font-semibold text-foreground tracking-tight">Dúvida ou feedback rápido?</h3>
                  </div>
                  <div className="relative">
                    <MentionTextarea
                      value={comment}
                      onChange={setComment}
                      members={getTeamMembers()}
                      placeholder="Escreva sua mensagem aqui. Use @ para marcar alguém da equipe..."
                      rows={2}
                      className="min-h-[80px] w-full resize-none rounded-[6px] border border-border/50 bg-muted/30 px-4 py-3 text-[14px] placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
                    />
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <Button size="sm" disabled={!comment.trim()} onClick={handleSendComment} className="h-8 px-4 text-[12px] font-bold rounded-full shadow-sm hover:scale-105 transition-transform active:scale-95">
                        Enviar
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="panel p-4 md:p-6">
                  <UpdateTimeline entries={timeline} />
                </div>
              </motion.div>
            </TabsContent>

            <TabsContent value="gallery" className="mt-0">
              <motion.div className="panel p-4 md:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                <ProjectGallery projectId={project.id} />
              </motion.div>
            </TabsContent>

            <TabsContent value="documents" className="mt-0">
              <motion.div className="panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                {documents.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="Nenhum documento"
                    description="Os documentos do seu projeto aparecerão aqui assim que forem enviados pela equipe."
                  />
                ) : (
                  <DocumentList documents={documents} />
                )}
              </motion.div>
            </TabsContent>

            <TabsContent value="calls" className="mt-0">
              <motion.div className="space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setCallDialogOpen(true)}>Solicitar Chamada</Button>
                </div>
                {projectCalls.length === 0 ? (
                  <div className="panel">
                    <EmptyState
                      icon={Phone}
                      title="Nenhuma chamada"
                      description="Agende uma chamada com a equipe para discutir o andamento do seu projeto."
                      actionLabel="Solicitar Chamada"
                      onAction={() => setCallDialogOpen(true)}
                    />
                  </div>
                ) : (
                  <div className="panel divide-y divide-border">
                    {projectCalls.map((call) => {
                      const attendeeNames = call.attendees.map((aid) => {
                        const member = getTeamMember(aid);
                        if (member) return member.name;
                        const cl = getStoreClients().find(c => c.id === aid);
                        return cl?.name || aid;
                      });

                      return (
                        <div key={call.id} className="flex items-center px-4 md:px-5 py-3 md:py-4 gap-3 md:gap-4 hover:bg-accent/40 transition-colors">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground">{call.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{call.notes || 'Sem notas'}</p>
                          </div>
                          <StatusBadge status={call.status} />

                          <div className="text-right shrink-0">
                            <p className="text-sm text-foreground">
                              {format(new Date(call.date), "dd MMM", { locale: ptBR })}
                            </p>
                            {call.duration && <p className="text-xs text-muted-foreground">{call.duration}min</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            </TabsContent>

            <TabsContent value="approvals" className="mt-0">
              <motion.div className="panel p-4 md:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                <ClientApprovals projectId={project.id} />
              </motion.div>
            </TabsContent>

            {/* Technical/Support Info Section (Map & Checklist) */}
            <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
              {project.latitude != null && project.longitude != null && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider ml-1">Localização</h3>
                  <ProjectLocationMap project={project} />
                </div>
              )}
              
              {stages.some(s => s.checklist && s.checklist.length > 0) && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider ml-1">Progresso por Checklist</h3>
                  <div className="panel p-4 bg-card border border-border rounded-[6px]">
                    <ClientStageChecklist stages={stages} />
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </Tabs>

      <ProjectCallDialog
        open={callDialogOpen}
        onOpenChange={setCallDialogOpen}
        projectId={project.id}
      />
      <SuccessAnimation show={showSuccess} message="Comentário enviado!" />
    </motion.div>
  );
};

export default ClientProjectDetail;
