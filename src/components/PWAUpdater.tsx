import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Zap } from 'lucide-react';
import { useEffect } from 'react';

export function PWAUpdater() {
  const {
    needRefresh: [needUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registered:', r);
    },
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  // Push body down if the banner is visible
  useEffect(() => {
    if (needUpdate) {
      document.body.style.paddingTop = '48px';
    } else {
      document.body.style.paddingTop = '0px';
    }
    return () => {
      document.body.style.paddingTop = '0px';
    };
  }, [needUpdate]);

  if (!needUpdate) return null;

  const version = import.meta.env.VITE_APP_VERSION || "1.5.0";

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-12 bg-[#001d3d] text-white px-4 flex items-center justify-between shadow-md transition-all animate-in slide-in-from-top-full duration-300">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-500/20 text-blue-400">
          <Zap className="h-3.5 w-3.5 fill-current" />
        </div>
        <p className="text-sm font-medium">
          KLIA {version} está disponível! Atualize para acessar os novos recursos.
        </p>
      </div>
      
      <Button 
        size="sm" 
        className="h-8 text-xs font-semibold bg-white text-[#001d3d] hover:bg-slate-100 transition-colors shadow-sm"
        onClick={() => updateServiceWorker(true)}
      >
        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
        Atualizar Agora
      </Button>
    </div>
  );
}
