import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface KliaLoaderProps {
  /** If true, the loader takes the full screen with fixed positioning. Useful for route transitions or global app loading. */
  fullScreen?: boolean;
  /** If true, adds a glassmorphism backdrop. Great for overlays on top of existing content. */
  overlay?: boolean;
  /** The descriptive text to show below the logo. Pass null to hide it. */
  text?: string | null;
  className?: string;
}

export function KliaLoader({
  fullScreen = true,
  overlay = false,
  text = 'Carregando...',
  className,
}: KliaLoaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
      className={cn(
        'flex flex-col items-center justify-center z-[9999]',
        fullScreen ? 'fixed inset-0 w-screen h-[100dvh]' : 'w-full h-full min-h-[250px]',
        overlay 
          ? 'bg-background/60 backdrop-blur-[20px] saturate-150' 
          : (fullScreen ? 'bg-background' : 'bg-transparent'),
        className
      )}
    >
      <div className="flex flex-col items-center justify-center pointer-events-none">
        <motion.div 
          className="flex flex-col items-center"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Logo Container com altura fixa para evitar layout shifts */}
          <div className="h-14 flex items-center justify-center mb-5">
            <BrandLogo className="h-6 md:h-7 w-auto object-contain opacity-90" alt="KLIA HUB" />
          </div>
          
          {/* Minimalist Apple-like Spinner */}
          <Loader2 className="h-[22px] w-[22px] animate-spin text-muted-foreground/40 mb-3" strokeWidth={2} />

          {text && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="text-[12px] font-medium text-muted-foreground/60 tracking-wider"
            >
              {text}
            </motion.p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
