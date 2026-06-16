import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { RefreshCw, ShieldCheck } from 'lucide-react';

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

  const version = import.meta.env.VITE_APP_VERSION || "1.5.0";

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] w-max max-w-[95vw] bg-[#0A0A0A]/95 backdrop-blur-2xl border border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.5)] rounded-full p-1.5 flex items-center gap-4 transition-all animate-in slide-in-from-top-8 fade-in zoom-in-95 duration-700">
      
      <div className="flex items-center justify-center h-9 w-9 ml-1 rounded-full bg-white/5 border border-white/10 text-white relative shadow-inner">
        <span className="absolute inset-0 rounded-full bg-white/20 animate-ping opacity-20 duration-1000"></span>
        <ShieldCheck className="h-4 w-4 relative z-10 opacity-90" />
      </div>

      <div className="flex flex-col pr-1 text-left">
        <p className="text-[13px] font-semibold tracking-tight text-white flex items-center gap-2.5">
          Atualização de Sistema
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-white/10 text-white/80 border border-white/10 shadow-inner">{version}</span>
        </p>
        <p className="text-[11.5px] font-medium text-white/50 hidden sm:block mt-0.5">
          Nova versão do KLIA Hub disponível.
        </p>
      </div>
      
      <Button 
        size="sm" 
        className="h-9 rounded-full text-[11.5px] font-bold tracking-widest uppercase bg-white text-black hover:bg-neutral-200 transition-all hover:scale-[1.02] active:scale-95 px-6 ml-2 group"
        onClick={() => updateServiceWorker(true)}
      >
        <RefreshCw className="mr-2 h-3.5 w-3.5 transition-transform duration-700 group-hover:rotate-180" />
        Atualizar
      </Button>
    </div>
  );
}
