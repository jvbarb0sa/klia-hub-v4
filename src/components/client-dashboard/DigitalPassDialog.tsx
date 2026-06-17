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

        <div className="flex flex-col items-center pb-8 pt-4 px-6 bg-muted/20">
          {/* Card Ticket */}
          <div className="relative w-full max-w-[280px] bg-card border border-border/60 rounded-[24px] p-6 flex flex-col items-center overflow-hidden">
            {/* Subtle Gradient Glow */}
            <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] to-transparent pointer-events-none" />
            
            <div className="text-center mb-6 relative z-10">
              <h3 className="font-semibold text-[17px] tracking-tight text-foreground">Acesso Mobile</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-1.5 px-2">
                Escaneie com a câmera do celular para abrir o portal de acompanhamento.
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-[18px] border border-black/5 shadow-sm relative z-10">
              <QRCodeBlock 
                value={passUrl} 
                size={160}
              />
            </div>
            
            <div className="mt-6 pt-5 w-full border-t border-dashed border-border/80 flex items-center justify-center gap-1.5 text-[11px] font-medium text-status-success uppercase tracking-widest relative z-10">
              <span className="relative flex h-2 w-2 mr-1">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-40"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-success"></span>
              </span>
              Link Seguro
            </div>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
