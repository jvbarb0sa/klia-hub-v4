import { motion } from 'framer-motion';
import { SignalsCenter } from '@/components/dashboard/SignalsCenter';

const InternalSignals = () => {
  return (
    <motion.div
      className="p-5 md:p-7 space-y-5"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <header className="flex items-end justify-between border-b border-border pb-3">
        <div>
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">
            Central de Sinais
          </h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">
            Todos os sinais operacionais acionáveis em um só lugar.
          </p>
        </div>
      </header>
      <SignalsCenter full />
    </motion.div>
  );
};

export default InternalSignals;