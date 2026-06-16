import { useMemo } from 'react';
import { differenceInCalendarDays, parseISO, addDays } from 'date-fns';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import { getProjectStages, getProjectCosts } from '@/stores/projectStore';
import { formatCurrency } from '@/lib/utils';
import type { Project, Cost } from '@/types';
import { motion } from 'framer-motion';
import {
  Activity, Gauge, Calendar, TrendingUp, TrendingDown,
  AlertTriangle, CheckCircle2, Clock, Zap,
} from 'lucide-react';

interface Props {
  projects: Project[];
  costs: Cost[];
  selectedProjectId: string;
}

interface ProjectDiagnosis {
  id: string;
  name: string;
  idp: number;
  idc: number;
  physicalProgress: number;
  temporalProgress: number;
  budgetUsed: number;
  daysRemaining: number;
  projectedCompletion: Date | null;
  velocityPerWeek: number;
  riskLevel: 'low' | 'medium' | 'high';
}

function computeDiagnosis(p: Project, costs: Cost[]): ProjectDiagnosis {
  const now = new Date();
  const start = parseISO(p.startDate);
  const end = parseISO(p.deadline);
  const totalDays = Math.max(1, differenceInCalendarDays(end, start));
  const elapsedDays = Math.max(0, differenceInCalendarDays(now, start));
  const daysRemaining = Math.max(0, differenceInCalendarDays(end, now));

  const temporalProgress = Math.min(100, Math.round((elapsedDays / totalDays) * 100));
  const physicalProgress = getProjectProgressWithChecklist(p.id);
  const totalSpent = costs.filter(c => c.projectId === p.id).reduce((s, c) => s + c.amount, 0);
  const budgetUsed = p.budget > 0 ? Math.round((totalSpent / p.budget) * 100) : 0;

  const idp = temporalProgress > 0 ? physicalProgress / temporalProgress : 1;
  const idc = budgetUsed > 0 ? physicalProgress / budgetUsed : 1;

  // Velocity: progress per week
  const weeksElapsed = Math.max(1, elapsedDays / 7);
  const velocityPerWeek = physicalProgress / weeksElapsed;

  // Projected completion
  let projectedCompletion: Date | null = null;
  if (velocityPerWeek > 0 && physicalProgress < 100) {
    const remainingProgress = 100 - physicalProgress;
    const weeksNeeded = remainingProgress / velocityPerWeek;
    projectedCompletion = addDays(now, Math.round(weeksNeeded * 7));
  }

  // Risk level
  let riskLevel: 'low' | 'medium' | 'high' = 'low';
  if (idp < 0.85 || idc < 0.85) riskLevel = 'high';
  else if (idp < 1 || idc < 1) riskLevel = 'medium';

  return {
    id: p.id, name: p.name, idp, idc, physicalProgress, temporalProgress,
    budgetUsed, daysRemaining, projectedCompletion, velocityPerWeek, riskLevel,
  };
}

export function AnalyticsInsightsPanel({ projects, costs, selectedProjectId }: Props) {
  const diagnoses = useMemo(() => {
    const list = selectedProjectId === 'all' ? projects : projects.filter(p => p.id === selectedProjectId);
    return list.map(p => computeDiagnosis(p, costs));
  }, [projects, costs, selectedProjectId]);

  const avgIdp = diagnoses.length > 0 ? diagnoses.reduce((s, d) => s + d.idp, 0) / diagnoses.length : 1;
  const avgIdc = diagnoses.length > 0 ? diagnoses.reduce((s, d) => s + d.idc, 0) / diagnoses.length : 1;
  const avgVelocity = diagnoses.length > 0 ? diagnoses.reduce((s, d) => s + d.velocityPerWeek, 0) / diagnoses.length : 0;
  const highRisk = diagnoses.filter(d => d.riskLevel === 'high').length;
  const mediumRisk = diagnoses.filter(d => d.riskLevel === 'medium').length;

  // Efficiency: ratio of active stages with progress > 0 vs total stages
  const efficiency = useMemo(() => {
    const activeProjects = selectedProjectId === 'all' ? projects : projects.filter(p => p.id === selectedProjectId);
    let totalStages = 0;
    let activeStages = 0;
    for (const p of activeProjects) {
      const st = getProjectStages(p.id);
      totalStages += st.length;
      activeStages += st.filter(s => s.status === 'in_progress' || s.status === 'completed').length;
    }
    return totalStages > 0 ? Math.round((activeStages / totalStages) * 100) : 0;
  }, [projects, selectedProjectId]);

  // Global risk score (0-100)
  const riskScore = useMemo(() => {
    if (diagnoses.length === 0) return 0;
    let score = 0;
    for (const d of diagnoses) {
      if (d.idp < 0.85) score += 30;
      else if (d.idp < 1) score += 10;
      if (d.idc < 0.85) score += 30;
      else if (d.idc < 1) score += 10;
      if (d.budgetUsed > 90) score += 15;
      if (d.daysRemaining < 14) score += 15;
    }
    return Math.min(100, Math.round(score / diagnoses.length));
  }, [diagnoses]);

  const riskColor = riskScore <= 30 ? 'text-[hsl(var(--status-success))]' : riskScore <= 60 ? 'text-[hsl(var(--status-warning))]' : 'text-destructive';
  const riskBg = riskScore <= 30 ? 'bg-[hsl(var(--status-success))]/10' : riskScore <= 60 ? 'bg-[hsl(var(--status-warning))]/10' : 'bg-destructive/10';
  const riskLabel = riskScore <= 30 ? 'Baixo' : riskScore <= 60 ? 'Médio' : 'Alto';

  const metrics = [
    {
      icon: <Gauge className="h-4 w-4" />,
      label: 'IDP Médio',
      sublabel: 'Índice de Desempenho de Prazo',
      value: avgIdp.toFixed(2),
      color: avgIdp >= 1 ? 'text-[hsl(var(--status-success))]' : avgIdp >= 0.85 ? 'text-[hsl(var(--status-warning))]' : 'text-destructive',
      trend: avgIdp >= 1 ? 'up' as const : 'down' as const,
    },
    {
      icon: <Activity className="h-4 w-4" />,
      label: 'IDC Médio',
      sublabel: 'Índice de Desempenho de Custo',
      value: avgIdc.toFixed(2),
      color: avgIdc >= 1 ? 'text-[hsl(var(--status-success))]' : avgIdc >= 0.85 ? 'text-[hsl(var(--status-warning))]' : 'text-destructive',
      trend: avgIdc >= 1 ? 'up' as const : 'down' as const,
    },
    {
      icon: <Zap className="h-4 w-4" />,
      label: 'Velocidade',
      sublabel: 'Progresso por semana',
      value: `${avgVelocity.toFixed(1)}%`,
      color: avgVelocity >= 3 ? 'text-[hsl(var(--status-success))]' : 'text-foreground',
      trend: avgVelocity >= 3 ? 'up' as const : 'down' as const,
    },
    {
      icon: <CheckCircle2 className="h-4 w-4" />,
      label: 'Eficiência',
      sublabel: 'Etapas ativas ou concluídas',
      value: `${efficiency}%`,
      color: efficiency >= 60 ? 'text-[hsl(var(--status-success))]' : 'text-foreground',
      trend: efficiency >= 60 ? 'up' as const : 'down' as const,
    },
  ];

  // Insights
  const insights = useMemo(() => {
    const items: { type: 'warning' | 'success' | 'info'; text: string }[] = [];

    if (highRisk > 0) {
      items.push({ type: 'warning', text: `${highRisk} projeto${highRisk > 1 ? 's' : ''} com risco alto de atraso ou estouro.` });
    }
    if (avgIdp >= 1.1) {
      items.push({ type: 'success', text: `Portfólio adiantado: IDP médio de ${avgIdp.toFixed(2)} indica execução acima do planejado.` });
    }
    if (avgIdc < 0.9) {
      items.push({ type: 'warning', text: `Custo acima da produtividade: IDC de ${avgIdc.toFixed(2)} sugere revisão de contratos.` });
    }
    if (avgVelocity < 1.5 && diagnoses.some(d => d.physicalProgress < 50)) {
      items.push({ type: 'info', text: `Velocidade baixa: ${avgVelocity.toFixed(1)}%/semana. Considere realocar equipe.` });
    }

    const lateProjects = diagnoses.filter(d => d.projectedCompletion && d.projectedCompletion > parseISO(projects.find(p => p.id === d.id)!.deadline));
    if (lateProjects.length > 0) {
      items.push({ type: 'warning', text: `${lateProjects.length} projeto${lateProjects.length > 1 ? 's' : ''} com projeção de conclusão além do prazo.` });
    }

    if (items.length === 0) {
      items.push({ type: 'success', text: 'Portfólio saudável. Todos os indicadores dentro dos parâmetros.' });
    }
    return items;
  }, [diagnoses, avgIdp, avgIdc, avgVelocity, highRisk, projects]);

  return (
    <div className="space-y-4">
      {/* Performance metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.25, ease: 'easeOut' }}
 className="panel px-4 py-3.5 group/metric hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55">{m.label}</span>
              <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md bg-secondary flex items-center justify-center text-muted-foreground/40">
                {m.icon}
              </div>
            </div>
            <div className="flex items-end gap-2">
              <span className={`text-[22px] font-bold font-mono-data leading-none tracking-tight ${m.color}`}>
                {m.value}
              </span>
              {m.trend === 'up' ? (
                <TrendingUp className="h-3 w-3 text-[hsl(var(--status-success))] mb-0.5" />
              ) : (
                <TrendingDown className="h-3 w-3 text-destructive mb-0.5" />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground/50 mt-1.5">{m.sublabel}</p>
          </motion.div>
        ))}

        {/* Risk Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.25, ease: 'easeOut' }}
 className="panel px-4 py-3.5 relative overflow-hidden group/risk hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out"
        >
          <div className={`absolute top-0 left-0 right-0 h-[2px] ${riskScore <= 30 ? 'bg-[hsl(var(--status-success))]' : riskScore <= 60 ? 'bg-[hsl(var(--status-warning))]' : 'bg-destructive'}`} />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/55">Risco Global</span>
            <div className={`h-10 w-10 sm:h-7 sm:w-7 rounded-md ${riskBg} flex items-center justify-center`}>
              <AlertTriangle className={`h-3.5 w-3.5 ${riskColor}`} />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span className={`text-[22px] font-bold font-mono-data leading-none tracking-tight ${riskColor}`}>
              {riskScore}
            </span>
            <span className={`text-[11px] font-semibold mb-0.5 ${riskColor}`}>{riskLabel}</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                riskScore <= 30 ? 'bg-[hsl(var(--status-success))]' : riskScore <= 60 ? 'bg-[hsl(var(--status-warning))]' : 'bg-destructive'
              }`}
              style={{ width: `${riskScore}%` }}
            />
          </div>
          <p className="text-[10px] text-muted-foreground/50 mt-1.5">
            {highRisk} alto · {mediumRisk} médio
          </p>
        </motion.div>
      </div>

      {/* AI Insights */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.25 }}
        className="panel px-5 py-4"
      >
        <div className="flex items-center gap-2 mb-3">
          <div className="h-5 w-5 rounded bg-primary/10 flex items-center justify-center">
            <Zap className="h-3 w-3 text-primary" />
          </div>
          <h3 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">Insights Automáticos</h3>
        </div>
        <div className="space-y-2">
          {insights.map((insight, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <span className={`mt-0.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                insight.type === 'warning' ? 'bg-[hsl(var(--status-warning))]' :
                insight.type === 'success' ? 'bg-[hsl(var(--status-success))]' :
                'bg-[hsl(var(--status-info))]'
              }`} />
              <p className="text-[12px] text-muted-foreground leading-relaxed">{insight.text}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Project comparison table - only in "all" mode with 2+ projects */}
      {selectedProjectId === 'all' && diagnoses.length >= 2 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.25 }}
          className="panel overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-border flex items-center gap-2.5">
            <Calendar className="h-3.5 w-3.5 text-foreground/40" />
            <h3 className="text-[13px] font-semibold text-foreground">Comparativo de Performance</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  {['Projeto', 'IDP', 'IDC', 'Velocidade', 'Projeção', 'Risco'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {diagnoses.sort((a, b) => a.idp - b.idp).map((d, i) => (
                  <motion.tr
                    key={d.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 + i * 0.03 }}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-2.5 text-[12px] font-medium text-foreground">{d.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[13px] font-semibold font-mono-data ${
                        d.idp >= 1 ? 'text-[hsl(var(--status-success))]' :
                        d.idp >= 0.85 ? 'text-[hsl(var(--status-warning))]' :
                        'text-destructive'
                      }`}>
                        {d.idp.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[13px] font-semibold font-mono-data ${
                        d.idc >= 1 ? 'text-[hsl(var(--status-success))]' :
                        d.idc >= 0.85 ? 'text-[hsl(var(--status-warning))]' :
                        'text-destructive'
                      }`}>
                        {d.idc.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[12px] font-mono-data text-muted-foreground">
                      {d.velocityPerWeek.toFixed(1)}%/sem
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                      {d.projectedCompletion ? (
                        <span className={
                          d.projectedCompletion > parseISO(projects.find(p => p.id === d.id)!.deadline)
                            ? 'text-destructive font-semibold'
                            : 'text-[hsl(var(--status-success))]'
                        }>
                          {d.projectedCompletion.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        d.riskLevel === 'low' ? 'bg-[hsl(var(--status-success))]/10 text-[hsl(var(--status-success))]' :
                        d.riskLevel === 'medium' ? 'bg-[hsl(var(--status-warning))]/10 text-[hsl(var(--status-warning))]' :
                        'bg-destructive/10 text-destructive'
                      }`}>
                        {d.riskLevel === 'low' ? 'Baixo' : d.riskLevel === 'medium' ? 'Médio' : 'Alto'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
