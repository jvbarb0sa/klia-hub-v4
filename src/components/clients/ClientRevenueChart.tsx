import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { DollarSign } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { ChartExportButton } from '@/components/dashboard/ChartExportButton';
import { ClientAvatar } from '@/components/clients/ClientAvatar';
import type { Project } from '@/types';

interface ClientRevenueChartProps {
  clients: { id: string; company: string; logoUrl?: string }[];
  projects: Project[];
}

function getBarColor(pct: number): string {
  if (pct >= 75) return 'hsl(var(--status-success))';
  if (pct > 0) return 'hsl(var(--navy))';
  return 'hsl(var(--muted-foreground) / 0.2)';
}

function getStatusBadge(pct: number) {
  if (pct >= 80) return { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400' };
  if (pct >= 40) return { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400' };
  return { bg: 'bg-muted', text: 'text-muted-foreground' };
}


export function ClientRevenueChart({ clients, projects }: ClientRevenueChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { data, totalBudget, totalSpent, pct } = useMemo(() => {
    const map: Record<string, { budget: number; spent: number; company: string; logoUrl?: string; projectCount: number }> = {};
    projects.forEach(p => {
      if (!map[p.clientId]) {
        const client = clients.find(c => c.id === p.clientId);
        map[p.clientId] = { budget: 0, spent: 0, company: client?.company || '?', logoUrl: client?.logoUrl, projectCount: 0 };
      }
      map[p.clientId].budget += p.budget;
      map[p.clientId].spent += p.spent;
      map[p.clientId].projectCount += 1;
    });
    const sorted = Object.entries(map)
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.budget - a.budget)
      .slice(0, 8);

    const tb = sorted.reduce((a, c) => a + c.budget, 0);
    const ts = sorted.reduce((a, c) => a + c.spent, 0);
    return { data: sorted, totalBudget: tb, totalSpent: ts, pct: tb > 0 ? Math.round((ts / tb) * 100) : 0 };
  }, [clients, projects]);

  if (data.length === 0) return null;

  const maxBudget = Math.max(...data.map(d => d.budget), 1);

  return (
    <div className="panel overflow-hidden" ref={chartRef}>
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-secondary flex items-center justify-center">
            <DollarSign className="h-3.5 w-3.5 text-muted-foreground/60" />
          </div>
          <h2 className="text-[14px] font-semibold text-foreground">Orçamento por Empresa</h2>
        </div>

        <div className="flex items-center gap-4">
          {/* Total + badge */}
          <div className="hidden sm:flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-muted-foreground/50">Total</span>
              <span className="text-[13px] font-semibold text-foreground font-mono-data">{formatCurrency(totalBudget)}</span>
            </div>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              pct >= 80 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : pct >= 40 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              : 'bg-muted text-muted-foreground'
            }`}>
              {pct}% utilizado
            </span>
          </div>

          {/* Legend */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-black-haze-300 dark:bg-black-haze-600" />
              <span className="text-[10px] text-muted-foreground">Orçado</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-navy" />
              <span className="text-[10px] text-muted-foreground">Realizado</span>
            </div>
          </div>

          <ChartExportButton chartRef={chartRef} filename="orcamento-empresa" title="Orçamento por Empresa" />
        </div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/50">
        {data.map((item, i) => {
          const spentPct = item.budget > 0 ? Math.round((item.spent / item.budget) * 100) : 0;
          const relWidth = (item.budget / maxBudget) * 100;
          const fillWidth = item.budget > 0 ? Math.min((item.spent / item.budget) * 100, 100) : 0;
          const isHovered = hoveredIdx === i;
          const badge = getStatusBadge(spentPct);

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: i * 0.04 }}
              className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-3.5 cursor-default transition-colors duration-150"
              style={{ background: isHovered ? 'hsl(var(--muted) / 0.25)' : 'transparent' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Left: avatar + name + bar */}
              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2.5">
                  {/* Avatar */}
                    <ClientAvatar company={item.company} logoUrl={item.logoUrl} className="w-7 h-10 sm:h-7" />
                  <span className="text-[12.5px] font-medium text-foreground truncate">
                    {item.company}
                  </span>
                  <span className="text-[10px] text-muted-foreground/60 shrink-0">
                    {item.projectCount} {item.projectCount === 1 ? 'projeto' : 'projetos'}
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ width: `${Math.max(relWidth, 12)}%` }}>
                  <div className="h-[7px] rounded-full bg-black-haze-200 dark:bg-black-haze-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${fillWidth}%`,
                        backgroundColor: getBarColor(spentPct),
                        opacity: spentPct >= 75 ? 0.9 : 0.8,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Right: values + badge */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="flex items-center gap-1 justify-end">
                    <span className="text-[12px] font-semibold text-foreground font-mono-data">
                      {formatCurrency(item.spent)}
                    </span>
                    <span className="text-[11px] text-muted-foreground/60">/</span>
                    <span className="text-[12px] text-muted-foreground/80 font-mono-data">
                      {formatCurrency(item.budget)}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                    Restante: {formatCurrency(item.budget - item.spent)}
                  </p>
                </div>

                {/* Percentage badge */}
                <div className={`min-w-[44px] text-center px-2 py-1 rounded-md ${badge.bg}`}>
                  <span className={`text-[13px] font-bold font-mono-data ${badge.text}`}>
                    {spentPct}%
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer summary */}
      <div className="px-5 py-3 border-t border-border flex items-center justify-between bg-secondary/40">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-navy" />
            <span className="text-[10px] text-muted-foreground">Realizado total</span>
            <span className="text-[11px] font-semibold text-foreground font-mono-data">{formatCurrency(totalSpent)}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-black-haze-300 dark:bg-black-haze-600" />
            <span className="text-[10px] text-muted-foreground">Disponível</span>
            <span className="text-[11px] font-semibold text-foreground font-mono-data">{formatCurrency(totalBudget - totalSpent)}</span>
          </div>
        </div>

        {/* Mini overall bar */}
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 rounded-full bg-black-haze-200 dark:bg-black-haze-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-navy transition-all duration-500"
              style={{ width: `${pct}%`, opacity: 0.75 }}
            />
          </div>
          <span className="text-[10px] font-semibold text-muted-foreground font-mono-data">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
