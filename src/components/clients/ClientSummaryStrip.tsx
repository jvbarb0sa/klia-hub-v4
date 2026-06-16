import { motion } from 'framer-motion';
import { useCountUp } from '@/hooks/useCountUp';
import { Building2, HardHat, DollarSign, TrendingUp, AlertTriangle, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  totalClients: number;
  totalProjects: number;
  clientsWithoutProject: number;
  totalBudget: number;
  avgTicket: number;
  riskClients: number;
  topRevenueClient?: { company: string; received: number };
}

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.02 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
};

function KpiCard({ value, label, interpretation, icon: Icon, tone = 'neutral', alert = false }: {
  value: string;
  label: string;
  interpretation: string;
  icon: React.ElementType;
  tone?: 'neutral' | 'warning' | 'positive';
  alert?: boolean;
}) {
  const toneStyles = {
    neutral: { text: 'text-muted-foreground', dot: 'bg-muted-foreground/40' },
    warning: { text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
    positive: { text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  }[tone];

  return (
    <motion.div variants={fadeUp}>
      <div
        className={cn(
          'relative overflow-hidden rounded-[6px] border border-border bg-card p-5 min-w-0',
          'shadow-[0_1px_3px_rgba(0,0,0,0.04)]',
          'transition-all duration-200',
          alert && 'border-l-[3px] border-l-amber-400 dark:border-l-amber-500/60',
        )}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <p className="text-[12px] font-medium text-muted-foreground">
            {label}
          </p>
          <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] bg-secondary flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4 text-muted-foreground/50" />
          </div>
        </div>

        <p className="text-[22px] font-bold text-foreground tracking-tight leading-none truncate">
          {value}
        </p>

        <div className="flex items-center gap-1.5 mt-3">
          <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', toneStyles.dot)} />
          <p className={cn('text-[11px] font-medium leading-snug', toneStyles.text)}>
            {interpretation}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export function ClientSummaryStrip({ totalClients, totalProjects, clientsWithoutProject, totalBudget, avgTicket, riskClients, topRevenueClient }: Props) {
  const animClients = useCountUp(totalClients);
  const animProjects = useCountUp(totalProjects);
  const animBudget = useCountUp(Math.round(totalBudget / 1000));
  const animTicket = useCountUp(Math.round(avgTicket / 1000));
  const animTopRevenue = useCountUp(Math.round((topRevenueClient?.received || 0) / 1000));

  const budgetInterpretation = totalBudget > 1_000_000
    ? 'Portfólio de alto volume'
    : totalBudget > 100_000
      ? 'Volume moderado de contratos'
      : 'Portfólio em crescimento';

  const items = [
    {
      value: String(animClients),
      label: 'Empresas',
      interpretation: clientsWithoutProject > 0 ? `${clientsWithoutProject} sem projeto vinculado` : 'Todas com projetos',
      icon: Building2,
      tone: clientsWithoutProject > 0 ? 'warning' as const : 'positive' as const,
      alert: clientsWithoutProject > 0,
    },
    {
      value: String(animProjects),
      label: 'Projetos',
      interpretation: riskClients > 0 ? `${riskClients} empresa${riskClients > 1 ? 's' : ''} com risco` : 'Operação sob controle',
      icon: HardHat,
      tone: riskClients > 0 ? 'warning' as const : 'positive' as const,
    },
    {
      value: `R$ ${animBudget.toLocaleString('pt-BR')}k`,
      label: 'Orçamento total',
      interpretation: budgetInterpretation,
      icon: DollarSign,
      tone: 'neutral' as const,
    },
    {
      value: `R$ ${animTicket.toLocaleString('pt-BR')}k`,
      label: 'Ticket médio',
      interpretation: `Média de ${(totalProjects / Math.max(totalClients, 1)).toFixed(1)} projeto${totalProjects !== 1 ? 's' : ''}/empresa`,
      icon: TrendingUp,
      tone: 'neutral' as const,
    },
  ];

  if (topRevenueClient && topRevenueClient.received > 0) {
    items.push({
      value: `R$ ${animTopRevenue.toLocaleString('pt-BR')}k`,
      label: 'Top receita',
      interpretation: topRevenueClient.company,
      icon: Trophy,
      tone: 'positive' as const,
    });
  }

  // Add risk card only when there are risks
  if (riskClients > 0) {
    items.push({
      value: String(riskClients),
      label: 'Em risco',
      interpretation: 'Empresas com projetos críticos',
      icon: AlertTriangle,
      tone: 'warning' as const,
      alert: true,
    });
  }

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className={cn(
        'grid gap-4',
        items.length <= 4 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
      )}
    >
      {items.map((item) => (
        <KpiCard key={item.label} {...item} />
      ))}
    </motion.div>
  );
}
