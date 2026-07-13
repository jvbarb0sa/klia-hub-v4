import { formatCurrency } from '@/lib/utils';
import { SmartKpiCard } from '@/components/dashboard/SmartKpiCard';
import type { Installment, Payment } from '@/hooks/useProjectFinancial';

interface Props {
  installments: Installment[];
  payments: Payment[];
  budget: number;
}

export function FinancialSummary({ installments, payments, budget }: Props) {
  const totalContract = installments.reduce((s, i) => s + Number(i.amount), 0);
  const totalReceived = payments.reduce((s, p) => s + Number(p.amount), 0);
  const totalPending = totalContract - totalReceived;
  const paidCount = installments.filter(i => i.status === 'paid').length;
  const overdueCount = installments.filter(i => i.status === 'overdue').length;
  const receivedPct = totalContract > 0 ? Math.round((totalReceived / totalContract) * 100) : 0;

  const blocksProduction = installments.some(i => i.blocks_production && i.status !== 'paid');
  const blocksDelivery = installments.some(i => i.blocks_delivery && i.status !== 'paid');

  return (
    <div className="space-y-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Parcelas &amp; Recebimentos</h3>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <SmartKpiCard
          label="Valor Contratual"
          value={formatCurrency(totalContract)}
          interpretation={`${installments.length} parcelas cadastradas`}
          interpretationTone="neutral"
        />
        <SmartKpiCard
          label="Recebido"
          value={formatCurrency(totalReceived)}
          interpretation={`${receivedPct}% do contrato recebido`}
          interpretationTone={receivedPct >= 50 ? 'positive' : 'neutral'}
        />
        <SmartKpiCard
          label="A Receber"
          value={formatCurrency(totalPending)}
          interpretation={totalPending > 0 ? `${100 - receivedPct}% pendente` : 'Tudo recebido'}
          interpretationTone={totalPending > 0 ? 'warning' : 'positive'}
        />
        <SmartKpiCard
          label="Parcelas Pagas"
          value={`${paidCount}/${installments.length}`}
          interpretation={paidCount === installments.length ? 'Todas pagas' : `${installments.length - paidCount} pendentes`}
          interpretationTone={paidCount === installments.length ? 'positive' : 'neutral'}
        />
        <SmartKpiCard
          label="Parcelas Vencidas"
          value={String(overdueCount)}
          interpretation={overdueCount > 0 ? 'Atenção: parcelas em atraso' : 'Nenhuma vencida'}
          interpretationTone={overdueCount > 0 ? 'warning' : 'positive'}
          alert={overdueCount > 0}
        />
        <SmartKpiCard
          label="Orçamento"
          value={formatCurrency(budget)}
          interpretation={totalContract > 0 ? `Contrato cobre ${Math.round((totalContract / budget) * 100)}%` : 'Sem parcelas'}
          interpretationTone="neutral"
        />
      </div>

      {/* Operational alerts */}
      {(blocksProduction || blocksDelivery) && (
        <div className="flex flex-wrap gap-2">
          {blocksProduction && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-[12px] font-semibold text-amber-700 dark:text-amber-400">
                Produção bloqueada - parcela pendente com regra ativa
              </span>
            </div>
          )}
          {blocksDelivery && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50">
              <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[12px] font-semibold text-red-700 dark:text-red-400">
                Entrega bloqueada - parcela final pendente
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
