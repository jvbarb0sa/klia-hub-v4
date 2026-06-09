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
import { Camera, ChevronDown, ClipboardList, FileText, Image, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProjectDetailHero } from '@/components/client-project/ProjectDetailHero';
import { ProjectCallDialog } from '@/components/client-project/ProjectCallDialog';
import { ProjectLocationMap } from '@/components/ProjectLocationMap';
import { motion } from 'framer-motion';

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
    <motion.div className="p-5 md:p-8 space-y-6" initial="initial" animate="animate" variants={stagger}>
      <motion.div variants={fadeUp}>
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
      </motion.div>

      {/* Localização da obra */}
      {project.latitude != null && project.longitude != null && (
        <motion.div variants={fadeUp}>
          <ProjectLocationMap project={project} />
        </motion.div>
      )}

      {/* Checklist read-only */}
      {stages.some(s => s.checklist && s.checklist.length > 0) && (
        <motion.div variants={fadeUp}>
          <Collapsible className="rounded-[6px] border border-border bg-card overflow-hidden">
            <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2.5 cursor-pointer hover:bg-accent/40 transition-colors group">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-[13px] font-medium text-foreground">Checklist das etapas</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {stages.filter(s => s.checklist && s.checklist.length > 0).length}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="border-t border-border px-4 py-4">
                <ClientStageChecklist stages={stages} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </motion.div>
      )}

      {/* Timeline - collapsible */}
      <motion.div variants={fadeUp}>
        <Collapsible className="rounded-[6px] border border-border bg-card overflow-hidden">
          <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2.5 cursor-pointer hover:bg-accent/40 transition-colors group">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[13px] font-medium text-foreground">Atualizações</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {timeline.length}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="border-t border-border px-4 py-4">
              <UpdateTimeline entries={timeline} />
              <div className="mt-4 md:mt-6 pt-4 border-t border-border">
                <p className="text-sm font-medium text-foreground mb-2">Comentário</p>
                <MentionTextarea
                  value={comment}
                  onChange={setComment}
                  members={getTeamMembers()}
                  placeholder="Escreva sua dúvida ou use @ para mencionar..."
                  rows={3}
                  className="mb-3"
                />
                <Button size="sm" disabled={!comment.trim()} onClick={handleSendComment}>Enviar</Button>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Secondary tabs - premium pattern */}
      <motion.div variants={fadeUp}>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 w-full md:w-auto h-auto p-1 gap-1 bg-muted/50 border border-border/50 rounded-lg overflow-x-auto no-scrollbar flex-nowrap justify-start">
            {tabConfig.map(tab => {
              const isActive = activeTab === tab.value;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className={cn(
                    'flex items-center gap-2 relative py-2.5 px-4 transition-all duration-200 active:scale-[0.97] rounded-md whitespace-nowrap min-w-fit',
                    isActive 
                      ? 'bg-card text-foreground shadow-sm ring-1 ring-border/50' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-card/40'
                  )}
                >
                  <div className={cn(
                    'flex items-center justify-center rounded-md p-1 transition-colors',
                    isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground group-hover:bg-muted/80'
                  )}>
                    <tab.icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[13px] font-medium">{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={cn(
                      'text-[10px] px-1.5 py-0.5 rounded-full font-mono-data font-bold leading-none',
                      isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground/70'
                    )}>
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className={cn(
                      'flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow-sm animate-pulse',
                      tab.badgeColor
                    )}>
                      {tab.badge}
                    </span>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value="gallery">
            <motion.div className="panel p-4 md:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              <ProjectGallery projectId={project.id} />
            </motion.div>
          </TabsContent>

          <TabsContent value="documents">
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

          <TabsContent value="calls">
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

          <TabsContent value="approvals">
            <motion.div className="panel p-4 md:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              <ClientApprovals projectId={project.id} />
            </motion.div>
          </TabsContent>
        </Tabs>
      </motion.div>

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
