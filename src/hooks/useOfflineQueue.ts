import { useState, useEffect } from 'react';
import { getOfflinePhotoQueue, OfflinePhotoJob } from '@/lib/offlineQueue';

export function useOfflineQueue() {
  const [queue, setQueue] = useState<OfflinePhotoJob[]>([]);

  const refresh = async () => {
    const q = await getOfflinePhotoQueue();
    setQueue(q);
  };

  useEffect(() => {
    // Carrega o initial state do IndexedDB
    refresh();
    
    // Escuta atualizações (adição ou remoção) da fila por outros componentes
    const handleUpdate = () => refresh();
    window.addEventListener('offline-queue-updated', handleUpdate);
    
    return () => window.removeEventListener('offline-queue-updated', handleUpdate);
  }, []);

  return {
    queue,
    pendingCount: queue.length,
  };
}
