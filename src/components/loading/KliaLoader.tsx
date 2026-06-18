import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';
import { cn } from '@/lib/utils';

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
  text = 'Preparando ambiente...',
  className,
}: KliaLoaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center z-[100]',
        fullScreen ? 'fixed inset-0' : 'w-full h-full min-h-[300px]',
        overlay 
          ? 'bg-background/80 backdrop-blur-xl' 
          : (fullScreen ? 'bg-background' : 'bg-transparent'),
        className
      )}
    >
      <motion.div
        animate={{ 
          scale: [0.97, 1.03, 0.97],
          opacity: [0.6, 1, 0.6]
        }}
        transition={{ 
          duration: 2.5, 
          repeat: Infinity, 
          ease: "easeInOut" 
        }}
        className="flex flex-col items-center"
      >
        {/* Usamos a logo dinâmica que já suporta Dark/Light Mode */}
        <BrandLogo className="h-8 md:h-10 w-auto mb-6" alt="KLIA HUB" />
      </motion.div>

      {text && (
        <motion.p
          initial={{ opacity: 0, filter: 'blur(4px)', y: 5 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}
          className="text-[13px] font-medium text-muted-foreground/80 tracking-wide"
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}
