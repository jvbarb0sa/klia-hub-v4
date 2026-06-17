import React, { useState } from "react"
import { useParams } from "react-router-dom"
import { CheckCircle2, PackageCheck, Boxes, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export default function EstoqueCheckin() {
  const { codigo } = useParams<{ codigo: string }>()
  const [isProcessing, setIsProcessing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [action, setAction] = useState<"receber" | "consumir" | null>(null)

  const handleAction = (type: "receber" | "consumir") => {
    setAction(type)
    setIsProcessing(true)
    
    // Simulate Supabase API Call
    setTimeout(() => {
      setIsProcessing(false)
      setSuccess(true)
      toast.success(`Material ${type === "receber" ? "Recebido" : "Consumido"}!`)
    }, 1500)
  }

  if (success) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-white p-6">
        <div className="h-20 w-20 bg-green-50 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground mb-2 text-center">
          {action === "receber" ? "Material Recebido!" : "Material Consumido!"}
        </h1>
        <p className="text-muted-foreground text-center mb-8">
          O ledger físico da KLIA HUB foi atualizado instantaneamente no escritório.
        </p>
        <p className="font-mono text-sm font-medium text-slate-400">Cód: {codigo}</p>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      <header className="px-6 py-4 bg-white border-b border-border/40 flex items-center justify-center">
        <div className="font-semibold tracking-tight">KLIA LOGISTICS</div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-md mx-auto w-full">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4 text-primary">
          <PackageCheck className="w-10 h-10" />
        </div>
        
        <div className="text-center mb-10">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">
            Check-in de Material
          </h2>
          <h1 className="text-3xl font-bold font-mono tracking-tight text-slate-900">
            {codigo}
          </h1>
          <p className="text-muted-foreground mt-2">
            O que você deseja registrar para este item na obra?
          </p>
        </div>

        <div className="flex flex-col gap-4 w-full">
          <Button 
            size="lg" 
            className="w-full rounded-2xl h-16 text-lg shadow-none"
            onClick={() => handleAction("receber")}
            disabled={isProcessing}
          >
            {isProcessing && action === "receber" ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                <Boxes className="w-6 h-6 mr-3" />
                Registrar Recebimento
              </>
            )}
          </Button>

          <Button 
            variant="outline"
            size="lg" 
            className="w-full rounded-2xl h-16 text-lg shadow-none border-border/60 bg-white"
            onClick={() => handleAction("consumir")}
            disabled={isProcessing}
          >
            {isProcessing && action === "consumir" ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-6 h-6 mr-3 text-muted-foreground" />
                Registrar Consumo
              </>
            )}
          </Button>
        </div>
      </main>
    </div>
  )
}
