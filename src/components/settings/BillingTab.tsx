import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CreditCard, Download, ExternalLink, Receipt, Sparkles } from 'lucide-react';

export default function BillingTab() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plano Atual */}
        <div className="lg:col-span-2 bg-card border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
            <Sparkles className="w-32 h-32 text-primary" />
          </div>
          
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" /> Premium Plan
              </span>
            </div>
            <h3 className="text-2xl font-bold text-foreground mt-4">R$ 499<span className="text-sm font-medium text-muted-foreground">/mês</span></h3>
            <p className="text-muted-foreground text-sm mt-2 max-w-md">
              Você está no plano Premium. Você tem acesso a todos os recursos avançados, incluindo auditoria completa, equipe ilimitada e relatórios personalizados.
            </p>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <Button>Fazer Upgrade</Button>
            <Button variant="outline">Cancelar assinatura</Button>
          </div>
        </div>

        {/* Uso */}
        <div className="bg-card border border-border rounded-[12px] p-6 shadow-sm">
          <h3 className="font-semibold text-foreground mb-4">Uso do Plano</h3>
          
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Membros da equipe</span>
                <span className="font-medium text-foreground">3 / 5</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: '60%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Armazenamento</span>
                <span className="font-medium text-foreground">8.5 GB / 10 GB</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-orange-500 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Histórico de Faturas */}
      <div className="bg-card border border-border rounded-[12px] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Receipt className="h-5 w-5 text-muted-foreground" /> Histórico de Faturas
          </h3>
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
            Ver todas <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        </div>

        <div className="rounded-[8px] border border-border overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Valor</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Fatura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {[
                { id: 'inv_1', date: '01 de Junho, 2026', amount: 'R$ 499,00', status: 'Pago' },
                { id: 'inv_2', date: '01 de Maio, 2026', amount: 'R$ 499,00', status: 'Pago' },
                { id: 'inv_3', date: '01 de Abril, 2026', amount: 'R$ 499,00', status: 'Pago' },
              ].map((invoice) => (
                <tr key={invoice.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">{invoice.date}</td>
                  <td className="px-4 py-3 text-muted-foreground">{invoice.amount}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-700 text-xs font-medium">
                      {invoice.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-muted-foreground">
                      <Download className="h-3.5 w-3.5" /> PDF
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
