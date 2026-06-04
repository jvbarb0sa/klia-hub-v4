import { Link } from 'react-router-dom';
import type { Project } from '@/types';
import { Calendar, CheckSquare, FolderOpen, Users, Briefcase, ArrowRight, LifeBuoy } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCountUp } from '@/hooks/useCountUp';

interface DashboardQuickAccessProps {
  activeProjects: Project[];
  totalPendingApprovals: number;
  totalDocuments: number;
}

const chipVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 28, delay: i * 0.02 },
  }),
};

interface KpiChipProps {
  icon: typeof Briefcase;
  label: string;
  value: number;
  href: string;
  index: number;
  urgent?: boolean;
  actionLabel?: string;
}

function KpiChip({ icon: Icon, label, value, href, index, urgent, actionLabel }: KpiChipProps) {
  const animatedValue = useCountUp(value);

  return (
    <motion.div custom={index} initial="hidden" animate="visible" variants={chipVariants} className="min-w-0">
      <Link
        to={href}
        className={`group relative flex h-full min-w-0 items-center justify-between gap-3 bg-card px-4 py-3 transition-colors duration-150 hover:bg-accent/40 ${
          urgent ? 'bg-primary/[0.03]' : ''
        }`}
      >
        {urgent && <span className="absolute bottom-0 left-0 top-0 w-[2px] bg-primary" aria-hidden />}

        <div className="flex min-w-0 items-center gap-3">
          <Icon
            className={`h-4 w-4 shrink-0 ${urgent ? 'text-primary' : 'text-muted-foreground'}`}
            strokeWidth={1.8}
          />
          <div className="flex min-w-0 flex-col">
            <span className="text-[11px] font-medium text-muted-foreground">
              {label}
            </span>
            <span className={`mt-1 text-[18px] font-semibold leading-tight tabular-nums ${urgent ? 'text-primary' : 'text-foreground'}`}>
              {animatedValue}
            </span>
          </div>
        </div>

        {actionLabel ? (
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
            {actionLabel}
          </span>
        ) : (
          <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/30 transition-transform duration-150 group-hover:translate-x-0.5" />
        )}
      </Link>
    </motion.div>
  );
}

export function DashboardQuickAccess({
  activeProjects,
  totalPendingApprovals,
  totalDocuments,
}: DashboardQuickAccessProps) {
  const approvalsHref = activeProjects.length === 1
    ? `/client/projects/${activeProjects[0].id}?tab=approvals`
    : '/client/approvals';

  const chips: {
    icon: typeof Briefcase;
    label: string;
    value: number;
    href: string;
    urgent?: boolean;
    actionLabel?: string;
  }[] = [
    { icon: Briefcase, label: 'Obras', value: activeProjects.length, href: '/client/projects' },
    { icon: Users, label: 'Equipe', value: activeProjects.length > 0 ? 1 : 0, href: '/client/team' },
    { icon: FolderOpen, label: 'Documentos', value: totalDocuments, href: '/client/documents', actionLabel: 'Abrir' },
    { icon: LifeBuoy, label: 'Chamados', value: 0, href: '/client/tickets', actionLabel: 'Ajuda' },
    { icon: Calendar, label: 'Atualizações', value: activeProjects.length, href: '/client/timeline', actionLabel: 'Ver' },
  ];

  if (totalPendingApprovals > 0) {
    chips.unshift({
      icon: CheckSquare,
      label: 'Aprovações',
      value: totalPendingApprovals,
      href: approvalsHref,
      urgent: true,
    });
  }

  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="pl-0.5 text-[15px] font-semibold text-foreground">
        Acesso rápido
      </h2>
      <div
        className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-[6px] border border-border bg-card sm:grid-cols-3 sm:divide-y-0 lg:[grid-template-columns:repeat(var(--qa-cols),minmax(0,1fr))]"
        style={{ ['--qa-cols' as any]: chips.length }}
      >
        {chips.map((chip, i) => (
          <KpiChip
            key={chip.label}
            icon={chip.icon}
            label={chip.label}
            value={chip.value}
            href={chip.href}
            index={i}
            urgent={chip.urgent}
            actionLabel={chip.actionLabel}
          />
        ))}
      </div>
    </section>
  );
}
