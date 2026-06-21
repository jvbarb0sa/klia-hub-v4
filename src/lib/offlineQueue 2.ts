import { get, set } from 'idb-keyval';
import { supabase } from '@/integrations/supabase/client';
import imageCompression from 'browser-image-compression';

export interface OfflinePhotoJob {
  id: string;
  projectId: string;
  stageId: string | null;
  caption: string | null;
  file: File;
  uploadedBy: string;
  timestamp: number;
  retries: number;
}

const QUEUE_KEY = 'offline-photos-queue';

/**
 * Adiciona um Job de foto à fila offline usando IndexedDB
 */
export async function addPhotoToOfflineQueue(jobData: Omit<OfflinePhotoJob, 'id' | 'timestamp' | 'retries'>) {
  const currentQueue = await getOfflinePhotoQueue();
  
  let finalFile = jobData.file;
  
  // Esmagamento da Foto para 1MB (Redução de custo de banda e Storage)
  if (finalFile.type.startsWith('image/')) {
    try {
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
      };
      finalFile = await imageCompression(finalFile, options);
    } catch (error) {
      console.error('Falha na compressão da imagem:', error);
      // Fallback para o original se a compressão estourar a memória (raro, mas seguro)
    }
  }

  const newJob: OfflinePhotoJob = {
    ...jobData,
    file: finalFile,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    retries: 0,
  };

  await set(QUEUE_KEY, [...currentQueue, newJob]);
  
  // Opcional: dispara um evento customizado pro hook atualizar a UI
  window.dispatchEvent(new Event('offline-queue-updated'));
}

/**
 * Retorna todos os jobs pendentes
 */
export async function getOfflinePhotoQueue(): Promise<OfflinePhotoJob[]> {
  try {
    const queue = await get<OfflinePhotoJob[]>(QUEUE_KEY);
    return queue || [];
  } catch (error) {
    console.error('Erro ao ler fila offline do IndexedDB:', error);
    return [];
  }
}

/**
 * Atualiza um job existente (ex: incremento de retries)
 */
async function updateJobInQueue(updatedJob: OfflinePhotoJob) {
  const queue = await getOfflinePhotoQueue();
  const index = queue.findIndex(j => j.id === updatedJob.id);
  if (index > -1) {
    queue[index] = updatedJob;
    await set(QUEUE_KEY, queue);
    window.dispatchEvent(new Event('offline-queue-updated'));
  }
}

/**
 * Remove o job da fila após sucesso
 */
async function removePhotoFromQueue(jobId: string) {
  const queue = await getOfflinePhotoQueue();
  const filtered = queue.filter(job => job.id !== jobId);
  await set(QUEUE_KEY, filtered);
  window.dispatchEvent(new Event('offline-queue-updated'));
}

/**
 * Processa a fila um por um. Deve ser chamado quando tiver rede.
 * Ignora e aumenta contador de retry se a request falhar por rede.
 */
export async function processOfflinePhotoQueue() {
  if (!navigator.onLine) return; // Segurança dupla

  const queue = await getOfflinePhotoQueue();
  if (queue.length === 0) return;

  // Processamos de maneira síncrona/sequencial para não afogar a rede mobile fraca
  for (const job of queue) {
    try {
      // Re-verificamos rede a cada iteração, pra interromper caso caia no meio
      if (!navigator.onLine) break;

      const ext = job.file.name.split('.').pop() || 'jpg';
      const path = `${job.projectId}/${crypto.randomUUID()}.${ext}`;

      // 1. Upload Storage
      const { error: uploadErr } = await supabase.storage
        .from('project-photos')
        .upload(path, job.file, { upsert: true });

      if (uploadErr) throw uploadErr;

      // Pegamos url pública porque nesse bucket ainda temos suporte ou a url_base...
      // NOTA: O script de storage alterado afeta payment-proofs e company-assets,
      // 'project-photos' não estava no script de privacy bucket. Continuamos com getPublicUrl.
      const { data: urlData } = supabase.storage
        .from('project-photos')
        .getPublicUrl(path);

      // 2. Insert DB
      const { error: dbError } = await supabase.from('project_photos').insert({
        project_id: job.projectId,
        stage_id: job.stageId || null,
        url: urlData.publicUrl,
        caption: job.caption || null,
        uploaded_by: job.uploadedBy,
      });

      if (dbError) throw dbError;

      // 3. Sucesso! Removendo do IDB
      await removePhotoFromQueue(job.id);
      
    } catch (error) {
      console.error(`Erro ao processar job ${job.id}:`, error);
      // Incrementa os retries
      job.retries += 1;
      
      // Se falhou por motivos que não de rede 5+ vezes, descarta (ex: UUID duplication raro ou auth expirado).
      if (job.retries >= 5) {
         console.warn(`Descartando job ${job.id} após 5 tentativas falhas.`, job);
         await removePhotoFromQueue(job.id);
      } else {
         await updateJobInQueue(job);
      }
    }
  }
}
