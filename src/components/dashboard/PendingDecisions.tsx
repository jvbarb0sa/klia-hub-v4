import { memo } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, ChevronRight, ClipboardCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/EmptyState';

interface DecisionItem {
  type: 'approval';
  label: string;
  context: string;
  href: string;
}

const typeConfig = {
  approval: {
    icon: FileCheck,
    badge: 'bg-primary/10 text-primary border-primary/20',
    dot: 'bg-primary',
    tag: 'Aprovação',
  },
};

function PendingDecisionsImpl({ items }: { items: DecisionItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Nenhuma decisão pendente"
        description="Todos os fluxos estão em andamento."
      />
    );
  }

  return (
    <div>
      {items.map((item, i) => {
        const config = typeConfig[item.type];
        const Icon = config.icon;
        return (
          <Link
            key={i}
            to={item.href}
            className={cn(
              'group flex items-center gap-3 px-1 py-2.5 hover:bg-accent/40 transition-all rounded-md',
              i < items.length - 1 && 'border-b border-border/30',
            )}
          >
            <div className={cn('h-10 w-10 sm:h-7 sm:w-7 rounded-md flex items-center justify-center shrink-0', config.badge)}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-foreground truncate">{item.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{item.context}</p>
            </div>
            <Badge className={cn('text-[9px] font-bold px-1.5 py-0 shrink-0', config.badge)}>
              {config.tag}
            </Badge>
            <ChevronRight className="h-3 w-3 text-muted-foreground/30 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        );
      })}
    </div>
  );
}

export const PendingDecisions = memo(PendingDecisionsImpl);

export type { DecisionItem };
