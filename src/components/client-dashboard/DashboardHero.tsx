import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { addDays } from 'date-fns';
import { getProjectStages } from '@/stores/projectStore';
import { Sparkline } from '@/components/dashboard/Sparkline';
import type { Stage } from '@/types';
import { ArrowRight, Sun, Sunset, Moon } from 'lucide-react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useRef } from 'react';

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

/** Animated counter */
function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionVal = useMotionValue(0);
  const rounded = useTransform(motionVal, v => Math.round(v));

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.8,
      ease: [0.25, 0.46, 0.45, 0.94],
    });
    const unsub = rounded.on('change', v => {
      if (ref.current) ref.current.textContent = `${v}${suffix}`;
    });
    return () => { controls.stop(); unsub(); };
  }, [value, suffix, motionVal, rounded]);

  return <span ref={ref}>{`0${suffix}`}</span>;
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

  return (
    <motion.div
      className="relative overflow-hidden bg-card/60 backdrop-blur-xl border border-border/50"
      style={{
        width: '100%',
        borderRadius: 6,
      }}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springTransition}
    >
      {/* Accent line at top */}
      <div
        className="absolute top-0 left-0 right-0"
        style={{
          height: 2,
          background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--primary) / 0.3), transparent)',
        }}
      />

      <div className="relative flex items-center justify-between gap-8 w-full" style={{ padding: '32px 36px' }}>
        {/* Left - text */}
        <div className="min-w-0 flex-1">
          {/* Date + online */}
          <motion.div
            className="flex items-center gap-3"
            style={{ marginBottom: 14 }}
            custom={0}
            initial="hidden"
            animate="visible"
            variants={childVariants}
          >
            <span className="text-muted-foreground" style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {today}
            </span>
            {onlineCount > 0 && (
              <>
                <div className="bg-border" style={{ width: 1, height: 12 }} />
                <div className="flex items-center gap-1.5">
                  <div
                    className="animate-pulse rounded-full"
                    style={{ width: 6, height: 6, background: 'hsl(var(--status-success))' }}
                  />
                  <span className="text-muted-foreground" style={{ fontSize: 11 }}>
                    {onlineCount} {onlineCount === 1 ? 'profissional online' : 'profissionais online'}
                  </span>
                </div>
              </>
            )}
          </motion.div>

          {/* Greeting with icon */}
          <motion.div
            className="flex items-center gap-3"
            custom={1}
            initial="hidden"
            animate="visible"
            variants={childVariants}
          >
            <greeting.Icon
              className="shrink-0 text-primary/60"
              style={{ width: 28, height: 28 }}
            />
            <h1
              className="text-foreground"
              style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-0.6px', lineHeight: 1.1 }}
            >
              {greeting.text}, {firstName}
            </h1>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            className="text-muted-foreground"
            style={{ fontSize: 14, lineHeight: 1.6, maxWidth: 500, marginTop: 10 }}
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
                className="inline-flex items-center gap-2 transition-[background-color,transform] duration-150 ease-out hover:bg-primary/90 active:translate-y-[1px] bg-primary text-primary-foreground"
                style={{
                  marginTop: 18,
                  borderRadius: 6,
                  padding: '9px 18px',
                  fontSize: 13,
                  fontWeight: 600,
                  boxShadow: '0 4px 14px hsl(var(--primary) / 0.25)',
                }}
              >
                <ArrowRight className="h-3.5 w-3.5" />
                Ver {totalPendingApprovals} {totalPendingApprovals === 1 ? 'aprovação' : 'aprovações'}
              </Link>
            </motion.div>
          )}
        </div>

        {/* Right - KPI widget */}
        <motion.div
          className="hidden md:flex items-center shrink-0 bg-secondary/70 border border-border/60"
          style={{
            borderRadius: 6,
            padding: '20px 26px',
            alignSelf: 'center',
          }}
          custom={2}
          initial="hidden"
          animate="visible"
          variants={childVariants}
        >
          {/* Obras */}
          <div className="text-center relative" style={{ padding: '0 24px' }}>
            <p className="text-foreground tabular-nums" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 4 }}>
              <AnimatedNumber value={activeProjectsCount} />
            </p>
            <Sparkline
              data={(() => {
                const b = Math.max(1, activeProjectsCount - 1);
                return [b, b, b + 1, b, activeProjectsCount, activeProjectsCount, activeProjectsCount];
              })()}
              width={44}
              height={16}
              color="hsl(var(--foreground))"
              className="mx-auto mb-1"
            />
            <p className="text-muted-foreground/60" style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Obras
            </p>
            <div className="absolute bg-border/60" style={{ right: 0, top: '10%', bottom: '10%', width: 1 }} />
          </div>

          {/* Progresso */}
          <div className="text-center relative" style={{ padding: '0 24px' }}>
            <p className="text-foreground tabular-nums" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 4 }}>
              <AnimatedNumber value={avgProgress} suffix="%" />
            </p>
            <Sparkline
              data={(() => {
                const p = avgProgress;
                return [Math.max(0, p - 15), Math.max(0, p - 10), Math.max(0, p - 6), Math.max(0, p - 3), Math.max(0, p - 1), p, p];
              })()}
              width={44}
              height={16}
              color="hsl(var(--primary))"
              className="mx-auto mb-1"
            />
            <p className="text-muted-foreground/60" style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Progresso
            </p>
            {nearestDeadlineDays !== undefined && (
              <div className="absolute bg-border/60" style={{ right: 0, top: '10%', bottom: '10%', width: 1 }} />
            )}
          </div>

          {/* Prazo */}
          {nearestDeadlineDays !== undefined && (
            <div className="text-center" style={{ padding: '0 24px' }}>
              <p className="tabular-nums" style={{
                fontSize: 26, fontWeight: 600, lineHeight: 1, marginBottom: 4,
                letterSpacing: '-0.5px',
                color: nearestDeadlineDays < 0
                  ? 'hsl(var(--destructive))'
                  : nearestDeadlineDays < 30
                    ? 'hsl(var(--status-warning))'
                    : undefined,
              }}>
                <AnimatedNumber value={Math.abs(nearestDeadlineDays)} suffix="d" />
              </p>
              <Sparkline
                data={(() => {
                  const d = Math.abs(nearestDeadlineDays);
                  return [d + 14, d + 10, d + 7, d + 4, d + 2, d, d];
                })()}
                width={44}
                height={16}
                color={nearestDeadlineDays < 0 ? 'hsl(var(--destructive))' : nearestDeadlineDays < 30 ? 'hsl(var(--status-warning))' : 'hsl(var(--muted-foreground))'}
                className="mx-auto mb-1"
              />
              <p className="text-muted-foreground/60" style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {nearestDeadlineDays < 0 ? 'Acima do prazo' : 'Restantes'}
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
