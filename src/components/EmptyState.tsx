import { Button } from '@/components/ui/button';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative flex flex-col items-center justify-center border border-border/40 bg-card/40 backdrop-blur-md rounded-[20px] py-20 px-6 text-center overflow-hidden shadow-[0_2px_20px_-8px_rgba(0,0,0,0.05)]"
    >
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div 
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="relative h-20 w-20 rounded-[20px] bg-gradient-to-b from-muted/80 to-muted/20 border border-border/50 flex items-center justify-center mb-6 shadow-sm"
      >
        <Icon className="h-9 w-9 text-foreground/70" strokeWidth={1.5} />
      </motion.div>
      
      <motion.h3 
        initial={{ y: 5, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="text-[17px] font-semibold tracking-tight text-foreground mb-2 relative"
      >
        {title}
      </motion.h3>
      
      <motion.p 
        initial={{ y: 5, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        className="text-[14px] text-muted-foreground/90 max-w-[340px] leading-relaxed mb-8 relative"
      >
        {description}
      </motion.p>
      
      {actionLabel && onAction && (
        <motion.div
          initial={{ y: 5, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="relative"
        >
          <Button onClick={onAction} className="h-10 px-6 rounded-[10px] shadow-sm font-semibold text-[13px] hover:-translate-y-0.5 active:scale-95 transition-all">
            {actionLabel}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
