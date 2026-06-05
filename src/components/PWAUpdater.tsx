import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export function PWAUpdater() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needUpdate, setNeedUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registered:', r);
    },
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  const close = () => {
    setOfflineReady(false);
    setNeedUpdate(false);
  };

  useEffect(() => {
    if (needUpdate) {
      toast({
        title: "Nova versão disponível",
        description: "Atualize para ver as novidades e melhorias do KLIA HUB.",
        action: (
          <Button 
            size="sm" 
            variant="default" 
            className="flex items-center gap-2"
            onClick={() => updateServiceWorker(true)}
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </Button>
        ),
        duration: 0,
      });
    }
  }, [needUpdate, updateServiceWorker]);

  return null;
}
