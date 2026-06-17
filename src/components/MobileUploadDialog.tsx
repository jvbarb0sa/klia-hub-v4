import React, { useState, useEffect } from "react"
import { Smartphone, CheckCircle2, QrCode } from "lucide-react"
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Smartphone className="w-4 h-4" />
            <span>Upload via Celular</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-border/40 shadow-2xl">
        <div className="p-6 bg-slate-50/50">
          <DialogHeader className="mb-4">
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              {title}
            </DialogTitle>
            <DialogDescription>
              {description}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center py-6 min-h-[300px]">
            {receivedFile ? (
              <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-900 mb-1">
                  Arquivo recebido!
                </h3>
                <p className="text-sm text-slate-500">Fechando automaticamente...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center animate-in fade-in duration-300">
                <QRCodeBlock 
                  value={uploadUrl} 
                  caption="Aponte a câmera do celular" 
                  size={200}
                />
                
                <div className="mt-8 text-center px-4">
                  <p className="text-sm text-slate-500 flex items-center justify-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/40 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                    </span>
                    Aguardando envio do celular...
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
