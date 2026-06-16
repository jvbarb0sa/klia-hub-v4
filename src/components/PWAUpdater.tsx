import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { RefreshCw, ArrowUpCircle } from 'lucide-react';

export function PWAUpdater() {
  const {
    needRefresh: [needUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registered:', r);
      if (r) {
        // Checar por atualizações a cada 1 minuto (extra rápido)
        setInterval(() => {
          r.update();
        }, 60 * 1000);

        // Também checar imediatamente quando a aba/janela ganhar foco
        window.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            r.update();
          }
        });
      }
    },
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  if (!needUpdate) return null;

  const version = import.meta.env.VITE_APP_VERSION || "1.5.1";

  return (
    <div className="fixed bottom-4 sm:bottom-auto sm:top-6 left-1/2 -translate-x-1/2 z-tour w-[calc(100vw-2rem)] sm:w-max max-w-2xl bg-emerald-50/95 dark:bg-[#0F1C16]/95 backdrop-blur-xl border border-emerald-200/60 dark:border-emerald-800/40 shadow-sm rounded-[20px] sm:rounded-full p-2.5 sm:p-1.5 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 transition-all animate-in slide-in-from-bottom-8 sm:slide-in-from-top-8 fade-in zoom-in-95 duration-500">
      
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <div className="flex-shrink-0 flex items-center justify-center h-10 w-10 sm:h-10 sm:h-8 sm:w-8 sm:ml-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400">
          <ArrowUpCircle className="h-4 w-4" />
        </div>

        <div className="flex flex-col flex-1 text-left">
          <div className="flex items-center gap-2">
            <p className="text-[13px] sm:text-sm font-semibold tracking-tight text-emerald-950 dark:text-emerald-50">
              Nova versão disponível
            </p>
            <span className="text-[10px] leading-none font-mono px-1.5 py-0.5 rounded-full bg-emerald-200/50 dark:bg-emerald-800/40 text-emerald-800 dark:text-emerald-300 font-medium">
              {version}
            </span>
          </div>
          <p className="text-[12px] font-medium text-emerald-700/80 dark:text-emerald-400/70 mt-0.5">
            Atualize para acessar melhorias de performance, estabilidade e experiência.
          </p>
        </div>
      </div>
      
      <Button 
        size="sm" 
        className="w-full sm:w-auto h-9 sm:h-10 sm:h-8 rounded-xl sm:rounded-full text-xs font-semibold tracking-wide bg-emerald-800 text-white hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-all hover:scale-[1.02] active:scale-95 px-5 sm:mr-0.5 shadow-none"
        onClick={() => updateServiceWorker(true)}
      >
        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
        Atualizar
      </Button>
    </div>
  );
}
