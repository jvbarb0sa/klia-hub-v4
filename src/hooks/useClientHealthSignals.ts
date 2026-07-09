import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ClientHealthSignals {
  // Per project_id
  pendingApprovalsByProject: Record<string, { total: number; oldestDays: number }>;
  // Per project_id
  installmentsByProject: Record<string, {
    overdueCount: number;
    overdueAmount: number;
    totalAmount: number;
    paidAmount: number;
  }>;
}

/**
 * Aggregated health signals across ALL accessible projects in a single round-trip,
 * so we can compute per-client health scores without N+1 queries on the listing page.
 * Internal-only consumption (RLS already restricts to accessible projects).
 */
export function useClientHealthSignals() {
  return useQuery({
    queryKey: ['client-health-signals'],
    staleTime: 60_000,
    queryFn: async (): Promise<ClientHealthSignals> => {
      const [{ data: approvals, error: aErr }, { data: installments, error: iErr }, { data: payments, error: pErr }] = await Promise.all([
        supabase.from('approvals').select('id, project_id, status, created_at').eq('status', 'pending'),
        supabase.from('installments').select('id, project_id, due_date, amount, status').is('deleted_at', null),
        supabase.from('payments').select('id, installment_id, amount'),
      ]);
      if (aErr) throw aErr;
      if (iErr) throw iErr;
      if (pErr) throw pErr;

      const now = Date.now();

      const pendingApprovalsByProject: ClientHealthSignals['pendingApprovalsByProject'] = {};
      for (const a of approvals || []) {
        const k = a.project_id;
        const ageDays = Math.floor((now - new Date(a.created_at).getTime()) / 86_400_000);
        if (!pendingApprovalsByProject[k]) pendingApprovalsByProject[k] = { total: 0, oldestDays: 0 };
        pendingApprovalsByProject[k].total += 1;
        pendingApprovalsByProject[k].oldestDays = Math.max(pendingApprovalsByProject[k].oldestDays, ageDays);
      }

      // Map paid amount per installment
      const paidByInstallment: Record<string, number> = {};
      for (const p of payments || []) {
        paidByInstallment[p.installment_id] = (paidByInstallment[p.installment_id] || 0) + Number(p.amount || 0);
      }

      const installmentsByProject: ClientHealthSignals['installmentsByProject'] = {};
      for (const inst of installments || []) {
        const k = inst.project_id;
        if (!installmentsByProject[k]) installmentsByProject[k] = { overdueCount: 0, overdueAmount: 0, totalAmount: 0, paidAmount: 0 };
        const amount = Number(inst.amount || 0);
        const paid = paidByInstallment[inst.id] || 0;
        const isPaid = inst.status === 'paid' || paid >= amount;
        const isOverdue = !isPaid && new Date(inst.due_date).getTime() < now;
        installmentsByProject[k].totalAmount += amount;
        installmentsByProject[k].paidAmount += Math.min(paid, amount);
        if (isOverdue) {
          installmentsByProject[k].overdueCount += 1;
          installmentsByProject[k].overdueAmount += Math.max(0, amount - paid);
        }
      }

      return { pendingApprovalsByProject, installmentsByProject };
    },
  });
}