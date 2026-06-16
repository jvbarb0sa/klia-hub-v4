import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowRight, Activity, CheckCircle2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useOperationalSignals } from '@/hooks/useOperationalSignals';
import {
  CATEGORY_LABEL,
  type SignalCategory,
  type SignalSeverity,
} from '@/lib/operationalSignals';

type Filter = 'all' | 'critical' | SignalCategory;

const SEVERITY_DOT: Record<SignalSeverity, string> = {
  critical: 'bg-destructive',
  attention: 'bg-status-warning',
};
const SEVERITY_TEXT: Record<SignalSeverity, string> = {
  critical: 'text-destructive',
  attention: 'text-status-warning',
};
const SEVERITY_LABEL: Record<SignalSeverity, string> = {
  critical: 'Crítico',
  attention: 'Atenção',
};

interface SignalsCenterProps {
  /** quando true, mostra todos os sinais sem cortar (página dedicada) */
  full?: boolean;
}

export function SignalsCenter({ full = false }: SignalsCenterProps) {
  const signals = useOperationalSignals();
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(() => {
    const c = { total: signals.length, critical: 0, attention: 0 } as {
      total: number; critical: number; attention: number;
    };
    signals.forEach(s => { c[s.severity] += 1; });
    return c;
  }, [signals]);

  const filtered = useMemo(() => {
    if (filter === 'all') return signals;
    if (filter === 'critical') return signals.filter(s => s.severity === 'critical');
    return signals.filter(s => s.category === filter);
  }, [signals, filter]);

  const visible = full ? filtered : filtered.slice(0, 8);
  const remaining = filtered.length - visible.length;

  const chips: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'Todos', count: signals.length },
    { key: 'critical', label: 'Críticos', count: counts.critical },
    { key: 'projects', label: CATEGORY_LABEL.projects, count: signals.filter(s => s.category === 'projects').length },
    { key: 'approvals', label: CATEGORY_LABEL.approvals, count: signals.filter(s => s.category === 'approvals').length },
    { key: 'communication', label: CATEGORY_LABEL.communication, count: signals.filter(s => s.category === 'communication').length },
  ];

  return (
    <section
      aria-label="Central de Sinais"
      className="rounded-[6px] border border-border bg-card overflow-hidden"
    >
      {/* Header */}
      <header className="px-4 md:px-5 py-3.5 flex items-start md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md bg-secondary flex items-center justify-center shrink-0">
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold text-foreground leading-tight">Central de Sinais</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug md:truncate">
              O que exige ação agora. Cada sinal tem impacto e próxima ação.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3 shrink-0 text-[10px] font-mono-data uppercase tracking-wider text-muted-foreground mt-0.5 md:mt-0">
          <span className="hidden sm:inline">
            <span className="tabular-nums text-foreground font-semibold">{counts.total}</span> sinais
          </span>
          {counts.critical > 0 && (
            <span className={cn('flex items-center gap-1.5', SEVERITY_TEXT.critical)}>
              <span className={cn('h-1.5 w-1.5 rounded-full animate-pulse', SEVERITY_DOT.critical)} />
              <span className="tabular-nums font-semibold">{counts.critical}</span><span className="hidden sm:inline"> críticos</span>
            </span>
          )}
        </div>
      </header>

      {/* Filter chips */}
      {signals.length > 0 && (
        <>
          <Separator />
          <div className="px-3 md:px-5 py-2 md:py-2 flex items-center gap-1.5 md:gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map(chip => {
              const isActive = filter === chip.key;
              const disabled = chip.count === 0 && chip.key !== 'all';
              // hide empty chips on mobile to avoid clutter
              if (disabled) {
                return (
                  <button
                    key={chip.key}
                    disabled
                    className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[11px] font-semibold text-muted-foreground opacity-40 pointer-events-none shrink-0"
                  >
                    {chip.label}
                    <span className="tabular-nums font-mono-data text-[10px]">{chip.count}</span>
                  </button>
                );
              }
              return (
                <button
                  key={chip.key}
                  onClick={() => setFilter(chip.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 md:px-2 h-9 md:h-auto md:py-1 rounded-[4px] text-[12px] md:text-[11px] font-semibold transition-colors shrink-0',
                    isActive
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/50',
                  )}
                >
                  {chip.label}
                  <span className={cn(
                    'tabular-nums font-mono-data text-[11px] md:text-[10px]',
                    isActive ? 'text-background/80' : 'text-muted-foreground',
                  )}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <Separator />

      {/* Empty state */}
      {signals.length === 0 && (
        <div className="px-5 py-8 flex items-center gap-3 text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-status-success shrink-0" />
          <div>
            <p className="text-[13px] font-semibold text-foreground">Operação sem gargalos detectados</p>
            <p className="text-[11px] mt-0.5">Nenhum sinal acionável no momento.</p>
          </div>
        </div>
      )}

      {/* Signal list */}
      {visible.length > 0 && (
        <motion.ul
          initial="hidden"
          animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.03 } } }}
        >
          {visible.map(s => (
            <motion.li
              key={s.id}
              variants={{
                hidden: { opacity: 0, y: 4 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.18 } },
              }}
              className="border-b border-border/40 last:border-b-0"
            >
              <Link
                to={s.href}
                className="group flex items-start gap-3 px-4 md:px-5 py-4 md:py-3 hover:bg-accent/40 active:bg-accent/60 transition-colors"
              >
                {/* Severity dot */}
                <span
                  className={cn(
                    'mt-2 md:mt-1.5 h-2 w-2 md:h-1.5 md:w-1.5 rounded-full shrink-0',
                    SEVERITY_DOT[s.severity],
                    s.severity === 'critical' && 'animate-pulse',
                  )}
                />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className={cn(
                      'text-[10.5px] md:text-[9px] font-bold uppercase tracking-wider shrink-0',
                      SEVERITY_TEXT[s.severity],
                    )}>
                      {SEVERITY_LABEL[s.severity]}
                    </span>
                    <span className="text-[10.5px] md:text-[9px] uppercase tracking-wider text-muted-foreground font-semibold shrink-0">
                      · {CATEGORY_LABEL[s.category]}
                    </span>
                  </div>
                  <p className="text-[15px] md:text-[13px] font-semibold text-foreground mt-1 md:mt-0.5 leading-snug">
                    {s.title}
                  </p>
                  <p className="text-[13px] md:text-[11px] text-muted-foreground mt-1 md:mt-0.5 leading-snug">
                    {s.impact}
                  </p>
                  <p className="text-[13px] md:text-[11px] text-foreground/90 mt-1.5 md:mt-1 leading-snug">
                    <span className="text-muted-foreground">Próxima ação · </span>
                    {s.nextAction}
                  </p>
                </div>

                {/* CTA */}
                <ArrowRight className="hidden md:block h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}

      {/* Footer */}
      {!full && remaining > 0 && (
        <>
          <Separator />
          <div className="px-5 py-2.5 flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              <span className="tabular-nums font-mono-data text-foreground font-semibold">{remaining}</span> sinal{remaining > 1 ? 'is' : ''} adicional{remaining > 1 ? 'is' : ''}
            </span>
            <Link
              to="/internal/signals"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground hover:text-primary transition-colors"
            >
              Ver todos
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </>
      )}

      {/* Timestamp footer for full mode */}
      {full && signals.length > 0 && (
        <>
          <Separator />
          <div className="px-5 py-2.5">
            <span className="text-[10px] text-muted-foreground/70 font-mono-data uppercase tracking-wider">
              Análise {formatDistanceToNow(new Date(), { addSuffix: true, locale: ptBR })}
            </span>
          </div>
        </>
      )}
    </section>
  );
}

export default SignalsCenter;