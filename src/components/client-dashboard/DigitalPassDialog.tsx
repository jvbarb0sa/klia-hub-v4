import React from 'react';
import { Smartphone, QrCode } from 'lucide-react';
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

        <div className="flex flex-col items-center pb-8 pt-4 px-6 bg-muted/20 md:bg-transparent">
          {/* Apple Wallet Style Ticket */}
          <div className="relative w-full max-w-[300px] shadow-2xl rounded-[20px] flex flex-col overflow-hidden isolate mx-auto">
            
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

            {/* Middle Cutout Section */}
            <div className="bg-white dark:bg-[#2C2C2E] relative h-6 flex items-center justify-center z-10">
              {/* Cutouts */}
              <div className="absolute -left-3 top-0 bottom-0 my-auto w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
              <div className="absolute -right-3 top-0 bottom-0 my-auto w-6 h-6 bg-muted/20 md:bg-background rounded-full shadow-inner" />
              {/* Dashed Line */}
              <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 border-t-[1.5px] border-dashed border-black/10 dark:border-white/10" />
            </div>

            {/* Bottom Section */}
            <div className="bg-white dark:bg-[#2C2C2E] p-6 pt-2 flex flex-col items-center">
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
            </div>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
