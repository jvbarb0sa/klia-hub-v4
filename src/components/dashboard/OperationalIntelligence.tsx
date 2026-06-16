import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { differenceInDays, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowRight, Briefcase, FileCheck, MessageSquare, Activity } from 'lucide-react';
import { useProjectStore } from '@/stores/projectStore';
import { usePendingApprovalsCount } from '@/hooks/usePendingApprovalsCount';
import { useChatUnreadCount } from '@/hooks/useChatUnreadCount';
import { getProjectStages } from '@/stores/projectStore';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

type Severity = 'normal' | 'attention' | 'critical';

interface AgentSignal {
  label: string;
  count: number;
  tone?: 'attention' | 'critical' | 'normal';
}

interface AgentCard {
  key: string;
  icon: React.ElementType;
  name: string;
  scope: string;
  severity: Severity;
  total: number;
  summary: string;
  signals: AgentSignal[];
  cta: { label: string; href: string };
  analyzedAt: Date;
}

const severityToken: Record<Severity, { dot: string; label: string; text: string; ring: string }> = {
  normal:    { dot: 'bg-status-success',  label: 'Normal',  text: 'text-status-success',  ring: 'ring-status-success/20' },
  attention: { dot: 'bg-status-warning',  label: 'Atenção', text: 'text-status-warning',  ring: 'ring-status-warning/25' },
  critical:  { dot: 'bg-destructive',     label: 'Crítico', text: 'text-destructive',     ring: 'ring-destructive/30' },
};

function pickSeverity(critical: number, attention: number): Severity {
  if (critical > 0) return 'critical';
  if (attention > 0) return 'attention';
  return 'normal';
}

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

export function OperationalIntelligence() {
  const { projects, updates } = useProjectStore();
  const pendingApprovalsCount = usePendingApprovalsCount();
  const unreadCount = useChatUnreadCount();

  const agents: AgentCard[] = useMemo(() => {
    const now = new Date();
    const active = projects.filter(p => p.status === 'active' || p.status === 'risk');

    // ── Agente de Projetos ──
    const lastUpdateByProject = new Map<string, number>();
    updates.forEach(u => {
      const t = new Date(u.createdAt).getTime();
      const prev = lastUpdateByProject.get(u.projectId) ?? 0;
      if (t > prev) lastUpdateByProject.set(u.projectId, t);
    });
    const stale = active.filter(p => {
      const last = lastUpdateByProject.get(p.id);
      if (!last) return true;
      return differenceInDays(now, new Date(last)) > 7;
    });
    let blocked = 0;
    let overdue = 0;
    active.forEach(p => {
      const stages = getProjectStages(p.id);
      blocked += stages.filter(s => s.status === 'blocked').length;
      if (differenceInDays(new Date(p.deadline), now) < 0) overdue += 1;
    });
    const projSignals: AgentSignal[] = ([
      { label: 'sem atualização >7d', count: stale.length, tone: 'attention' as const },
      { label: 'etapas bloqueadas',   count: blocked,      tone: 'critical'  as const },
      { label: 'prazo ultrapassado',  count: overdue,      tone: 'critical'  as const },
    ] as AgentSignal[]).filter(s => s.count > 0);
    const projTotal = projSignals.reduce((a, b) => a + b.count, 0);
    const projSummary = projTotal === 0
      ? 'Operação sem gargalos detectados.'
      : overdue > 0
        ? `${overdue} obra${overdue > 1 ? 's' : ''} com prazo ultrapassado.`
      : blocked > 0
        ? `${blocked} etapa${blocked > 1 ? 's' : ''} bloqueada${blocked > 1 ? 's' : ''} aguardando desbloqueio.`
        : `${stale.length} obra${stale.length > 1 ? 's' : ''} sem atualização há mais de 7 dias.`;

    // ── Agente de Aprovações ──
    const appSignals: AgentSignal[] = ([
      { label: 'aprovações de cliente',  count: pendingApprovalsCount, tone: 'attention' as const },
    ] as AgentSignal[]).filter(s => s.count > 0);
    const appTotal = appSignals.reduce((a, b) => a + b.count, 0);
    const appSummary = appTotal === 0
      ? 'Nenhuma decisão aguardando resposta.'
      : `${pendingApprovalsCount} aprovação${pendingApprovalsCount > 1 ? 'ões' : ''} aguardam decisão.`;

    // ── Agente de Comunicação ──
    const commSignals: AgentSignal[] = ([
      { label: 'mensagens não lidas', count: unreadCount, tone: 'attention' as const },
    ] as AgentSignal[]).filter(s => s.count > 0);
    const commTotal = commSignals.reduce((a, b) => a + b.count, 0);
    const commSummary = commTotal === 0
      ? 'Sem pendências de comunicação.'
      : `${unreadCount} mensagem${unreadCount > 1 ? 'ns' : ''} aguardando leitura ou resposta.`;

    return [
      {
        key: 'projects',
        icon: Briefcase,
        name: 'Agente de Projetos',
        scope: 'Gargalos, prazos e etapas paradas',
        severity: pickSeverity(blocked + overdue, stale.length),
        total: projTotal,
        summary: projSummary,
        signals: projSignals,
        cta: { label: 'Ver projetos', href: '/internal/projects' },
        analyzedAt: now,
      },
      {
        key: 'approvals',
        icon: FileCheck,
        name: 'Agente de Aprovações',
        scope: 'Decisões pendentes do cliente',
        severity: pickSeverity(0, pendingApprovalsCount),
        total: appTotal,
        summary: appSummary,
        signals: appSignals,
        cta: { label: 'Revisar aprovações', href: '/internal/projects' },
        analyzedAt: now,
      },
      {
        key: 'comm',
        icon: MessageSquare,
        name: 'Agente de Comunicação',
        scope: 'Mensagens e pendências de resposta',
        severity: pickSeverity(0, unreadCount),
        total: commTotal,
        summary: commSummary,
        signals: commSignals,
        cta: { label: 'Ver conversas', href: '/internal/chat' },
        analyzedAt: now,
      },
    ];
  }, [projects, updates, pendingApprovalsCount, unreadCount]);

  const totalSignals = agents.reduce((a, b) => a + b.total, 0);
  const worst = agents.reduce<Severity>((acc, a) => {
    if (a.severity === 'critical') return 'critical';
    if (a.severity === 'attention' && acc !== 'critical') return 'attention';
    return acc;
  }, 'normal');

  return (
    <section
      aria-label="Inteligência Operacional"
      className="rounded-[6px] border border-border bg-card overflow-hidden"
    >
      <header className="px-5 py-4 md:py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 md:gap-2.5 min-w-0">
          <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 md:h-10 sm:h-7 md:w-7 rounded-md bg-secondary flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4 md:h-3.5 md:w-3.5 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[15px] md:text-[13px] font-semibold text-foreground leading-tight">Inteligência Operacional</h3>
            <p className="text-[12px] md:text-[11px] text-muted-foreground mt-1 md:mt-0.5 leading-snug md:truncate">
              Sinais automáticos sobre projetos, aprovações e comunicação que exigem atenção.
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <span className={cn('h-1.5 w-1.5 rounded-full', severityToken[worst].dot)} />
          <span className="text-[10px] font-mono-data uppercase tracking-wider text-muted-foreground">
            <span className="tabular-nums text-foreground">{totalSignals}</span> sinais
          </span>
        </div>
      </header>
      <Separator />
      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {agents.map(agent => {
          const Icon = agent.icon;
          const tone = severityToken[agent.severity];
          return (
            <motion.article
              key={agent.key}
              variants={fadeUp}
              className="px-5 py-5 md:py-4 flex flex-col gap-3.5 md:gap-3"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 md:gap-2.5 min-w-0">
                  <div className={cn(
                    'h-10 w-10 sm:h-8 sm:w-8 md:h-7 md:w-7 rounded-md bg-secondary flex items-center justify-center shrink-0 ring-1 ring-inset',
                    agent.severity === 'normal' ? 'ring-border' : tone.ring,
                  )}>
                    <Icon className="h-4 w-4 md:h-3.5 md:w-3.5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] md:text-[12px] font-semibold text-foreground truncate">{agent.name}</p>
                    <p className="text-[12px] md:text-[10px] text-muted-foreground truncate mt-1 md:mt-0.5">{agent.scope}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={cn('h-2 w-2 md:h-1.5 md:w-1.5 rounded-full', tone.dot, agent.severity === 'critical' && 'animate-pulse')} />
                  <span className={cn('text-[10.5px] md:text-[9px] font-bold uppercase tracking-wider', tone.text)}>
                    {tone.label}
                  </span>
                </div>
              </div>

              {/* Metric */}
              <div className="flex items-baseline gap-2">
                <span className={cn(
                  'text-[26px] md:text-[22px] font-display font-semibold tabular-nums leading-none',
                  agent.total === 0 ? 'text-muted-foreground/60' : 'text-foreground',
                )}>
                  {agent.total}
                </span>
                <span className="text-[11px] md:text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  {agent.total === 1 ? 'sinal' : 'sinais'}
                </span>
              </div>

              {/* Summary */}
              <p className="text-[14px] md:text-[12px] text-foreground/90 leading-snug">
                {agent.summary}
              </p>

              {/* Signal chips */}
              {agent.signals.length > 0 && (
                <ul className="flex flex-wrap gap-2 md:gap-1.5">
                  {agent.signals.map((s, i) => (
                    <li
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2 py-1 md:px-1.5 md:py-0.5 rounded-[4px] border border-border bg-background text-[12px] md:text-[10px] text-muted-foreground"
                    >
                      <span className="font-mono-data tabular-nums text-foreground font-semibold">{s.count}</span>
                      <span className="truncate max-w-[140px]">{s.label}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Footer: CTA + timestamp */}
              <div className="flex items-center justify-between mt-auto pt-2 md:pt-1 gap-2">
                <Link
                  to={agent.cta.href}
                  className={cn(
                    'group inline-flex items-center gap-1 text-[13px] md:text-[11px] font-semibold transition-colors',
                    agent.total === 0
                      ? 'text-muted-foreground hover:text-foreground'
                      : 'text-foreground hover:text-primary',
                  )}
                >
                  {agent.cta.label}
                  <ArrowRight className="h-3.5 w-3.5 md:h-3 md:w-3 group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <span className="text-[10.5px] md:text-[9px] text-muted-foreground/70 font-mono-data uppercase tracking-wider text-right">
                  análise {formatDistanceToNow(agent.analyzedAt, { addSuffix: true, locale: ptBR })}
                </span>
              </div>
            </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}

export default OperationalIntelligence;