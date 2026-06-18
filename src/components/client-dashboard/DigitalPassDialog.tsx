import React, { useState } from 'react';
import { Smartphone, QrCode, CheckCircle2, Scissors } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useHaptics } from '@/hooks/useHaptics';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalTrigger,
} from '@/components/ui/responsive-modal';
import { Button } from '@/components/ui/button';
import { QRCodeBlock } from '@/components/ui/qr-code';

interface DigitalPassDialogProps {
  projectId?: string;
  trigger?: React.ReactNode;
}

export function DigitalPassDialog({ projectId, trigger }: DigitalPassDialogProps) {
  // Em um cenário real, você geraria um token de acesso para a visão pública
  const passUrl = projectId 
    ? `${window.location.origin}/client/projects/${projectId}?view=mobile` 
    : `${window.location.origin}/client/projects?view=mobile`;

  const [isTorn, setIsTorn] = useState(false);
  const haptics = useHaptics();

  const handleTear = () => {
    if (!isTorn) {
      haptics.trigger('heavy');
      setIsTorn(true);
      setTimeout(() => haptics.trigger('success'), 600);
    }
  };

  React.useEffect(() => {
    // Simular validação automática do QR Code (só para testes de interface)
    if (!isTorn) {
      const timer = setTimeout(() => {
        handleTear();
      }, 5000); // 5 segundos para rasgar automaticamente
      return () => clearTimeout(timer);
    }
  }, [isTorn]);

  return (
    <ResponsiveModal>
      <ResponsiveModalTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2 rounded-[6px] h-9 text-[13px] border-border/60 bg-card hover:bg-accent/40 shadow-none">
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">Passe Digital</span>
          </Button>
        )}
      </ResponsiveModalTrigger>
      <ResponsiveModalContent className="sm:max-w-[380px] p-0 overflow-hidden border-border/60 bg-background/95 backdrop-blur-xl">
        <ResponsiveModalHeader className="pt-6 px-6 pb-2">
          <ResponsiveModalTitle className="flex items-center gap-2 text-foreground">
            <Smartphone className="w-4 h-4 text-primary" />
            <span className="text-[15px] font-medium">Passe Digital</span>
          </ResponsiveModalTitle>
        </ResponsiveModalHeader>

        <div className="relative flex flex-col items-center pb-8 pt-4 px-6 bg-muted/20 md:bg-transparent min-h-[500px] justify-center">
          
          {/* Success Background (Revealed when torn) */}
          <div className={cn("absolute inset-0 flex flex-col items-center justify-center transition-all duration-700", isTorn ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none")}>
            <motion.div 
              initial={false}
              animate={isTorn ? { scale: [0, 1.2, 1], rotate: [0, 15, 0] } : { scale: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-20 w-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-5"
            >
              <CheckCircle2 className="h-10 w-10" />
            </motion.div>
            <h3 className="text-2xl font-bold text-foreground tracking-tight">Acesso Validado</h3>
            <p className="text-muted-foreground text-[14px] mt-1.5 font-medium">O dispositivo foi conectado à obra.</p>
            <Button variant="ghost" className="mt-8 text-[13px] text-muted-foreground hover:text-foreground" onClick={(e) => { e.stopPropagation(); setIsTorn(false); }}>
              Gerar novo passe
            </Button>
          </div>

          {/* Apple Wallet Style Ticket */}
          <div className={cn("relative w-full max-w-[300px] flex flex-col mx-auto transition-all duration-500", isTorn ? "pointer-events-none" : "")}>
            
            {/* Top Piece */}
            <motion.div 
              animate={isTorn ? { y: -5, opacity: 0, rotate: 1 } : { y: 0, opacity: 1, rotate: 0 }}
              transition={{ duration: 1.5, ease: [0.3, 0, 0.2, 1] }}
              className="relative shadow-2xl rounded-t-[20px] flex flex-col overflow-hidden isolate"
            >
              {/* Top Section */}
              <div className="bg-[#1C1C1E] text-white p-6 relative">
                <div className="flex justify-between items-center mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center">
                      <Smartphone className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-semibold tracking-tight text-[15px]">KLIA HUB</span>
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-[0.15em] text-white/50">PASSE</span>
                </div>
                <div className="space-y-0.5">
                  <p className="text-white/60 text-[11px] uppercase font-medium tracking-wider">Acesso ao Cliente</p>
                  <h3 className="text-[22px] font-bold tracking-tight">Portal Digital</h3>
                </div>
              </div>

              {/* Middle Cutout Section (Top Half) */}
              <div className="bg-white dark:bg-[#2C2C2E] relative h-3 flex items-start justify-center z-10 overflow-hidden">
                <div className="absolute -left-3 top-0 w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
                <div className="absolute -right-3 top-0 w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
                <div className="absolute inset-x-6 bottom-0 border-b-[1.5px] border-dashed border-black/10 dark:border-white/10" />
              </div>
            </motion.div>

            {/* Bottom Piece */}
            <motion.div 
              animate={isTorn ? { y: 400, rotate: -12, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
              transition={{ duration: 2.2, ease: [0.4, 0, 0.2, 1] }}
              className="relative shadow-2xl rounded-b-[20px] flex flex-col overflow-hidden isolate"
            >
              {/* Middle Cutout Section (Bottom Half) */}
              <div className="bg-white dark:bg-[#2C2C2E] relative h-3 flex items-end justify-center z-10 overflow-hidden">
                <div className="absolute -left-3 bottom-0 w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
                <div className="absolute -right-3 bottom-0 w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
                <div className="absolute inset-x-6 top-0 border-t-[1.5px] border-dashed border-transparent" />
              </div>

              {/* Bottom Section */}
              <div className="bg-white dark:bg-[#2C2C2E] p-6 pt-0 flex flex-col items-center">
                <p className="text-[13px] text-center text-muted-foreground mb-6 px-1 leading-relaxed">
                  Aponte a câmera do celular para este passe e acesse a obra na palma da sua mão.
                </p>
                
                <div className="bg-white p-3 rounded-[16px] border border-black/5 shadow-sm inline-flex">
                  <QRCodeBlock value={passUrl} size={150} />
                </div>
                
                {/* Barcode Mock */}
                <div className="mt-8 flex flex-col items-center gap-2 opacity-50 dark:opacity-40">
                  <div className="h-10 w-full max-w-[200px] flex gap-[2px] items-end justify-center">
                     {[1,3,2,1,4,1,2,3,1,1,2,1,4,2,1,3,1,2].map((w, i) => (
                       <div key={i} className="bg-foreground h-full" style={{ width: `${w * 2}px` }} />
                     ))}
                  </div>
                  <span className="text-[10px] tracking-[0.25em] font-mono text-muted-foreground">KLIA-MOBILE-PASS</span>
                </div>

                {/* Tear Instruction */}
                <div className="mt-6 w-[calc(100%+48px)] -mx-6 -mb-6 border-t border-black/5 dark:border-white/5 p-5 flex items-center justify-center bg-black/[0.02] dark:bg-white/[0.02] rounded-b-[20px]">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 flex items-center gap-2">
                    Aguardando leitura...
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
