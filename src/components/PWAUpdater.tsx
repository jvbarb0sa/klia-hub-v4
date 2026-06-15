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

  const version = import.meta.env.VITE_APP_VERSION || "1.5.0";

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-max max-w-[95vw] bg-background/80 backdrop-blur-xl border border-border/60 shadow-2xl rounded-full p-1.5 flex items-center gap-3 transition-all animate-in slide-in-from-top-8 fade-in zoom-in-95 duration-500 hover:shadow-primary/10">
      
      <div className="flex items-center justify-center h-8 w-8 ml-1 rounded-full bg-primary/15 text-primary relative">
        <span className="absolute inset-0 rounded-full bg-primary/20 animate-ping opacity-75 duration-1000"></span>
        <Sparkles className="h-4 w-4 relative z-10" />
      </div>

      <div className="flex flex-col pr-2">
        <p className="text-[13px] font-bold tracking-tight text-foreground flex items-center gap-1.5">
          Nova versão disponível
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">{version}</span>
        </p>
        <p className="text-[11px] font-medium text-muted-foreground hidden sm:block">
          Atualize agora para ter acesso às melhorias.
        </p>
      </div>
      
      <Button 
        size="sm" 
        className="h-8 rounded-full text-[11px] font-bold uppercase tracking-wider bg-foreground text-background hover:bg-foreground/90 transition-all hover:scale-105 active:scale-95 px-5 shadow-sm ml-2 group"
        onClick={() => updateServiceWorker(true)}
      >
        <RefreshCw className="mr-2 h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180" />
        Atualizar
      </Button>
    </div>
  );
}
