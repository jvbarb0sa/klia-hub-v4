import { useState, useEffect } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { GanttChart } from '@/components/GanttChart';
import { MobileTimelineFeed } from '@/components/MobileTimelineFeed';
import { LoadingState } from '@/components/loading/LoadingState';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.02 } },
};

const ClientTimeline = () => {
  const { projects } = useProjectStore();
  const clientProjects = projects;
  const isMobile = useIsMobile();

  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  if (!ready) {
    return <LoadingState variant="timeline" audience="client" />;
  }

  if (isMobile) {
    return (
      <MobileTimelineFeed
        projects={clientProjects}
        basePath="/client/projects"
        title="Atualizações"
        subtitle="Histórico de eventos das suas obras"
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.div variants={fadeUp} className="flex items-end justify-between">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Atualizações</h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">Histórico de eventos das suas obras</p>
          </div>
          <div className="text-[12px] text-muted-foreground">
            <span className="tabular-nums text-foreground">{clientProjects.length}</span> obras
          </div>
        </motion.div>
      </div>
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-6 pb-24 md:pb-8">
        <motion.div variants={fadeUp}>
          <GanttChart
            projects={clientProjects}
            basePath="/client/projects"
            title="Cronograma"
            subtitle="Timeline de execução das suas obras"
            hideHeader
          />
        </motion.div>
      </div>
    </div>
  );
};

export default ClientTimeline;
