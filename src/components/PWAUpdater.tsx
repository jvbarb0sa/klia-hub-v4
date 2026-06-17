import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { RefreshCw, ArrowUpCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export function PWAUpdater() {
  const [persistentUpdate, setPersistentUpdate] = useState(false);

  const {
    needRefresh: [needUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registered:', r);
      if (r) {
        // Checar por atualizações a cada 1 minuto (extra rápido)
        setInterval(() => {
          if (r.waiting) return; // Se já tem atualização esperando, não checa de novo para não bugar o estado
          r.update();
        }, 60 * 1000);

        // Também checar imediatamente quando a aba/janela ganhar foco
        window.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && !r.waiting) {
            r.update();
          }
        });
      }
    },
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  // Garante que se a barra apareceu, ela não vai sumir sozinha por causa de re-renders ou re-checagens do SW
  useEffect(() => {
    if (needUpdate) {
      localStorage.setItem('hasPendingUpdate', 'true');
      setPersistentUpdate(true);
    }
  }, [needUpdate]);

  useEffect(() => {
    if (localStorage.getItem('hasPendingUpdate') === 'true') {
      setPersistentUpdate(true);
    }
  }, []);

  if (!persistentUpdate && !needUpdate) return null;

  const version = import.meta.env.VITE_APP_VERSION || "1.5.9";

  return (
    <div className="sticky top-0 w-full z-[99999] bg-emerald-600 dark:bg-emerald-700 text-white shadow-md flex items-center justify-between px-4 sm:px-6 py-2.5 transition-all animate-in slide-in-from-top fade-in duration-300">
      
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <ArrowUpCircle className="h-5 w-5 flex-shrink-0 text-emerald-100" />

        <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 text-left">
          <p className="text-sm font-semibold tracking-tight">
            Nova versão disponível <span className="font-mono text-[10px] ml-1 px-1.5 py-0.5 bg-emerald-700 dark:bg-emerald-800 rounded-full">{version}</span>
          </p>
          <span className="text-xs text-emerald-400 hidden sm:inline">•</span>
          <p className="text-xs text-emerald-50 font-medium">
            Atualize para acessar melhorias de performance e estabilidade.
          </p>
        </div>
      </div>
      
      <Button 
        size="sm" 
        className="shrink-0 h-8 rounded-full text-xs font-bold bg-white text-emerald-700 hover:bg-emerald-50 border-none shadow-sm transition-all hover:scale-[1.02] active:scale-95 px-4 ml-3"
        onClick={() => {
          localStorage.removeItem('hasPendingUpdate');
          // Chama a atualização do Service Worker que forçará o reload da página
          updateServiceWorker(true);
        }}
      >
        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
        Atualizar
      </Button>
    </div>
  );
}
