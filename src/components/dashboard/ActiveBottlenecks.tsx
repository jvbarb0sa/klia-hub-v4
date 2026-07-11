import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { AlertTriangle } from 'lucide-react';

export interface Bottleneck {
  id: string;
  name: string;
  priority: string;
  blockedStage?: string;
}

export function ActiveBottlenecks({ bottlenecks }: { bottlenecks: Bottleneck[] }) {
  if (bottlenecks.length === 0) {
    return (
      <section className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Gargalos Ativos</h3>
        <div className="panel p-4">
          <EmptyState
            icon={AlertTriangle}
            title="Nenhum gargalo ativo"
            description="Nenhuma obra com etapa bloqueada ou risco crítico."
          />
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Gargalos Ativos</h3>
      <div className="panel overflow-hidden">
        <table className="w-full text-[11px]">
          <thead className="bg-muted/30 border-b border-border">
            <tr>
              <th className="px-4 py-2 text-left font-semibold text-muted-foreground">Projeto</th>
              <th className="px-4 py-2 text-left font-semibold text-muted-foreground">Risco</th>
              <th className="px-4 py-2 text-left font-semibold text-muted-foreground">Bloqueio</th>
              <th className="px-4 py-2 text-left font-semibold text-muted-foreground">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bottlenecks.map((p) => (
              <tr key={p.id} className="hover:bg-muted/20">
                <td className="px-4 py-2.5 font-medium text-foreground">{p.name}</td>
                <td className="px-4 py-2.5 capitalize">{p.priority}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{p.blockedStage || '-'}</td>
                <td className="px-4 py-2.5">
                  <Link to={`/internal/projects/${p.id}`} className="text-primary font-medium hover:underline">
                    Resolver
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
