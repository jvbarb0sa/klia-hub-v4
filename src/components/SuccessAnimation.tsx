import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';

interface SuccessAnimationProps {
  show: boolean;
  message?: string;
  onComplete?: () => void;
}

/**
 * Overlay micro-animation for successful form submissions.
 * Shows a bouncing check icon with a radial pulse, then fades out.
 */
export function SuccessAnimation({ show, message = 'Salvo!', onComplete }: SuccessAnimationProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-tour flex items-center justify-center pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onAnimationComplete={(def) => {
            if (def === 'exit' && onComplete) onComplete();
          }}
        >
          <motion.div
            className="flex flex-col items-center gap-3"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            {/* Pulse ring */}
            <motion.div
              className="absolute rounded-full bg-primary/10"
              initial={{ width: 0, height: 0, opacity: 0.8 }}
              animate={{ width: 120, height: 120, opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
            {/* Check circle */}
            <motion.div
              className="h-14 w-14 rounded-full bg-primary flex items-center justify-center shadow-lg"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.15, 1] }}
              transition={{ duration: 0.4, times: [0, 0.7, 1], ease: 'easeOut' }}
              style={{ boxShadow: '0 8px 24px hsl(var(--primary) / 0.3)' }}
            >
              <motion.div
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.3 }}
              >
                <Check className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-primary-foreground" strokeWidth={3} />
              </motion.div>
            </motion.div>
            {/* Text */}
            <motion.p
              className="text-sm font-semibold text-foreground bg-card/90 backdrop-blur-sm px-4 py-1.5 rounded-[6px] shadow-sm border border-border/50"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              {message}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
