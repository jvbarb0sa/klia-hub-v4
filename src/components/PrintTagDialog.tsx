import React, { useRef } from "react"
import { Printer, QrCode } from "lucide-react"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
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
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <QrCode className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary" />
            Etiqueta de Material
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-6 bg-slate-50 border border-border/40 rounded-xl mt-2 relative">
          <div className="text-center mb-6 px-4">
            <h3 className="font-mono text-lg font-bold text-slate-900 tracking-tight">{codigo}</h3>
            <p className="text-sm font-medium text-slate-700 leading-tight mt-1">{descricao}</p>
            <p className="text-xs text-slate-500 mt-1">{fabricante}</p>
          </div>

          <div ref={printRef} className="bg-white p-2 rounded-xl shadow-sm border border-border/50">
            <QRCodeBlock 
              value={checkinUrl} 
              size={160}
            />
          </div>
          
          <p className="text-xs text-muted-foreground mt-6 text-center max-w-[250px]">
            Cole esta etiqueta na caixa. A equipe da obra poderá dar check-in apontando o celular.
          </p>
        </div>

        <div className="flex justify-end gap-2 mt-2">
          <Button onClick={handlePrint} className="w-full gap-2 rounded-xl h-11">
            <Printer className="w-4 h-4" />
            Imprimir Etiqueta
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
