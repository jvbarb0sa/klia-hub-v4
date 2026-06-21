import { useState } from 'react';
import type { ProjectDocument } from '@/types';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Download, Eye, FileImage, FileText, FileType2, Map, Ruler, Trash2, Loader2 } from 'lucide-react';
import { useDeleteDocument } from '@/hooks/useSupabaseMutations';
import { supabase } from '@/integrations/supabase/client';

interface DocumentListProps {
  documents: ProjectDocument[];
  className?: string;
  canDelete?: boolean;
}

function isImageUrl(url: string) {
  return url.startsWith('blob:') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url);
}

const typeLabel: Record<string, string> = {
  contract: 'Contrato',
  technical: 'Técnico',
  report: 'Relatório',
  photo: 'Foto',
  other: 'Outro',
};

function getDocumentVisual(doc: ProjectDocument) {
  const name = doc.name.toLowerCase();
  const isPlan = /planta|projeto|layout|as built|diagrama|unifilar|dwg|cad/.test(name);
  const isPdf = /\.pdf($|\?)/i.test(doc.url) || name.endsWith('.pdf');

  if (isImageUrl(doc.url) && doc.url !== '#') return { icon: FileImage };
  if (isPlan || doc.type === 'technical') return { icon: isPlan ? Ruler : Map };
  if (isPdf || doc.type === 'contract' || doc.type === 'report') return { icon: FileType2 };
  return { icon: FileText };
}

function parseVersion(name: string): { base: string; version: number | null } {
  // Captura "v03", "V3", "_v2", "-v10" antes da extensão
  const m = name.match(/^(.*?)[\s._-]*v(\d{1,3})(\.[a-z0-9]+)?$/i);
  if (m) {
    const ext = m[3] || '';
    return { base: (m[1].trim() + ext).toLowerCase(), version: parseInt(m[2], 10) };
  }
  return { base: name.toLowerCase(), version: null };
}

function buildVersionMap(docs: ProjectDocument[]): Record<string, 'current' | 'superseded'> {
  const groups: Record<string, { id: string; version: number; uploadedAt: string }[]> = {};
  for (const d of docs) {
    const { base, version } = parseVersion(d.name);
    if (version === null) continue;
    (groups[base] ||= []).push({ id: d.id, version, uploadedAt: d.uploadedAt });
  }
  const map: Record<string, 'current' | 'superseded'> = {};
  for (const arr of Object.values(groups)) {
    if (arr.length < 2) continue;
    arr.sort((a, b) => b.version - a.version || b.uploadedAt.localeCompare(a.uploadedAt));
    map[arr[0].id] = 'current';
    for (let i = 1; i < arr.length; i++) map[arr[i].id] = 'superseded';
  }
  return map;
}

export function DocumentList({ documents, className, canDelete = true }: DocumentListProps) {
  const [previewDoc, setPreviewDoc] = useState<(ProjectDocument & { resolvedUrl?: string }) | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<ProjectDocument | null>(null);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const deleteMutation = useDeleteDocument();
  const versionMap = buildVersionMap(documents);

  if (!documents.length) {
    return (
      <div className={cn('text-center py-10 text-muted-foreground text-[13px]', className)}>
        Nenhum documento disponível.
      </div>
    );
  }

  const handleAction = async (doc: ProjectDocument, action: 'preview' | 'download') => {
    setLoadingActionId(`${doc.id}-${action}`);
    let path = '';
    let isExternal = false;

    if (doc.url.startsWith('private:')) {
      path = doc.url.replace('private:', '');
    } else if (doc.url.includes('/public/company-assets/')) {
      // Fallback para legados convertidos a Signed (caso o bucket seja fechado na console amanhã)
      path = doc.url.split('/public/company-assets/')[1];
    } else {
      isExternal = true;
    }

    try {
      let finalUrl = doc.url;
      
      if (!isExternal) {
        // Geramos o Link Assinado do bucket. Duração: 10 minutos (600s)
        const { data, error } = await supabase.storage
          .from('company-assets')
          .createSignedUrl(path, 600, { download: action === 'download' });
          
        if (error) throw error;
        finalUrl = data?.signedUrl || doc.url;
      }

      if (action === 'download') {
        const a = document.createElement('a');
        a.href = finalUrl;
        a.download = doc.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        setPreviewDoc({ ...doc, resolvedUrl: finalUrl });
      }
    } catch (err) {
      console.error('Erro ao gerar Signed URL:', err);
      // Fallback para tentar link direto se a Policy permitir temporariamente
      if (action === 'download') window.open(doc.url, '_blank');
      else setPreviewDoc({ ...doc, resolvedUrl: doc.url });
    } finally {
      setLoadingActionId(null);
    }
  };

  return (
    <TooltipProvider delayDuration={200}>
      <ul className={cn('divide-y divide-border', className)}>
        {documents.map((doc) => {
          const Icon = getDocumentVisual(doc).icon;
          const versionStatus = versionMap[doc.id];
          return (
            <HoverCard key={doc.id} openDelay={300} closeDelay={150}>
              <HoverCardTrigger asChild>
                <li
                  className="group flex items-center gap-3 px-4 py-2.5 hover:bg-accent/40 transition-colors duration-150 cursor-default"
                >
                  <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 shrink-0 rounded-[6px] border border-border bg-secondary/60 flex items-center justify-center group-hover:border-primary/20 group-hover:bg-primary/5 transition-colors">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" strokeWidth={1.8} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-foreground truncate">{doc.name}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground font-mono-data tabular-nums">
                      <span className="uppercase tracking-wider font-semibold text-muted-foreground/80">
                        {typeLabel[doc.type] || doc.type}
                      </span>
                      {versionStatus && (
                        <>
                          <span className="text-muted-foreground/40">·</span>
                          <span
                            className={cn(
                              'inline-flex items-center h-4 px-1.5 rounded-[4px] text-[9px] font-semibold uppercase tracking-wider border',
                              versionStatus === 'current'
                                ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                                : 'border-border text-muted-foreground/70 bg-secondary/40 line-through decoration-muted-foreground/40',
                            )}
                          >
                            {versionStatus === 'current' ? 'Vigente' : 'Substituído'}
                          </span>
                        </>
                      )}
                      {doc.size && <><span className="text-muted-foreground/40">·</span><span>{doc.size}</span></>}
                      <span className="text-muted-foreground/40">·</span>
                      <span>{format(new Date(doc.uploadedAt), 'dd/MM/yyyy')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => handleAction(doc, 'preview')}
                          disabled={loadingActionId === `${doc.id}-preview`}
                          className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                          aria-label="Visualizar"
                        >
                          {loadingActionId === `${doc.id}-preview` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>Visualizar</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => handleAction(doc, 'download')}
                          disabled={loadingActionId === `${doc.id}-download`}
                          className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                          aria-label="Baixar"
                        >
                          {loadingActionId === `${doc.id}-download` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>Baixar</TooltipContent>
                    </Tooltip>
                    {canDelete && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => setDeleteDoc(doc)}
                            className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-[6px] flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            aria-label="Excluir"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Excluir</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </li>
              </HoverCardTrigger>
              <HoverCardContent 
                side="left" 
                align="center" 
                sideOffset={24}
                className="w-72 p-0 overflow-hidden rounded-2xl border-border/50 bg-background/80 backdrop-blur-xl shadow-2xl z-50 animate-in zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
              >
                <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-8 flex flex-col items-center justify-center border-b border-border/40 relative">
                  <div className="absolute inset-0 bg-grid-white/10 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] dark:bg-grid-black/10" />
                  <Icon className="w-14 h-14 text-primary drop-shadow-md mb-3 relative z-10" strokeWidth={1} />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-primary/80 relative z-10">{typeLabel[doc.type] || doc.type}</span>
                </div>
                <div className="p-5 space-y-3">
                  <p className="text-[14px] font-semibold text-foreground line-clamp-2 leading-snug">{doc.name}</p>
                  <div className="flex flex-col gap-1.5 text-[12px] text-muted-foreground">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground/60">Data:</span>
                      <span className="font-medium">{format(new Date(doc.uploadedAt), "dd MMM yyyy")}</span>
                    </div>
                    {doc.size && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground/60">Tamanho:</span>
                        <span className="font-medium">{doc.size}</span>
                      </div>
                    )}
                    {versionStatus === 'superseded' && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground/60">Status:</span>
                        <span className="font-medium text-amber-500">Substituído</span>
                      </div>
                    )}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          );
        })}
      </ul>

      {/* Preview Dialog */}
      <Dialog open={!!previewDoc} onOpenChange={(open) => { if (!open) setPreviewDoc(null); }}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col rounded-[6px]">
          <DialogHeader>
            <DialogTitle className="truncate text-[15px] font-semibold">{previewDoc?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-auto rounded-[6px] bg-muted/30">
            {previewDoc && previewDoc.resolvedUrl && isImageUrl(previewDoc.url) ? (
              <img
                src={previewDoc.resolvedUrl}
                alt={previewDoc.name}
                className="w-full h-auto max-h-[70vh] object-contain mx-auto"
              />
            ) : previewDoc && previewDoc.resolvedUrl ? (
              <iframe
                src={previewDoc.resolvedUrl}
                title={previewDoc.name}
                className="w-full h-[70vh] border-0 rounded-[6px]"
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteDoc} onOpenChange={(open) => { if (!open) setDeleteDoc(null); }}>
        <AlertDialogContent className="rounded-[6px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <span className="font-medium text-foreground">{deleteDoc?.name}</span>? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteDoc) return;
                deleteMutation.mutate(
                  {
                    id: deleteDoc.id,
                    url: deleteDoc.url,
                    name: deleteDoc.name,
                    type: deleteDoc.type,
                    projectId: deleteDoc.projectId,
                  },
                  { onSuccess: () => setDeleteDoc(null) }
                );
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}
