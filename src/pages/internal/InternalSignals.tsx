import { SignalsCenter } from '@/components/dashboard/SignalsCenter';
import { InternalPageHeader } from '@/components/InternalPageHeader';
import { motion } from 'framer-motion';

const InternalSignals = () => {
  return (
    <motion.div
      className="p-5 md:p-7 space-y-5"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <InternalPageHeader
        title="Central de Sinais"
        subtitle="Todos os sinais operacionais acionáveis em um só lugar."
      />
      <SignalsCenter full />
    </motion.div>
  );
};

export default InternalSignals;