import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Installment, Payment } from '@/hooks/useProjectFinancial';

interface ClientFinancialSignals {
  installments: Installment[];
  payments: Payment[];
}

export function useClientFinancialSignals(projectIds: string[]) {
  const idsKey = projectIds.slice().sort().join('|');

  return useQuery<ClientFinancialSignals>({
    queryKey: ['client-financial-signals', idsKey],
    queryFn: async () => {
      if (projectIds.length === 0) return { installments: [], payments: [] };

      const [installmentsResult, paymentsResult] = await Promise.all([
        supabase.from('installments').select('*').is('deleted_at', null).in('project_id', projectIds).order('due_date', { ascending: false }).limit(500),
        supabase.from('payments').select('*').in('project_id', projectIds).order('date', { ascending: false }).limit(500),
      ]);

      if (installmentsResult.error) throw installmentsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      return {
        installments: (installmentsResult.data || []) as Installment[],
        payments: (paymentsResult.data || []) as Payment[],
      };
    },
    enabled: projectIds.length > 0,
  });
}
