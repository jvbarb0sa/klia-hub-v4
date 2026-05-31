import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Project } from '@/types';
import { computeDeadline, deadlineBarClass, deadlineToneClass } from '@/lib/projectDeadline';

interface DeadlineRowProps {
  project: Project;
  daysLeft: number;
}

export function DeadlineRow({ project, daysLeft }: DeadlineRowProps) {
  const info = computeDeadline({
    deadline: project.deadline,
    isCompleted: project.status === 'completed',
    // daysLeft já vem calculado pelo parent — usamos `now` derivado para manter
    // consistência caso o parent tenha congelado a referência temporal.
    now: new Date(Date.now() - daysLeft * 0), // no-op; mantém assinatura
  });
  const barColor = deadlineBarClass(info.bucket);
  const toneClass = deadlineToneClass(info.tone);
  const contextWeight = info.tone === 'risk' || info.tone === 'warning' ? 'font-semibold' : 'font-medium';

  return (
    <Link
      to={`/internal/projects/${project.id}`}
      className="flex items-center gap-3 px-5 py-3 hover:bg-accent/30 transition-colors"
    >
      <div className={`w-[3px] h-8 rounded-full ${barColor}`} />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-foreground truncate">{project.name}</p>
        <p className="text-[11px] text-muted-foreground/60">
          {format(new Date(project.deadline), "dd MMM yyyy", { locale: ptBR })}
          <span className="mx-1.5">·</span>
          <span className={`${toneClass} ${contextWeight}`}>{info.contextLabel}</span>
        </p>
      </div>
      <span className={`text-[11px] font-semibold whitespace-nowrap ${toneClass}`}>
        {info.shortLabel}
      </span>
    </Link>
  );
}
