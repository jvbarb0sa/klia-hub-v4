import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Code, Copy, KeySquare, Webhook, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function ApiTab() {
  const { toast } = useToast();
  const [showKey, setShowKey] = useState(false);
  const mockKey = "klia_live_9x8q7w6e5r4t3y2u1i0o9p";

  const copyToClipboard = () => {
    navigator.clipboard.writeText(mockKey);
    toast({ title: 'Copiado para a área de transferência' });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="bg-card border border-border rounded-[12px] p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <KeySquare className="h-5 w-5 text-primary" /> Chaves de API
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Use as chaves de API para integrar o KLIA Hub a outros sistemas da sua empresa.
            </p>
          </div>
          <Button className="shrink-0 gap-2">
            <Code className="h-4 w-4" /> Nova Chave
          </Button>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-[8px] border border-border bg-muted/30">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-medium text-foreground text-sm">Chave de Produção</p>
                <p className="text-xs text-muted-foreground">Criada há 2 meses</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-[10px] font-semibold uppercase tracking-wider">
                Ativa
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Input 
                  type={showKey ? "text" : "password"} 
                  value={mockKey} 
                  readOnly 
                  className="font-mono text-xs pr-10 bg-background"
                />
                <button 
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button variant="outline" size="icon" onClick={copyToClipboard} className="shrink-0">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-[12px] p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Webhook className="h-5 w-5 text-primary" /> Webhooks
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Receba notificações em tempo real no seu servidor quando eventos ocorrerem no KLIA Hub.
            </p>
          </div>
          <Button variant="outline" className="shrink-0 gap-2">
            Adicionar Webhook
          </Button>
        </div>

        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <Webhook className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">Nenhum webhook configurado</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Adicione um endpoint para começar a receber payloads HTTP sobre aprovações, custos ou atualizações de projetos.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
