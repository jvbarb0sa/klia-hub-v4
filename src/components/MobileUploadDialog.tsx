import React, { useState, useEffect } from "react"
import { Smartphone, CheckCircle2, QrCode } from "lucide-react"
import { 
  ResponsiveModal, 
  ResponsiveModalContent, 
  ResponsiveModalDescription, 
  ResponsiveModalHeader, 
  ResponsiveModalTitle, 
  ResponsiveModalTrigger 
} from "@/components/ui/responsive-modal"
import { Button } from "@/components/ui/button"
import { QRCodeBlock } from "@/components/ui/qr-code"

interface MobileUploadDialogProps {
  onUploadSuccess?: (fileUrl: string) => void
  trigger?: React.ReactNode
  title?: string
  description?: string
}

export function MobileUploadDialog({ 
  onUploadSuccess, 
  trigger,
  title = "Magic Upload",
  description = "Escaneie o QR Code com a câmera do seu celular para tirar uma foto ou enviar uma imagem direto para cá."
}: MobileUploadDialogProps) {
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState("")
  const [uploadUrl, setUploadUrl] = useState("")
  
  // Realtime simulation state
  const [receivedFile, setReceivedFile] = useState<boolean>(false)

  // Generate a random token and URL when dialog opens
  useEffect(() => {
    if (open) {
      const uniqueToken = Math.random().toString(36).substring(2, 15)
      setToken(uniqueToken)
      
      // In production, this should be the actual deployment URL or window.location.origin
      const baseUrl = window.location.origin
      setUploadUrl(`${baseUrl}/upload-mobile/${uniqueToken}`)
      setReceivedFile(false)

      // Polling or Realtime subscription would go here
      // To simulate the magic, we'll set a timeout to pretend someone uploaded something after 15 seconds
      const timer = setTimeout(() => {
        setReceivedFile(true)
        if (onUploadSuccess) {
           onUploadSuccess("fake-url.jpg")
        }
        setTimeout(() => setOpen(false), 3000)
      }, 15000)

      return () => clearTimeout(timer)
    }
  }, [open, onUploadSuccess])

  return (
    <ResponsiveModal open={open} onOpenChange={setOpen}>
      <ResponsiveModalTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Smartphone className="w-4 h-4" />
            <span>Upload via Celular</span>
          </Button>
        )}
      </ResponsiveModalTrigger>
      <ResponsiveModalContent className="sm:max-w-[380px] p-0 overflow-hidden border-border/60 bg-background/95 backdrop-blur-xl shadow-2xl">
        <ResponsiveModalHeader className="pt-6 px-6 pb-2">
          <ResponsiveModalTitle className="flex items-center gap-2 text-foreground">
            <QrCode className="w-4 h-4 text-primary" />
            <span className="text-[15px] font-medium">{title}</span>
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-[13px] mt-1.5">
            {description}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="flex flex-col items-center pb-8 pt-4 px-6 bg-muted/20">
          {receivedFile ? (
            <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500 py-10">
              <div className="w-16 h-16 bg-status-success/20 rounded-full flex items-center justify-center mb-4 border border-status-success/30">
                <CheckCircle2 className="w-8 h-8 text-status-success" />
              </div>
              <h3 className="text-[17px] font-semibold tracking-tight text-foreground mb-1">
                Arquivo recebido!
              </h3>
              <p className="text-[13px] text-muted-foreground">Fechando automaticamente...</p>
            </div>
          ) : (
            <div className="relative w-full max-w-[280px] bg-card border border-border/60 rounded-[24px] p-6 flex flex-col items-center overflow-hidden animate-in fade-in duration-300">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] to-transparent pointer-events-none" />
              
              <div className="text-center mb-6 relative z-10">
                <h3 className="font-semibold text-[17px] tracking-tight text-foreground">Acesso Mobile</h3>
                <p className="text-[13px] text-muted-foreground leading-relaxed mt-1.5 px-2">
                  Aponte a câmera para enviar arquivos
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-[18px] border border-black/5 shadow-sm relative z-10">
                <QRCodeBlock 
                  value={uploadUrl} 
                  size={160}
                />
              </div>
              
              <div className="mt-6 pt-5 w-full border-t border-dashed border-border/80 flex items-center justify-center gap-1.5 text-[11px] font-medium text-primary uppercase tracking-widest relative z-10">
                <span className="relative flex h-2 w-2 mr-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-40"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                Aguardando envio...
              </div>
            </div>
          )}
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
