import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Sparkles } from 'lucide-react';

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

  if (!needUpdate) return null;

  const version = import.meta.env.VITE_APP_VERSION || "1.5.1";

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-tour w-max max-w-[95vw] bg-[#DFFFAE]/90 backdrop-blur-xl border border-[#D4DCC7]/80 shadow-[0_8px_30px_rgb(15,53,43,0.15)] rounded-full p-1.5 flex items-center gap-3 transition-all animate-in slide-in-from-top-8 fade-in zoom-in-95 duration-500">
      
      <div className="flex items-center justify-center h-10 w-10 ml-0.5 rounded-full bg-[#224E42]/10 text-[#224E42] relative">
        <Sparkles className="h-5 w-5 relative z-base" />
      </div>

      <div className="flex flex-col pr-3 text-left">
        <div className="flex items-center gap-2.5">
          <p className="text-[14px] font-semibold tracking-tight text-[#0F352B]">
            Nova versão disponível
          </p>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-[#224E42]/15 text-[#0F352B] font-bold border border-[#224E42]/10">
            {version}
          </span>
        </div>
        <p className="text-[12px] font-medium text-[#224E42]/80 hidden sm:block mt-0.5">
          Atualize agora para ter acesso às melhorias.
        </p>
      </div>
      
      <Button 
        size="sm" 
        className="h-10 rounded-full text-[12px] font-bold tracking-wide bg-[#0F352B] text-[#DFFFAE] hover:bg-[#224E42] transition-all hover:scale-[1.02] active:scale-95 px-6 ml-1 shadow-sm"
        onClick={() => updateServiceWorker(true)}
      >
        <RefreshCw className="mr-2 h-3.5 w-3.5" />
        ATUALIZAR
      </Button>
    </div>
  );
}
