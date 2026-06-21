import { useEffect, useState } from 'react';
import { processOfflinePhotoQueue, getOfflinePhotoQueue } from '@/lib/offlineQueue';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function OfflineSyncManager() {
  const qc = useQueryClient();
  const [pendingCount, setPendingCount] = useState(0);

  // Monitora a fila IndexedDB para atualizar a UI
  useEffect(() => {
    const checkQueue = async () => {
      const queue = await getOfflinePhotoQueue();
      setPendingCount(queue.length);
    };

    checkQueue();
    window.addEventListener('offline-queue-updated', checkQueue);
    return () => window.removeEventListener('offline-queue-updated', checkQueue);
  }, []);

  // Previne a Falha Silenciosa de "Fechar Aba Sem Salvar"
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pendingCount > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [pendingCount]);

  useEffect(() => {
    const handleSync = async () => {
      // Pequeno timer para aguardar a conexão estabilizar
      setTimeout(async () => {
        try {
          await processOfflinePhotoQueue();
          // Forçamos o refetch caso alguma foto tenha subido
          qc.invalidateQueries({ queryKey: ['project_photos'] });
        } catch (err) {
          console.error("Falha ao sincronizar as fotos pendentes", err);
        }
      }, 3000);
    };

    // 1. Tenta ao abrir o app
    if (navigator.onLine) {
      handleSync();
    }

    // 2. Tenta quando a rede for re-estabelecida
    const onOnline = () => {
      toast.info("Conexão detectada. Sincronizando fila...");
      handleSync();
    };

    window.addEventListener('online', onOnline);

    return () => {
      window.removeEventListener('online', onOnline);
    };
  }, [qc]);

  if (pendingCount === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-amber-500/90 backdrop-blur-sm text-white px-4 py-2 rounded-full shadow-lg text-xs font-medium animate-pulse flex items-center gap-2 pointer-events-none">
      <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></div>
      {pendingCount} foto{pendingCount > 1 ? 's' : ''} aguardando rede...
    </div>
  );
}
