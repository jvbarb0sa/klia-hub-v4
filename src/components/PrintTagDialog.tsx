import React, { useRef } from "react"
import { Printer, QrCode } from "lucide-react"
import { 
  ResponsiveModal, 
  ResponsiveModalContent, 
  ResponsiveModalHeader, 
  ResponsiveModalTitle, 
  ResponsiveModalTrigger 
} from "@/components/ui/responsive-modal"
import { Button } from "@/components/ui/button"
import { QRCodeBlock } from "@/components/ui/qr-code"

interface PrintTagDialogProps {
  codigo: string
  descricao: string
  fabricante: string
  trigger?: React.ReactNode
}

export function PrintTagDialog({ 
  codigo,
  descricao,
  fabricante,
  trigger
}: PrintTagDialogProps) {
  const printRef = useRef<HTMLDivElement>(null)

  // Example check-in URL for the worker on the field
  const checkinUrl = `${window.location.origin}/estoque/checkin/${codigo}`

  const handlePrint = () => {
    // A simple print mechanism for the tag
    const content = printRef.current?.innerHTML
    if (!content) return

    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Etiqueta ${codigo}</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; display: flex; justify-content: center; }
              .tag-container { border: 2px solid #000; width: 350px; padding: 24px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; text-align: center; }
              .tag-title { font-size: 24px; font-weight: bold; margin-bottom: 8px; letter-spacing: -0.5px; }
              .tag-desc { font-size: 14px; margin-bottom: 4px; }
              .tag-fab { font-size: 12px; color: #666; margin-bottom: 24px; }
              .tag-footer { margin-top: 24px; font-size: 11px; color: #888; border-top: 1px solid #eee; padding-top: 12px; width: 100%; text-transform: uppercase; letter-spacing: 1px; }
            </style>
          </head>
          <body onload="window.print(); window.close();">
            <div class="tag-container">
              <div class="tag-title">${codigo}</div>
              <div class="tag-desc">${descricao}</div>
              <div class="tag-fab">${fabricante}</div>
              ${content}
              <div class="tag-footer">KLIA HUB LOGISTICS</div>
            </div>
          </body>
        </html>
      `)
      printWindow.document.close()
    }
  }

  return (
    <ResponsiveModal>
      <ResponsiveModalTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <QrCode className="h-4 w-4" />
          </Button>
        )}
      </ResponsiveModalTrigger>
      <ResponsiveModalContent className="sm:max-w-[380px] p-0 overflow-hidden border-border/60 bg-background/95 backdrop-blur-xl shadow-2xl">
        <ResponsiveModalHeader className="pt-6 px-6 pb-2">
          <ResponsiveModalTitle className="flex items-center gap-2 text-foreground">
            <QrCode className="w-4 h-4 text-primary" />
            <span className="text-[15px] font-medium">Etiqueta de Material</span>
          </ResponsiveModalTitle>
        </ResponsiveModalHeader>

        <div className="flex flex-col items-center pb-8 pt-4 px-6 bg-muted/20">
          <div className="relative w-full max-w-[280px] bg-card border border-border/60 rounded-[24px] p-6 flex flex-col items-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] to-transparent pointer-events-none" />
            
            <div className="text-center mb-6 relative z-10 w-full">
              <h3 className="font-mono text-[19px] font-bold text-foreground tracking-tight">{codigo}</h3>
              <p className="text-[13px] font-medium text-foreground leading-tight mt-1">{descricao}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{fabricante}</p>
            </div>

            <div ref={printRef} className="bg-white p-3.5 rounded-[18px] border border-black/5 shadow-sm relative z-10">
              <QRCodeBlock 
                value={checkinUrl} 
                size={160}
              />
            </div>
            
            <div className="mt-6 pt-5 w-full border-t border-dashed border-border/80 flex items-center justify-center text-[11px] font-medium text-muted-foreground text-center relative z-10 px-2 leading-relaxed">
              Cole esta etiqueta na caixa para check-in
            </div>
          </div>

          <div className="w-full max-w-[280px] mt-6">
            <Button onClick={handlePrint} className="w-full gap-2 rounded-[10px] h-11 text-[13px] font-semibold">
              <Printer className="w-4 h-4" />
              Imprimir Etiqueta
            </Button>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
