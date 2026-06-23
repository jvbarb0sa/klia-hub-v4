import { Link } from 'react-router-dom';
import { relativeTime } from '@/lib/relativeTime';
import { CheckCircle2, Phone, Layers, Activity, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface ActivityItem {
  id: string;
  type: 'update' | 'stage' | 'call';
  title: string;
  subtitle: string;
  date: string;
  tone: 'neutral' | 'positive' | 'info';
}

interface DashboardActivityFeedProps {
  items: ActivityItem[];
}

const typeConfig: Record<string, {
  Icon: typeof Layers;
  iconClass: string;
  label: string;
}> = {
  update: { Icon: Layers, iconClass: 'text-muted-foreground', label: 'Atualização' },
  stage:  { Icon: CheckCircle2, iconClass: 'text-[hsl(var(--status-success))]', label: 'Etapa concluída' },
  call:   { Icon: Phone, iconClass: 'text-[hsl(var(--status-info))]', label: 'Chamada' },
};

const itemVariants = {
  hidden: { opacity: 0, x: -6 },
  visible: (i: number) => ({
    opacity: 1, x: 0,
    transition: { type: 'spring', stiffness: 300, damping: 28, delay: i * 0.02 },
  }),
};

export function DashboardActivityFeed({ items }: DashboardActivityFeedProps) {
  return (
    <section className="flex flex-col gap-2 min-h-0">
      <h2 className="text-[15px] font-semibold text-foreground pl-0.5">
        Atividade recente
      </h2>
      <div className="bg-card border border-border/60 overflow-hidden w-full rounded-[6px]">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <p className="text-[14px] font-semibold text-foreground md:text-[15px]">Feed</p>
          <Link
            to="/client/timeline"
            className="group flex items-center gap-1 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver tudo <ArrowUpRight className="h-3 w-3 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CheckCircle2 className="h-5 w-5 mx-auto text-muted-foreground/40 mb-2" />
            <p className="text-[13px] font-semibold text-foreground/80">Nenhuma novidade</p>
            <p className="text-[11px] text-muted-foreground/70 mt-1">Tudo conforme o planejado</p>
          </div>
        ) : (
          <ul className="flex flex-col relative p-2 md:p-3">
            <div className="absolute left-[31px] md:left-[35px] top-8 bottom-8 w-[1px] bg-border/40 hidden sm:block" />
            {items.map((item, i) => {
              const cfg = typeConfig[item.type] || { Icon: Activity, iconClass: 'text-muted-foreground', label: '' };
              return (
                <motion.li
                  key={item.id}
                  custom={i}
                  initial="hidden"
                  animate="visible"
                  variants={itemVariants}
                  className="group/item relative flex items-start gap-3.5 px-3 md:px-4 py-3 rounded-[6px] hover:bg-accent/40 transition-colors duration-200 cursor-pointer"
                >
                  <div className="relative z-10 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-background border border-border/80 shadow-sm transition-colors group-hover/item:border-border mt-0.5">
                    <cfg.Icon className={`h-3 w-3 ${cfg.iconClass}`} strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-mono-data uppercase tracking-[0.04em] text-muted-foreground">
                      {cfg.label}
                    </span>
                    <p className="truncate text-[13px] font-medium text-foreground mt-0.5">{item.title}</p>
                    <p className="text-[12px] text-muted-foreground mt-0.5">{item.subtitle}</p>
                  </div>
                  <span className="shrink-0 text-[10px] font-mono-data text-muted-foreground mt-1 whitespace-nowrap">
                    {relativeTime(item.date)}
                  </span>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
