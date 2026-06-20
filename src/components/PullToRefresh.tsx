import { ReactNode, useState, useEffect, useRef } from 'react';
import { RefreshCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useHaptics } from '@/hooks/useHaptics';

interface PullToRefreshProps {
  children: ReactNode;
  onRefresh?: () => Promise<void>;
}

export function PullToRefresh({ children, onRefresh }: PullToRefreshProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullProgress, setPullProgress] = useState(0);
  const startY = useRef(0);
  const currentY = useRef(0);
  const isPulling = useRef(false);
  const haptics = useHaptics();
  const triggeredHaptic = useRef(false);

  const threshold = 70;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // We only want to trigger pull-to-refresh if we are at the very top of the page.
    const onTouchStart = (e: TouchEvent) => {
      // Check if the scrollable area is at the top
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      if (scrollY > 0 || isRefreshing) return;
      
      startY.current = e.touches[0].clientY;
      isPulling.current = true;
      triggeredHaptic.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isPulling.current) return;
      
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      if (scrollY > 0) {
        // If they scrolled down and then back up, abort pull
        isPulling.current = false;
        setPullProgress(0);
        return;
      }

      currentY.current = e.touches[0].clientY;
      const pullDistance = Math.max(0, currentY.current - startY.current);
      
      // Dampen the pull
      const dampened = pullDistance * 0.4;
      
      if (dampened > 0) {
        setPullProgress(Math.min(dampened, threshold + 20));
        
        if (dampened > threshold && !triggeredHaptic.current) {
          haptics.trigger('medium');
          triggeredHaptic.current = true;
        }
      }
    };

    const onTouchEnd = async () => {
      if (!isPulling.current) return;
      isPulling.current = false;
      
      const pullDistance = Math.max(0, currentY.current - startY.current) * 0.4;
      
      if (pullDistance > threshold && onRefresh && !isRefreshing) {
        setIsRefreshing(true);
        haptics.trigger('success');
        setPullProgress(threshold);
        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
          setPullProgress(0);
        }
      } else {
        setPullProgress(0);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [isRefreshing, onRefresh, haptics]);

  return (
    <div ref={containerRef} className="relative w-full h-full flex flex-col flex-1">
      <motion.div 
        className="absolute top-0 left-0 right-0 flex justify-center overflow-hidden z-0"
        initial={{ height: 0 }}
        animate={{ height: isRefreshing ? 60 : pullProgress }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
      >
        <div className="flex items-center justify-center h-full pt-4">
          <motion.div
            animate={{ rotate: isRefreshing ? 360 : pullProgress * 2 }}
            transition={isRefreshing ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0 }}
            className="bg-white dark:bg-zinc-800 shadow-md rounded-full p-2 text-primary"
          >
            <RefreshCcw className="w-5 h-5" />
          </motion.div>
        </div>
      </motion.div>
      <motion.div
        animate={{ y: isRefreshing ? 60 : pullProgress }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className="relative z-10 bg-background h-full w-full flex flex-col flex-1"
      >
        {children}
      </motion.div>
    </div>
  );
}
