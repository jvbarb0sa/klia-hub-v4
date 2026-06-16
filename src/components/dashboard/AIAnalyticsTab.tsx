import { useState, useMemo, useRef } from 'react';
import { differenceInCalendarDays, parseISO, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, RefreshCw, Brain, AlertTriangle, TrendingUp,
  ShieldAlert, Lightbulb, BarChart3, Clock,
  ArrowUpRight, ArrowDownRight, Minus, Target,
  DollarSign, CalendarDays, Activity, Zap,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { formatCurrency } from '@/lib/utils';
import { ProgressRing } from './ProgressRing';
import { RadialGauge } from './RadialGauge';
import type { Project, Cost } from '@/types';
import { toast } from 'sonner';
import { exportAIDiagnosticPDF } from '@/lib/aiDiagnosticPdfExport';
import { FileDown } from 'lucide-react';

/* ─── Types ─── */
interface ProjectDiag {
  nome: string;
  idp: number;
  idpStatus: 'adiantado' | 'no_prazo' | 'atrasado';
  idc: number;
  idcStatus: 'eficiente' | 'no_limite' | 'ineficiente';
  risco: 'baixo' | 'medio' | 'alto';
  analise: string;
  progressoFisico: string;
  orcamentoConsumido: string;
}

interface AlertaCritico {
  titulo: string;
  descricao: string;
  projeto: string;
}

interface Recomendacao {
  acao: string;
  prazo: string;
  prioridade: 'alta' | 'media' | 'baixa';
}

interface Diagnostico {
  resumoExecutivo: string;
  projetos: ProjectDiag[];
  alertasCriticos: AlertaCritico[];
  recomendacoes: Recomendacao[];
  tendencias: string;
}

interface Props {
  projects: Project[];
  costs: Cost[];
  selectedProjectId: string;
}

/* ─── Payload builder ─── */
function buildPortfolioPayload(projects: Project[], costs: Cost[]) {
  return projects.map(p => {
    const now = new Date();
    const start = parseISO(p.startDate);
    const end = parseISO(p.deadline);
    const totalDays = Math.max(1, differenceInCalendarDays(end, start));
    const elapsedDays = Math.max(0, differenceInCalendarDays(now, start));

    const temporalProgress = Math.min(100, Math.round((elapsedDays / totalDays) * 100));
    const physicalProgress = getProjectProgressWithChecklist(p.id);
    const projectCosts = costs.filter(c => c.projectId === p.id);
    const totalSpent = projectCosts.reduce((s, c) => s + c.amount, 0);
    const budgetUsed = p.budget > 0 ? Math.round((totalSpent / p.budget) * 100) : 0;

    const idp = temporalProgress > 0 ? +(physicalProgress / temporalProgress).toFixed(2) : 1;
    const idc = budgetUsed > 0 ? +(physicalProgress / budgetUsed).toFixed(2) : 1;

    return {
      nome: p.name,
      status: p.status,
      orcamento: formatCurrency(p.budget),
      gasto: formatCurrency(totalSpent),
      saldo: formatCurrency(p.budget - totalSpent),
      prazo: p.deadline,
      inicio: p.startDate,
      diasRestantes: Math.max(0, differenceInCalendarDays(end, now)),
      progressoFisico: `${physicalProgress}%`,
      progressoTemporal: `${temporalProgress}%`,
      orcamentoConsumido: `${budgetUsed}%`,
      idp,
      idc,
      custosPendentes: projectCosts.filter(c => c.status === 'pending').length,
      custosPagos: projectCosts.filter(c => c.status === 'paid').length,
      totalCustos: projectCosts.length,
    };
  });
}

/* ─── Helpers ─── */
const riskConfig = {
  baixo: { label: 'Baixo', color: 'text-[hsl(var(--status-success))]', bg: 'bg-[hsl(var(--status-success))]/10', border: 'border-[hsl(var(--status-success))]/20', dot: 'bg-[hsl(var(--status-success))]' },
  medio: { label: 'Médio', color: 'text-[hsl(var(--status-warning))]', bg: 'bg-[hsl(var(--status-warning))]/10', border: 'border-[hsl(var(--status-warning))]/20', dot: 'bg-[hsl(var(--status-warning))]' },
  alto: { label: 'Alto', color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20', dot: 'bg-destructive' },
};

const prioConfig = {
  alta: { label: 'Alta', color: 'text-destructive', bg: 'bg-destructive/10', borderColor: 'border-l-destructive' },
  media: { label: 'Média', color: 'text-[hsl(var(--status-warning))]', bg: 'bg-[hsl(var(--status-warning))]/10', borderColor: 'border-l-[hsl(var(--status-warning))]' },
  baixa: { label: 'Baixa', color: 'text-[hsl(var(--status-success))]', bg: 'bg-[hsl(var(--status-success))]/10', borderColor: 'border-l-[hsl(var(--status-success))]' },
};

function metricColor(v: number) {
  if (v >= 1) return 'text-[hsl(var(--status-success))]';
  if (v >= 0.85) return 'text-[hsl(var(--status-warning))]';
  return 'text-destructive';
}

function metricBg(v: number) {
  if (v >= 1) return 'bg-[hsl(var(--status-success))]/8';
  if (v >= 0.85) return 'bg-[hsl(var(--status-warning))]/8';
  return 'bg-destructive/8';
}

function metricIcon(status: string) {
  if (status === 'adiantado' || status === 'eficiente') return <ArrowUpRight className="h-3 w-3 text-[hsl(var(--status-success))]" />;
  if (status === 'no_prazo' || status === 'no_limite') return <Minus className="h-3 w-3 text-muted-foreground" />;
  return <ArrowDownRight className="h-3 w-3 text-destructive" />;
}

function parsePercent(s: string) {
  return parseInt(s.replace('%', ''), 10) || 0;
}

function riskScore(projetos: ProjectDiag[]) {
  if (!projetos.length) return 0;
  const weights = { baixo: 20, medio: 55, alto: 90 };
  const avg = projetos.reduce((s, p) => s + weights[p.risco], 0) / projetos.length;
  return Math.round(avg);
}

function riskTone(score: number): 'default' | 'warning' | 'danger' {
  if (score <= 35) return 'default';
  if (score <= 60) return 'warning';
  return 'danger';
}

/* ─── Mini KPI for Hero ─── */
function HeroKpi({ icon: Icon, label, value, delay }: { icon: any; label: string; value: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex items-center gap-3 panel px-4 py-3"
    >
      <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-md bg-secondary flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4 text-muted-foreground/60" />
      </div>
      <div className="min-w-0">
        <p className="text-[18px] font-bold font-mono-data text-foreground leading-none tracking-tight truncate">{value}</p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55 mt-0.5">{label}</p>
      </div>
    </motion.div>
  );
}

/* ─── Main component ─── */
export function AIAnalyticsTab({ projects, costs, selectedProjectId }: Props) {
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<Date | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef(0);

  const activeProjects = useMemo(() => {
    return selectedProjectId === 'all'
      ? projects
      : projects.filter(p => p.id === selectedProjectId);
  }, [projects, selectedProjectId]);

  const portfolio = useMemo(() => buildPortfolioPayload(activeProjects, costs), [activeProjects, costs]);

  // Pre-computed hero KPIs
  const heroStats = useMemo(() => {
    const avgProgress = activeProjects.length
      ? Math.round(portfolio.reduce((s, p) => s + parsePercent(p.progressoFisico), 0) / portfolio.length)
      : 0;
    const totalBudget = activeProjects.reduce((s, p) => s + p.budget, 0);
    const avgDays = portfolio.length
      ? Math.round(portfolio.reduce((s, p) => s + p.diasRestantes, 0) / portfolio.length)
      : 0;
    return { avgProgress, totalBudget, avgDays };
  }, [activeProjects, portfolio]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setDiagnostico(null);
    startRef.current = Date.now();

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ai-analytics', {
        body: { portfolio },
      });

      if (fnError) throw new Error(fnError.message || 'Erro ao chamar a função');
      if (data?.error) throw new Error(data.error);
      if (!data?.diagnostico) throw new Error('Resposta inválida da IA');

      setDiagnostico(data.diagnostico);
      setGeneratedAt(new Date());
      setElapsedMs(Date.now() - startRef.current);
    } catch (e: any) {
      const msg = e?.message || 'Erro ao gerar diagnóstico';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const globalRisk = diagnostico ? riskScore(diagnostico.projetos) : 0;

  return (
    <div className="space-y-5">
      {/* ─── HERO CTA ─── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-hero p-6 relative overflow-hidden"
      >

        <div className="relative z-base">
          <div className="flex items-start gap-4 mb-5">
            <div className="h-11 w-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 ring-1 ring-primary/20">
              <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 mb-1">
                <h3 className="text-[16px] font-semibold text-foreground tracking-tight">Diagnóstico com Inteligência Artificial</h3>
                <span className="glass text-[9px] font-semibold uppercase tracking-wider text-primary px-2 py-0.5 rounded-full border border-primary/20">
                  Powered by KLia
                </span>
              </div>
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                Análise completa de {activeProjects.length} projeto{activeProjects.length !== 1 ? 's' : ''} com
                {' '}{costs.length} registro{costs.length !== 1 ? 's' : ''} de custo - IDP, IDC, alertas de risco e recomendações priorizadas.
              </p>
            </div>
          </div>

          {/* Hero KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <HeroKpi icon={Target} label="Projetos" value={String(activeProjects.length)} delay={0.05} />
            <HeroKpi icon={Activity} label="Progresso Médio" value={`${heroStats.avgProgress}%`} delay={0.1} />
            <HeroKpi icon={DollarSign} label="Orçamento Total" value={formatCurrency(heroStats.totalBudget)} delay={0.15} />
            <HeroKpi icon={CalendarDays} label="Dias Restantes (Méd)" value={String(heroStats.avgDays)} delay={0.2} />
          </div>

          <div className="flex items-center gap-4">
            <Button
              onClick={generate}
              disabled={loading || activeProjects.length === 0}
              size="lg"
              className="gap-2.5 shadow-md hover:shadow-lg transition-shadow text-white"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.85))',
              }}
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? 'Analisando portfólio…' : diagnostico ? 'Regenerar Diagnóstico' : 'Gerar Diagnóstico com IA'}
            </Button>
            {!diagnostico && !loading && (
              <span className="text-[11px] text-muted-foreground/50 hidden md:block">~ 15-30 segundos de análise</span>
            )}
          </div>
        </div>
      </motion.div>

      {/* ─── EMPTY STATE (preview do que será gerado) ─── */}
      {!diagnostico && !loading && !error && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-4"
        >
          {/* Feature highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: BarChart3, title: 'IDP & IDC', desc: 'Índices de desempenho de prazo e custo por projeto' },
              { icon: ShieldAlert, title: 'Alertas de Risco', desc: 'Identificação automática de projetos em risco' },
              { icon: Lightbulb, title: 'Recomendações', desc: 'Ações priorizadas com prazos sugeridos pela IA' },
              { icon: TrendingUp, title: 'Tendências', desc: 'Análise preditiva da evolução do portfólio' },
            ].map((feat, i) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.06 }}
                className="panel p-4 space-y-2"
              >
                <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-md bg-primary/8 flex items-center justify-center">
                  <feat.icon className="h-4 w-4 text-primary/70" />
                </div>
                <p className="text-[12px] font-semibold text-foreground">{feat.title}</p>
                <p className="text-[11px] text-muted-foreground/60 leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Ghost preview cards (blurred) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="relative"
          >
            <div className="absolute inset-0 z-base flex flex-col items-center justify-center">
              <div className="glass rounded-lg px-6 py-4 text-center border border-border/50 shadow-lg">
                <Brain className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-primary/60 mx-auto mb-2" />
                <p className="text-[13px] font-semibold text-foreground">Clique em "Gerar Diagnóstico" para começar</p>
                <p className="text-[11px] text-muted-foreground mt-1">A KLia vai analisar seus {activeProjects.length} projetos em detalhes</p>
              </div>
            </div>
            <div className="filter blur-[2px] opacity-40 pointer-events-none select-none" aria-hidden>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="panel p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="h-4 w-28 bg-muted rounded" />
                      <div className="h-5 w-14 bg-[hsl(var(--status-success))]/10 rounded-full" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-md bg-[hsl(var(--status-success))]/5 p-2.5">
                        <div className="h-3 w-8 bg-muted rounded mb-1" />
                        <div className="h-6 w-12 bg-[hsl(var(--status-success))]/20 rounded" />
                      </div>
                      <div className="rounded-md bg-[hsl(var(--status-warning))]/5 p-2.5">
                        <div className="h-3 w-8 bg-muted rounded mb-1" />
                        <div className="h-6 w-12 bg-[hsl(var(--status-warning))]/20 rounded" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full bg-muted rounded-full">
                        <div className="h-full bg-primary/20 rounded-full" style={{ width: `${40 + i * 20}%` }} />
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full">
                        <div className="h-full bg-[hsl(var(--status-warning))]/20 rounded-full" style={{ width: `${30 + i * 15}%` }} />
                      </div>
                    </div>
                    <div className="h-3 w-full bg-muted/60 rounded" />
                    <div className="h-3 w-3/4 bg-muted/40 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* ─── LOADING SKELETON ─── */}
      <AnimatePresence>
        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            {/* Summary skeleton */}
            <div className="panel p-6">
              <div className="flex gap-6">
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                </div>
                <Skeleton className="h-20 w-20 rounded-full shrink-0" />
              </div>
            </div>
            {/* Project cards skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="panel p-5 space-y-4">
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                  <div className="flex gap-3">
                    <Skeleton className="h-14 flex-1 rounded-md" />
                    <Skeleton className="h-14 flex-1 rounded-md" />
                  </div>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-2 w-full" />
                      <Skeleton className="h-2 w-4/5" />
                    </div>
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
            {/* Alerts timeline skeleton */}
            <div className="panel p-5 space-y-4">
              <Skeleton className="h-5 w-36" />
              <div className="flex gap-3">
                <Skeleton className="h-3 w-3 rounded-full shrink-0 mt-1" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
              <div className="flex gap-3">
                <Skeleton className="h-3 w-3 rounded-full shrink-0 mt-1" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── ERROR ─── */}
      {error && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="panel p-5 border border-destructive/30 bg-destructive/5 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-medium text-destructive">{error}</p>
            <p className="text-[12px] text-muted-foreground mt-1">Verifique sua conexão e tente novamente.</p>
          </div>
        </motion.div>
      )}

      {/* ─── RESULTADO ─── */}
      <AnimatePresence>
        {diagnostico && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-5"
          >
            {/* ── RESUMO EXECUTIVO (split layout with gauge) ── */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="panel p-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--primary) / 0.2))' }} />

              <div className="flex flex-col md:flex-row gap-6">
                {/* Left: text */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md bg-primary/10 flex items-center justify-center">
                      <Brain className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-[12px] font-semibold text-foreground uppercase tracking-wider">Resumo Executivo</h3>
                    <span className="ml-auto text-[9px] font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      Gerado por IA
                    </span>
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-[1.7]">
                    {diagnostico.resumoExecutivo}
                  </p>
                </div>

                {/* Right: gauge + mini-stats */}
                <div className="flex flex-col items-center gap-3 shrink-0 md:w-[180px]">
                  <RadialGauge
                    value={100 - globalRisk}
                    size={90}
                    strokeWidth={7}
                    label="Saúde"
                    tone={riskTone(globalRisk)}
                  />
                  <div className="grid grid-cols-3 gap-2 w-full">
                    <div className="text-center">
                      <p className="text-[16px] font-bold font-mono-data text-foreground leading-none">{diagnostico.projetos.length}</p>
                      <p className="text-[9px] text-muted-foreground/60 mt-0.5">Projetos</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[16px] font-bold font-mono-data text-destructive leading-none">{diagnostico.alertasCriticos.length}</p>
                      <p className="text-[9px] text-muted-foreground/60 mt-0.5">Alertas</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[16px] font-bold font-mono-data text-[hsl(var(--status-info))] leading-none">{diagnostico.recomendacoes.length}</p>
                      <p className="text-[9px] text-muted-foreground/60 mt-0.5">Ações</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* ── DIAGNÓSTICO POR PROJETO ── */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-2 mb-3 px-1">
                <BarChart3 className="h-4 w-4 text-foreground/40" />
                <h3 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">Diagnóstico por Projeto</h3>
                <span className="text-[10px] font-mono-data text-muted-foreground/50">{diagnostico.projetos.length} projeto{diagnostico.projetos.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {diagnostico.projetos.map((proj, i) => {
                  const risk = riskConfig[proj.risco];
                  const progFisico = parsePercent(proj.progressoFisico);
                  const progOrc = parsePercent(proj.orcamentoConsumido);

                  return (
                    <motion.div
                      key={proj.nome}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.06 }}
 className="panel p-5 hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out space-y-4 relative overflow-hidden group"
                    >
                      {/* Risk dot accent */}
                      <div className={`absolute top-0 left-0 w-1 h-full ${risk.dot} opacity-60`} />

                      {/* Header with ProgressRing */}
                      <div className="flex items-start justify-between gap-2 pl-2">
                        <div className="min-w-0">
                          <h4 className="text-[13px] font-semibold text-foreground leading-tight truncate">{proj.nome}</h4>
                          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1.5 ${risk.bg} ${risk.color}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${risk.dot}`} />
                            Risco {risk.label}
                          </span>
                        </div>
                        <ProgressRing value={progFisico} size={44} strokeWidth={3.5} />
                      </div>

                      {/* IDP & IDC pills */}
                      <div className="grid grid-cols-2 gap-2 pl-2">
                        <div className={`rounded-md px-3 py-2.5 ${metricBg(proj.idp)}`}>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55 block">IDP</span>
                          <div className="flex items-end gap-1 mt-0.5">
                            <span className={`text-[20px] font-bold font-mono-data leading-none tracking-tight ${metricColor(proj.idp)}`}>
                              {proj.idp.toFixed(2)}
                            </span>
                            {metricIcon(proj.idpStatus)}
                          </div>
                          <span className="text-[9px] text-muted-foreground/50 mt-0.5 block">
                            {proj.idpStatus === 'adiantado' ? 'Adiantado' : proj.idpStatus === 'no_prazo' ? 'No prazo' : 'Atrasado'}
                          </span>
                        </div>
                        <div className={`rounded-md px-3 py-2.5 ${metricBg(proj.idc)}`}>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55 block">IDC</span>
                          <div className="flex items-end gap-1 mt-0.5">
                            <span className={`text-[20px] font-bold font-mono-data leading-none tracking-tight ${metricColor(proj.idc)}`}>
                              {proj.idc.toFixed(2)}
                            </span>
                            {metricIcon(proj.idcStatus)}
                          </div>
                          <span className="text-[9px] text-muted-foreground/50 mt-0.5 block">
                            {proj.idcStatus === 'eficiente' ? 'Eficiente' : proj.idcStatus === 'no_limite' ? 'No limite' : 'Ineficiente'}
                          </span>
                        </div>
                      </div>

                      {/* Comparative bars */}
                      <div className="pl-2 space-y-2">
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Activity className="h-3 w-3" /> Físico
                            </span>
                            <span className="text-[10px] font-mono-data font-semibold text-foreground">{proj.progressoFisico}</span>
                          </div>
                          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-500"
                              style={{ width: `${progFisico}%` }}
                            />
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <DollarSign className="h-3 w-3" /> Orçamento
                            </span>
                            <span className="text-[10px] font-mono-data font-semibold text-foreground">{proj.orcamentoConsumido}</span>
                          </div>
                          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${progOrc}%`,
                                background: progOrc > progFisico + 10
                                  ? 'hsl(var(--destructive))'
                                  : 'hsl(var(--status-warning))',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Analysis */}
                      <p className="text-[11px] text-muted-foreground leading-relaxed border-t border-border pt-3 pl-2">
                        {proj.analise}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* ── ALERTAS CRÍTICOS (timeline style) ── */}
            {diagnostico.alertasCriticos.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <div className="flex items-center gap-2 mb-3 px-1">
                  <ShieldAlert className="h-4 w-4 text-destructive/60" />
                  <h3 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">Alertas Críticos</h3>
                  <span className="text-[10px] font-mono-data font-semibold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded">
                    {diagnostico.alertasCriticos.length}
                  </span>
                </div>
                <div className="relative pl-4">
                  {/* Timeline connector */}
                  <div className="absolute left-[7px] top-2 bottom-2 w-px border-l border-dashed border-destructive/30" />

                  <div className="space-y-3">
                    {diagnostico.alertasCriticos.map((alerta, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.05 }}
                        className="relative"
                      >
                        {/* Dot on timeline */}
                        <div className="absolute -left-4 top-4 h-3 w-3 rounded-full bg-destructive ring-[3px] ring-card z-base" />

 <div className="panel p-4 ml-2 hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-[12px] font-semibold text-foreground">{alerta.titulo}</span>
                                <span className="text-[10px] font-medium text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">{alerta.projeto}</span>
                              </div>
                              <p className="text-[11px] text-muted-foreground leading-relaxed">{alerta.descricao}</p>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── RECOMENDAÇÕES (premium grid) ── */}
            {diagnostico.recomendacoes.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
              >
                <div className="flex items-center gap-2.5 mb-4 px-1">
                  <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md bg-[hsl(var(--status-warning))]/10 flex items-center justify-center">
                    <Lightbulb className="h-4 w-4 text-[hsl(var(--status-warning))]" />
                  </div>
                  <div>
                    <h3 className="text-[12px] font-semibold text-foreground uppercase tracking-wider">Recomendações Prioritárias</h3>
                    <p className="text-[10px] text-muted-foreground/50">{diagnostico.recomendacoes.length} ações identificadas pela IA</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {diagnostico.recomendacoes.map((rec, i) => {
                    const prio = prioConfig[rec.prioridade];
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + i * 0.06 }}
 className={`group relative rounded-xl border border-border bg-card overflow-hidden hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out`}
                      >
                        {/* Top accent gradient bar */}
                        <div className={`h-[3px] w-full ${
                          rec.prioridade === 'alta' ? 'bg-gradient-to-r from-destructive via-destructive/70 to-destructive/30' :
                          rec.prioridade === 'media' ? 'bg-gradient-to-r from-[hsl(var(--status-warning))] via-[hsl(var(--status-warning))]/70 to-[hsl(var(--status-warning))]/30' :
                          'bg-gradient-to-r from-[hsl(var(--status-success))] via-[hsl(var(--status-success))]/70 to-[hsl(var(--status-success))]/30'
                        }`} />

                        <div className="p-5">
                          <div className="flex items-start gap-4">
                            {/* Large faded number */}
                            <div className="relative shrink-0">
                              <span className="text-[36px] font-black font-mono-data leading-none text-muted-foreground/[0.06] select-none">
                                {String(i + 1).padStart(2, '0')}
                              </span>
                              <div className={`absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center ${prio.bg}`}>
                                <span className={`text-[10px] font-bold ${prio.color}`}>{i + 1}</span>
                              </div>
                            </div>

                            <div className="flex-1 min-w-0 pt-1">
                              <p className="text-[13px] font-medium text-foreground leading-[1.6] mb-3">{rec.acao}</p>
                              <div className="flex items-center gap-3">
                                <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md ${prio.bg} ${prio.color} ring-1 ${
                                  rec.prioridade === 'alta' ? 'ring-destructive/20' :
                                  rec.prioridade === 'media' ? 'ring-[hsl(var(--status-warning))]/20' :
                                  'ring-[hsl(var(--status-success))]/20'
                                }`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${
                                    rec.prioridade === 'alta' ? 'bg-destructive animate-pulse' :
                                    rec.prioridade === 'media' ? 'bg-[hsl(var(--status-warning))]' :
                                    'bg-[hsl(var(--status-success))]'
                                  }`} />
                                  {prio.label}
                                </span>
                                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground/60 font-medium">
                                  <Clock className="h-3.5 w-3.5" />
                                  {rec.prazo}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Subtle hover glow */}
                        <div className={`absolute inset-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${
                          rec.prioridade === 'alta' ? 'bg-gradient-to-br from-destructive/[0.02] to-transparent' :
                          rec.prioridade === 'media' ? 'bg-gradient-to-br from-[hsl(var(--status-warning))]/[0.02] to-transparent' :
                          'bg-gradient-to-br from-[hsl(var(--status-success))]/[0.02] to-transparent'
                        }`} />
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* ── TENDÊNCIAS (premium panel) ── */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="rounded-xl border border-border bg-card overflow-hidden relative"
            >
              {/* Top gradient accent */}
              <div className="h-[2px] w-full bg-gradient-to-r from-primary via-primary/50 to-primary/10" />

              <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center ring-1 ring-primary/10">
                    <TrendingUp className="h-4.5 w-4.5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-semibold text-foreground tracking-tight">Tendências do Portfólio</h3>
                    <p className="text-[10px] text-muted-foreground/50">Análise preditiva baseada nos dados atuais</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {diagnostico.tendencias.split(/\.\s+/).filter(Boolean).map((sentence, i) => {
                    const text = sentence.endsWith('.') ? sentence : sentence + '.';
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + i * 0.05 }}
                        className="flex items-start gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors duration-200"
                      >
                        <div className="mt-0.5 shrink-0 h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center">
                          <CheckCircle2 className="h-3 w-3 text-primary" />
                        </div>
                        <p className="text-[12px] text-muted-foreground leading-[1.7] font-medium">{text}</p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* ── FOOTER METADATA ── */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
              className="flex items-center justify-between px-1 pt-1"
            >
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground/50">
                {generatedAt && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Gerado em {format(generatedAt, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </span>
                )}
                {elapsedMs > 0 && (
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {(elapsedMs / 1000).toFixed(1)}s
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => diagnostico && exportAIDiagnosticPDF(diagnostico, generatedAt)}
                  className="text-[10px] h-10 sm:h-7 text-muted-foreground/60 hover:text-foreground gap-1.5"
                >
                  <FileDown className="h-3 w-3" />
                  Exportar PDF
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={generate}
                  disabled={loading}
                  className="text-[10px] h-10 sm:h-7 text-muted-foreground/60 hover:text-foreground gap-1.5"
                >
                  <RefreshCw className="h-3 w-3" />
                  Regenerar
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
