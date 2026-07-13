import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { relativeTime } from '@/lib/relativeTime';
import type { Update, Project } from '@/types';
import { ArrowRight, CheckCircle2, Activity } from 'lucide-react';

interface InternalActivityFeedProps {
  updates: Update[];
  projects: Project[];
}

export function InternalActivityFeed({ updates, projects }: InternalActivityFeedProps) {
  const projectMap = new Map(projects.map(p => [p.id, p.name]));

  const recentUpdates = [...updates]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return (
    <div className="panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Activity className="h-3.5 w-3.5 text-foreground/40" />
          <h2 className="text-[14px] font-semibold text-foreground">Atividade Recente</h2>
        </div>
        <Link
          to="/internal/timeline"
          className="text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group"
        >
          Ver tudo
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {recentUpdates.length === 0 ? (
        <div className="flex items-center gap-2.5 px-5 py-5">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <p className="text-[12px] text-muted-foreground/50">Nenhuma atividade registrada ainda.</p>
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {recentUpdates.map((update) => (
            <div key={update.id} className="flex items-start gap-3.5 px-5 py-3">
              <div className="flex flex-col items-center pt-1">
                <div className="h-2 w-2 rounded-full shrink-0 bg-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-foreground truncate">{update.title}</p>
                <p className="text-[11px] text-muted-foreground/40 mt-0.5 truncate">
                  {projectMap.get(update.projectId) || 'Projeto'}
                </p>
              </div>
              <span className="text-[10px] text-muted-foreground/30 font-mono-data tabular-nums shrink-0 pt-0.5">
                {relativeTime(update.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
