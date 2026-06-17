import React from 'react';
import { Smartphone, QrCode } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2 rounded-[6px] h-9 text-[13px] border-border/60 bg-card hover:bg-accent/40 shadow-none">
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">Passe Digital</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Smartphone className="w-5 h-5 text-primary" />
            Passe Digital
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-6">
          <div className="text-center mb-6 px-4">
            <h3 className="font-semibold text-lg text-slate-900 tracking-tight">Leve sua obra no bolso</h3>
            <p className="text-sm text-slate-500 leading-relaxed mt-1">
              Aponte a câmera do seu celular para acompanhar o andamento, fotos e relatórios de onde estiver.
            </p>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-border/50">
            <QRCodeBlock 
              value={passUrl} 
              size={180}
            />
          </div>
          
          <p className="text-[11px] font-mono text-muted-foreground/60 mt-6 uppercase tracking-widest">
            Acesso Seguro
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
