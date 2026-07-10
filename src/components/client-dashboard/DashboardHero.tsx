import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { addDays } from 'date-fns';
import { getProjectStages } from '@/stores/projectStore';
import { cn } from '@/lib/utils';
import type { Stage } from '@/types';
import { ArrowRight, Sun, Sunset, Moon } from 'lucide-react';
import { motion } from 'framer-motion';

function getGreeting(): { text: string; Icon: typeof Sun } {
  const h = new Date().getHours();
  if (h < 12) return { text: 'Bom dia', Icon: Sun };
  if (h < 18) return { text: 'Boa tarde', Icon: Sunset };
  return { text: 'Boa noite', Icon: Moon };
}

function getContextualSubtitle(
  activeProjects: { name: string; id: string }[],
  allStages: Stage[],
  recentUpdatesCount: number,
  totalPendingApprovals: number,
): string {
  const now = new Date();
  const oneWeekAgo = addDays(now, -7);

  const recentCompletions = allStages.filter(
    s => s.status === 'completed' && s.endDate && new Date(s.endDate) >= oneWeekAgo
  );

  if (totalPendingApprovals > 0) {
    return `Você tem ${totalPendingApprovals} ${totalPendingApprovals === 1 ? 'aprovação pendente' : 'aprovações pendentes'} para revisar.`;
  }

  if (recentCompletions.length > 0) {
    const latest = recentCompletions[0];
    const project = activeProjects.find(p => {
      const stages = getProjectStages(p.id);
      return stages.some(s => s.id === latest.id);
    });
    if (project) {
      return `A etapa "${latest.name}" de ${project.name} foi concluída recentemente.`;
    }
  }

  if (recentUpdatesCount > 0) {
    return `${recentUpdatesCount} ${recentUpdatesCount === 1 ? 'atualização recente' : 'atualizações recentes'} nas suas obras.`;
  }

  if (activeProjects.length === 0) return 'Nenhuma obra ativa no momento.';
  return `Você tem ${activeProjects.length} ${activeProjects.length === 1 ? 'obra ativa' : 'obras ativas'}.`;
}

const springTransition = { type: 'spring' as const, stiffness: 260, damping: 24, mass: 0.8 };
const childVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { ...springTransition, delay: 0.05 + i * 0.02 },
  }),
};

/** Métrica do cluster: número tabular + rótulo. */
function HeroMetric({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="px-6 text-center first:pl-0 last:pr-0">
      <p className={cn('t-display font-semibold font-mono-data leading-none', tone ?? 'text-foreground')}>
        {value}
      </p>
      <p className="section-label mt-2">{label}</p>
    </div>
  );
}

interface DashboardHeroProps {
  firstName: string;
  activeProjectsCount: number;
  totalPendingApprovals: number;
  recentUpdatesCount: number;
  allStages: Stage[];
  activeProjects: { name: string; id: string }[];
  onlineCount: number;
  avgProgress?: number;
  nearestDeadlineDays?: number;
  approvalsHref?: string;
}

export function DashboardHero({
  firstName,
  activeProjectsCount,
  totalPendingApprovals,
  recentUpdatesCount,
  allStages,
  activeProjects,
  onlineCount,
  avgProgress = 0,
  nearestDeadlineDays,
  approvalsHref = '/client/projects',
}: DashboardHeroProps) {
  const subtitle = getContextualSubtitle(activeProjects, allStages, recentUpdatesCount, totalPendingApprovals);
  const today = format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR });
  const greeting = getGreeting();

  const deadlineTone =
    nearestDeadlineDays === undefined ? undefined
      : nearestDeadlineDays < 0 ? 'text-status-error'
      : nearestDeadlineDays < 30 ? 'text-status-warning'
      : undefined;

  return (
    <motion.div
      className="panel w-full overflow-hidden"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springTransition}
    >
      <div className="flex items-center justify-between gap-8 w-full p-6 md:px-9 md:py-8">
        {/* Left — texto */}
        <div className="min-w-0 flex-1">
          {/* Data + presença */}
          <motion.div
            className="flex items-center gap-3 mb-3.5"
            custom={0}
            initial="hidden"
            animate="visible"
            variants={childVariants}
          >
            <span className="section-label text-muted-foreground">{today}</span>
            {onlineCount > 0 && (
              <>
                <span aria-hidden className="h-3 w-px bg-border" />
                <span className="flex items-center gap-1.5 section-label text-muted-foreground">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-status-success" />
                  <span className="font-mono-data">{onlineCount}</span>
                  {onlineCount === 1 ? 'profissional online' : 'profissionais online'}
                </span>
              </>
            )}
          </motion.div>

          {/* Saudação */}
          <motion.div
            className="flex items-center gap-3"
            custom={1}
            initial="hidden"
            animate="visible"
            variants={childVariants}
          >
            <greeting.Icon className="h-6 w-6 shrink-0 text-muted-foreground" />
            <h1 className="t-hero font-semibold text-foreground">
              {greeting.text}, {firstName}
            </h1>
          </motion.div>

          {/* Subtítulo */}
          <motion.p
            className="t-body text-muted-foreground max-w-[500px] mt-2.5"
            custom={2}
            initial="hidden"
            animate="visible"
            variants={childVariants}
          >
            {subtitle}
          </motion.p>

          {/* CTA */}
          {totalPendingApprovals > 0 && (
            <motion.div custom={3} initial="hidden" animate="visible" variants={childVariants}>
              <Link
                to={approvalsHref}
                className="mt-5 inline-flex items-center gap-2 rounded-[6px] bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-primary/90 active:translate-y-px"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                Ver {totalPendingApprovals} {totalPendingApprovals === 1 ? 'aprovação' : 'aprovações'}
              </Link>
            </motion.div>
          )}
        </div>

        {/* Right — métricas */}
        <motion.div
          className="hidden md:flex items-center shrink-0 self-center divide-x divide-border rounded-[6px] border border-border bg-secondary px-6 py-5"
          custom={2}
          initial="hidden"
          animate="visible"
          variants={childVariants}
        >
          <HeroMetric value={String(activeProjectsCount)} label="Obras" />
          <HeroMetric value={`${avgProgress}%`} label="Progresso" />
          {nearestDeadlineDays !== undefined && (
            <HeroMetric
              value={`${Math.abs(nearestDeadlineDays)}d`}
              label={nearestDeadlineDays < 0 ? 'Acima do prazo' : 'Restantes'}
              tone={deadlineTone}
            />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
