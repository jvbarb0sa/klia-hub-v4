import { useState, useMemo } from 'react';
import { useProjectPhotos, ProjectPhoto } from '@/hooks/useProjectPhotos';
import { getProjectStages } from '@/stores/projectStore';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Camera, ChevronLeft, ChevronRight, Columns, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

interface ProjectGalleryProps {
  projectId: string;
}

export function ProjectGallery({ projectId }: ProjectGalleryProps) {
  const { data: photos, isLoading } = useProjectPhotos(projectId);
  const stages = getProjectStages(projectId);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelection, setCompareSelection] = useState<[ProjectPhoto | null, ProjectPhoto | null]>([null, null]);
  const [showCompare, setShowCompare] = useState(false);

  const flatPhotos = useMemo(() => photos || [], [photos]);

  const grouped = useMemo(() => {
    const stageMap = new Map(stages.map(s => [s.id, s.name]));
    const groups: { stageName: string; photos: ProjectPhoto[] }[] = [];
    const byStage = new Map<string, ProjectPhoto[]>();
    const noStage: ProjectPhoto[] = [];

    for (const photo of flatPhotos) {
      if (photo.stageId) {
        const arr = byStage.get(photo.stageId) || [];
        arr.push(photo);
        byStage.set(photo.stageId, arr);
      } else {
        noStage.push(photo);
      }
    }

    for (const stage of stages) {
      const stagePhotos = byStage.get(stage.id);
      if (stagePhotos && stagePhotos.length > 0) {
        groups.push({ stageName: stage.name, photos: stagePhotos });
      }
    }

    if (noStage.length > 0) {
      groups.push({ stageName: 'Geral', photos: noStage });
    }

    return groups;
  }, [flatPhotos, stages]);

  const openLightbox = (photo: ProjectPhoto) => {
    if (compareMode) {
      handleCompareSelect(photo);
      return;
    }
    const idx = flatPhotos.findIndex(p => p.id === photo.id);
    setLightboxIndex(idx >= 0 ? idx : null);
  };

  const navigateLightbox = (dir: -1 | 1) => {
    if (lightboxIndex === null) return;
    const next = lightboxIndex + dir;
    if (next >= 0 && next < flatPhotos.length) setLightboxIndex(next);
  };

  function handleCompareSelect(photo: ProjectPhoto) {
    if (compareSelection[0]?.id === photo.id) {
      setCompareSelection([null, compareSelection[1]]);
      return;
    }
    if (compareSelection[1]?.id === photo.id) {
      setCompareSelection([compareSelection[0], null]);
      return;
    }
    if (!compareSelection[0]) {
      setCompareSelection([photo, compareSelection[1]]);
    } else if (!compareSelection[1]) {
      setCompareSelection([compareSelection[0], photo]);
      setShowCompare(true);
    } else {
      setCompareSelection([photo, null]);
    }
  }

  function exitCompareMode() {
    setCompareMode(false);
    setCompareSelection([null, null]);
    setShowCompare(false);
  }

  function getPhotoSelectionIndex(photo: ProjectPhoto): number | null {
    if (compareSelection[0]?.id === photo.id) return 1;
    if (compareSelection[1]?.id === photo.id) return 2;
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (flatPhotos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="h-14 w-14 rounded-[6px] bg-muted flex items-center justify-center mb-4">
          <Camera className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground mb-1">Nenhuma foto registrada ainda</p>
        <p className="text-xs text-muted-foreground">As fotos da obra aparecerão aqui conforme forem registradas pela equipe.</p>
      </div>
    );
  }

  const currentPhoto = lightboxIndex !== null ? flatPhotos[lightboxIndex] : null;
  const currentStageName = currentPhoto?.stageId
    ? stages.find(s => s.id === currentPhoto.stageId)?.name || ''
    : 'Geral';

  return (
    <>
      {/* Compare mode toggle */}
      {flatPhotos.length >= 2 && (
        <div className="flex items-center justify-between mb-4">
          <div>
            {compareMode && (
              <p className="text-xs text-muted-foreground">
                Selecione 2 fotos para comparar
                {compareSelection[0] && !compareSelection[1] && ' (1 de 2 selecionada)'}
              </p>
            )}
          </div>
          <Button
            size="sm"
            variant={compareMode ? 'default' : 'outline'}
            onClick={() => compareMode ? exitCompareMode() : setCompareMode(true)}
            className="gap-1.5"
          >
            <Columns className="h-3.5 w-3.5" />
            {compareMode ? 'Cancelar' : 'Antes × Depois'}
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {grouped.map((group) => (
          <div key={group.stageName}>
            <h3 className="text-[13px] font-semibold text-foreground mb-3">{group.stageName}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 md:gap-3">
              {group.photos.map((photo) => {
                const selIdx = compareMode ? getPhotoSelectionIndex(photo) : null;
                return (
                  <button
                    key={photo.id}
                    onClick={() => openLightbox(photo)}
                    className={cn(
                      'group relative aspect-square rounded-lg overflow-hidden bg-muted border transition-all focus:outline-none focus:ring-2 focus:ring-ring',
                      compareMode && selIdx ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/40'
                    )}
                  >
                    <OptimizedImage
                      src={photo.url}
                      alt={photo.caption || 'Foto da obra'}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {compareMode && selIdx && (
                      <div className="absolute top-2 left-2 h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-[11px] font-semibold text-primary-foreground">{selIdx}</span>
                      </div>
                    )}
                    {photo.caption && !compareMode && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                        <p className="text-[11px] text-white leading-tight line-clamp-2">{photo.caption}</p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Native-like Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && currentPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-md"
          >
            {/* Header / Actions */}
            <div className="absolute top-0 inset-x-0 z-50 flex justify-end p-4 bg-gradient-to-b from-black/60 to-transparent pointer-events-none">
              <button
                onClick={() => setLightboxIndex(null)}
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors pointer-events-auto backdrop-blur-md"
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>

            {/* Main Image Area with Drag */}
            <div className="flex-1 relative flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentPhoto.id}
                  initial={{ opacity: 0, scale: 0.95, x: 20 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95, x: -20 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={1}
                  onDragEnd={(e, { offset, velocity }) => {
                    const swipeThreshold = 50;
                    if (offset.x > swipeThreshold) {
                      navigateLightbox(-1);
                    } else if (offset.x < -swipeThreshold) {
                      navigateLightbox(1);
                    }
                  }}
                  src={currentPhoto.url}
                  alt={currentPhoto.caption || ''}
                  className="max-w-full max-h-full object-contain rounded cursor-grab active:cursor-grabbing"
                />
              </AnimatePresence>

              {/* Navigation Arrows (Desktop mostly) */}
              {lightboxIndex > 0 && (
                <button 
                  onClick={() => navigateLightbox(-1)} 
                  className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/5 hover:bg-white/20 hidden md:flex items-center justify-center transition-colors backdrop-blur-md"
                >
                  <ChevronLeft className="h-8 w-8 text-white" />
                </button>
              )}
              {lightboxIndex < flatPhotos.length - 1 && (
                <button 
                  onClick={() => navigateLightbox(1)} 
                  className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/5 hover:bg-white/20 hidden md:flex items-center justify-center transition-colors backdrop-blur-md"
                >
                  <ChevronRight className="h-8 w-8 text-white" />
                </button>
              )}
            </div>

            {/* Footer / Info */}
            <div className="shrink-0 px-5 py-6 bg-gradient-to-t from-black/80 to-transparent flex items-end justify-between gap-4 z-50">
              <div className="min-w-0 flex-1">
                {currentPhoto.caption && <p className="text-base font-medium text-white mb-1 line-clamp-2">{currentPhoto.caption}</p>}
                <p className="text-sm text-white/70">
                  {currentStageName} · {format(new Date(currentPhoto.createdAt), "dd MMM yyyy", { locale: ptBR })}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-mono text-white/50 tracking-widest bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                  {(lightboxIndex ?? 0) + 1} / {flatPhotos.length}
                </p>
              </div>
            </div>

            {/* Mobile Swipe Hint */}
            <div className="absolute bottom-24 left-0 right-0 flex justify-center md:hidden pointer-events-none opacity-50">
               <span className="text-white text-[10px] uppercase tracking-widest bg-black/40 px-3 py-1 rounded-full backdrop-blur-sm">
                 Deslize p/ os lados
               </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compare dialog */}
      <Dialog open={showCompare} onOpenChange={(o) => { if (!o) { setShowCompare(false); setCompareSelection([null, null]); setCompareMode(false); } }}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-none sm:rounded-[6px] overflow-hidden [&>button]:hidden">
          {compareSelection[0] && compareSelection[1] && (
            <div className="relative flex flex-col h-[90vh]">
              <button
                onClick={() => { setShowCompare(false); setCompareSelection([null, null]); setCompareMode(false); }}
                className="absolute top-3 right-3 z-dropdown h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="h-5 w-5 text-white" />
              </button>

              {/* Header */}
              <div className="shrink-0 px-5 py-3 bg-black/60 text-center">
                <p className="text-sm font-semibold text-white">Comparativo Antes × Depois</p>
              </div>

              {/* Side by side */}
              <div className="flex-1 flex min-h-0">
                {[compareSelection[0], compareSelection[1]].map((photo, i) => {
                  const sName = photo!.stageId ? stages.find(s => s.id === photo!.stageId)?.name || 'Geral' : 'Geral';
                  return (
                    <div key={photo!.id} className={cn('flex-1 flex flex-col', i === 0 && 'border-r border-white/10')}>
                      <div className="flex-1 flex items-center justify-center p-3 min-h-0">
                        <OptimizedImage src={photo!.url} alt={photo!.caption || ''} className="max-w-full max-h-full object-contain rounded" />
                      </div>
                      <div className="shrink-0 px-4 py-2 bg-black/40 text-center">
                        <p className="text-[11px] text-white/80 font-medium">{i === 0 ? 'ANTES' : 'DEPOIS'}</p>
                        <p className="text-[10px] text-white/50">
                          {sName} · {format(new Date(photo!.createdAt), "dd MMM yyyy", { locale: ptBR })}
                        </p>
                        {photo!.caption && <p className="text-[10px] text-white/60 truncate mt-0.5">{photo!.caption}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
