import { useMemo } from 'react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { getProjectProgressWithChecklist } from '@/stores/checklistStore';
import type { Project, Cost } from '@/types';
import { Activity } from 'lucide-react';

interface SCurveDiagnosticProps {
  project: Project;
  costs: Cost[];
}

export function SCurveDiagnostic({ project, costs }: SCurveDiagnosticProps) {
  const diagnosis = useMemo(() => {
    const now = new Date();
    const start = parseISO(project.startDate);
    const end = parseISO(project.deadline);
    const totalDays = differenceInCalendarDays(end, start);
    const elapsedDays = differenceInCalendarDays(now, start);

    if (totalDays <= 0) return null;

    const temporalProgress = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
    const physicalProgress = getProjectProgressWithChecklist(project.id);
    const totalSpent = costs.reduce((s, c) => s + c.amount, 0);
    const budgetUsed = project.budget > 0 ? Math.round((totalSpent / project.budget) * 100) : 0;

    // IDP = Physical Progress / Temporal Progress
    const idp = temporalProgress > 0 ? physicalProgress / temporalProgress : 1;
    // IDC = Physical Progress / Budget Used  (normalized)
    const idc = budgetUsed > 0 ? physicalProgress / budgetUsed : 1;

    // Generate contextual message
    let message = '';
    let tone: 'positive' | 'warning' | 'critical' = 'positive';

    if (idp >= 1 && idc >= 1) {
      message = `Projeto no prazo e dentro do orçamento. Avanço físico ${physicalProgress}% com ${budgetUsed}% do orçamento consumido.`;
      tone = 'positive';
    } else if (idp < 0.85) {
      message = `Projeto atrasado: ${physicalProgress}% de avanço físico quando deveria estar em ~${temporalProgress}%. Risco de descumprimento de prazo.`;
      tone = 'critical';
    } else if (idc < 0.85) {
      message = `Custo acima do planejado: ${budgetUsed}% do orçamento consumido para apenas ${physicalProgress}% de avanço físico. Risco de estouro orçamentário.`;
      tone = 'critical';
    } else if (idp < 1) {
      message = `Leve atraso no cronograma: ${physicalProgress}% concluído vs ${temporalProgress}% do tempo decorrido. Monitorar velocidade de execução.`;
      tone = 'warning';
    } else if (idc < 1) {
      message = `Custo ligeiramente acima da referência: ${budgetUsed}% gasto para ${physicalProgress}% de progresso. Atenção aos próximos desembolsos.`;
      tone = 'warning';
    }

    return { idp, idc, temporalProgress, physicalProgress, budgetUsed, message, tone };
  }, [project, costs]);

  if (!diagnosis) return null;

  const toneStyles = {
    positive: 'border-l-[hsl(var(--status-success))] bg-[hsl(var(--status-success))]/5',
    warning: 'border-l-[hsl(var(--status-warning))] bg-[hsl(var(--status-warning))]/5',
    critical: 'border-l-[hsl(var(--status-error))] bg-[hsl(var(--status-error))]/5',
  };

  return (
    <div className={`panel border-l-[3px] ${toneStyles[diagnosis.tone]} px-5 py-4`}>
      <div className="flex items-center gap-2 mb-3">
        <Activity className="h-3.5 w-3.5 text-foreground/50" />
        <h3 className="text-[12px] font-semibold text-foreground uppercase tracking-wider">Diagnóstico de Performance</h3>
      </div>

      <div className="flex gap-6 mb-3">
        <div>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">IDP (Prazo)</p>
          <p className={`text-[20px] font-semibold tabular-nums leading-tight ${
            diagnosis.idp >= 1 ? 'text-[hsl(var(--status-success))]' :
            diagnosis.idp >= 0.85 ? 'text-[hsl(var(--status-warning))]' :
            'text-destructive'
          }`}>
            {diagnosis.idp.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">IDC (Custo)</p>
          <p className={`text-[20px] font-semibold tabular-nums leading-tight ${
            diagnosis.idc >= 1 ? 'text-[hsl(var(--status-success))]' :
            diagnosis.idc >= 0.85 ? 'text-[hsl(var(--status-warning))]' :
            'text-destructive'
          }`}>
            {diagnosis.idc.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Tempo Decorrido</p>
          <p className="text-[20px] font-semibold tabular-nums leading-tight text-foreground">{diagnosis.temporalProgress}%</p>
        </div>
      </div>

      <p className="text-[12px] text-muted-foreground leading-relaxed">{diagnosis.message}</p>
    </div>
  );
}
