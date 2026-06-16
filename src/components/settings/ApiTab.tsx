import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

export default function ApiTab() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 h-full flex flex-col items-center justify-center min-h-[60vh]"
    >
      <div className="bg-card border border-border rounded-[12px] p-10 shadow-sm max-w-md w-full text-center flex flex-col items-center">
        <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-6">
          <Lock className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground" />
        </div>
        
        <h3 className="text-xl font-bold text-foreground mb-2">
          Acesso Restrito
        </h3>
        
        <p className="text-sm text-muted-foreground leading-relaxed">
          A página de desenvolvedores (APIs e Webhooks) ainda está em desenvolvimento interno e não está disponível para uso público no momento.
        </p>
        
        <div className="mt-8 pt-6 border-t border-border w-full">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
            Em Breve
          </span>
        </div>
      </div>
    </motion.div>
  );
}
