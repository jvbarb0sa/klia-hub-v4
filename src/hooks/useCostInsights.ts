import { useMemo } from 'react';
import { differenceInDays, parseISO, startOfMonth, isSameMonth, subMonths } from 'date-fns';
import type { Cost, Project } from '@/types';

export interface CostInsights {
  pendingAmount: number;
  pendingCount: number;
  stalePendingCount: number;
  stalePendingAmount: number;
  staleThresholdDays: number;
  overBudgetProjects: number;
  topVendor: { name: string; amount: number } | null;
  monthAmount: number;
  prevMonthAmount: number;
  monthDeltaPct: number | null;
}

const STALE_DAYS = 7;

export function useCostInsights(costs: Cost[], projects: Project[]): CostInsights {
  return useMemo(() => {
    const now = new Date();
    const thisMonth = startOfMonth(now);
    const lastMonth = startOfMonth(subMonths(now, 1));

    let pendingAmount = 0;
    let pendingCount = 0;
    let stalePendingCount = 0;
    let stalePendingAmount = 0;
    let monthAmount = 0;
    let prevMonthAmount = 0;
    const vendorMap = new Map<string, number>();

    for (const c of costs) {
      const d = parseISO(c.date);
      if (c.status === 'pending') {
        pendingAmount += c.amount;
        pendingCount += 1;
        if (differenceInDays(now, d) >= STALE_DAYS) {
          stalePendingCount += 1;
          stalePendingAmount += c.amount;
        }
      }
      if (isSameMonth(d, thisMonth)) {
        monthAmount += c.amount;
        const v = (c.vendor || '').trim();
        if (v) vendorMap.set(v, (vendorMap.get(v) || 0) + c.amount);
      } else if (isSameMonth(d, lastMonth)) {
        prevMonthAmount += c.amount;
      }
    }

    let topVendor: { name: string; amount: number } | null = null;
    for (const [name, amount] of vendorMap.entries()) {
      if (!topVendor || amount > topVendor.amount) topVendor = { name, amount };
    }

    const overBudgetProjects = projects.filter(p => {
      if (!p.budget || p.budget <= 0) return false;
      const spent = costs
        .filter(c => c.projectId === p.id)
        .reduce((s, c) => s + c.amount, 0);
      return spent / p.budget >= 0.8;
    }).length;

    const monthDeltaPct = prevMonthAmount > 0
      ? ((monthAmount - prevMonthAmount) / prevMonthAmount) * 100
      : null;

    return {
      pendingAmount,
      pendingCount,
      stalePendingCount,
      stalePendingAmount,
      staleThresholdDays: STALE_DAYS,
      overBudgetProjects,
      topVendor,
      monthAmount,
      prevMonthAmount,
      monthDeltaPct,
    };
  }, [costs, projects]);
}