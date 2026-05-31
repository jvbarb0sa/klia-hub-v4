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
    <motion.div className="px-5 pt-6 pb-2 space-y-7 md:p-8 md:space-y-4" initial="initial" animate="animate" variants={stagger}>
      <motion.div variants={fadeUp} className="flex items-end justify-between border-b border-border pb-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Atualizações</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">Histórico de eventos das suas obras</p>
        </div>
        <div className="text-[12px] text-muted-foreground">
          <span className="tabular-nums text-foreground">{clientProjects.length}</span> obras
        </div>
      </motion.div>
      <motion.div variants={fadeUp}>
        <GanttChart
          projects={clientProjects}
          basePath="/client/projects"
          title="Cronograma"
          subtitle="Timeline de execução das suas obras"
          hideHeader
        />
      </motion.div>
    </motion.div>
  );
};

export default ClientTimeline;
