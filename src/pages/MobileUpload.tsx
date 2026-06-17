import React, { useState, useRef } from "react"
import { useParams } from "react-router-dom"
import { Camera, CheckCircle2, Loader2, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export default function MobileUpload() {
  const { token } = useParams<{ token: string }>()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      setFile(selectedFile)
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      reader.readAsDataURL(selectedFile)
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    
    // Simulate upload - in a real scenario we use Supabase storage with the JWT token
    setTimeout(() => {
      setIsUploading(false)
      setSuccess(true)
      toast.success("Arquivo enviado com sucesso!")
      
      // Auto-close instruction after 3 seconds
      setTimeout(() => {
         // In some mobile browsers window.close() might be blocked if not initiated by user,
         // but we show a success message anyway.
      }, 3000)
    }, 2000)
  }

  if (success) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-white p-6">
        <div className="h-20 w-20 bg-green-50 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground mb-2 text-center">
          Enviado com sucesso!
        </h1>
        <p className="text-muted-foreground text-center mb-8">
          A imagem já apareceu no seu computador. Você pode fechar esta aba.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      <header className="px-6 py-4 bg-white border-b border-border/40 flex items-center justify-center">
        <div className="font-semibold tracking-tight">KLIA HUB</div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-md mx-auto w-full">
        {!preview ? (
          <div className="flex flex-col items-center w-full">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 text-primary">
              <UploadCloud className="w-10 h-10" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-center mb-2">
              Magic Upload
            </h1>
            <p className="text-muted-foreground text-center mb-8">
              Tire uma foto ou selecione uma imagem para enviar diretamente ao seu desktop.
            </p>

            <input
              type="file"
              accept="image/*"
              capture="environment" // Suggests back camera on mobile
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
            />

            <Button 
              size="lg" 
              className="w-full rounded-2xl h-14 text-base shadow-none border border-primary/20"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-5 h-5 mr-2" />
              Tirar Foto
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center w-full h-full justify-center">
            <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden mb-6 border border-border/50 bg-black">
              <img 
                src={preview} 
                alt="Preview" 
                className="w-full h-full object-contain"
              />
            </div>
            
            <div className="flex gap-3 w-full">
              <Button 
                variant="outline" 
                size="lg" 
                className="flex-1 rounded-xl h-12 shadow-none"
                onClick={() => {
                  setPreview(null)
                  setFile(null)
                }}
                disabled={isUploading}
              >
                Refazer
              </Button>
              <Button 
                size="lg" 
                className="flex-[2] rounded-xl h-12 shadow-none"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Enviar Imagem"
                )}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
