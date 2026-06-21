import { supabase } from '@/integrations/supabase/client';

export async function openSignedUrl(url: string, bucketName: string = 'company-assets', fallbackDownloadName?: string) {
  let path = '';
  let isExternal = false;

  if (url.startsWith('private:')) {
    path = url.replace('private:', '');
  } else if (url.includes(`/public/${bucketName}/`)) {
    path = url.split(`/public/${bucketName}/`)[1];
  } else {
    isExternal = true;
  }

  if (isExternal) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(path, 600, { download: !!fallbackDownloadName });

    if (error) throw error;
    
    if (data?.signedUrl) {
      if (fallbackDownloadName) {
        const a = document.createElement('a');
        a.href = data.signedUrl;
        a.download = fallbackDownloadName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } catch (error) {
    console.error('Erro ao gerar Signed URL:', error);
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
