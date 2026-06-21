import { format, parseISO } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { CreditCard, FileText, ExternalLink } from 'lucide-react';
import { openSignedUrl } from '@/lib/storage';
import type { Payment, Installment } from '@/hooks/useProjectFinancial';

interface Props {
  payments: Payment[];
  installments: Installment[];
}

export function PaymentTimeline({ payments, installments }: Props) {
  const getInstallmentLabel = (id: string) =>
    installments.find(i => i.id === id)?.description || 'Parcela';

  if (payments.length === 0) {
    return (
      <div className="panel px-5 py-8 text-center">
        <CreditCard className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-[13px] text-muted-foreground/60">Nenhum pagamento registrado</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-[14px] font-semibold text-foreground">Histórico de Pagamentos</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">Registro completo de recebimentos</p>
      </div>
      <div className="divide-y divide-border/50">
        {payments.map(p => (
          <div key={p.id} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/20 transition-colors">
            <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
              <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-foreground truncate">
                {getInstallmentLabel(p.installment_id)}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                {p.notes && <p className="text-[11px] text-muted-foreground truncate">{p.notes}</p>}
                {p.proof_url && (
                  <button
                    onClick={() => openSignedUrl(p.proof_url!, 'payment-proofs')}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline shrink-0"
                  >
                    <FileText className="h-3 w-3" />
                    Comprovante
                    <ExternalLink className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[13px] font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(Number(p.amount))}
              </p>
              <p className="text-[10px] text-muted-foreground tabular-nums">
                {format(parseISO(p.date), "dd/MM/yyyy")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
