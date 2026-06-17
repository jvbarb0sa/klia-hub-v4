import React, { useEffect, useRef, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Loader2 } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}

const PULL_THRESHOLD = 80;
const MAX_PULL = 120;

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullProgress, setPullProgress] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const currentY = useRef(0);
  const controls = useAnimation();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      // Only start pull if we are at the very top of the scroll container
      if (el.scrollTop <= 0 && !isRefreshing) {
        startY.current = e.touches[0].clientY;
        setIsPulling(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling || isRefreshing) return;
      
      currentY.current = e.touches[0].clientY;
      const pullDistance = currentY.current - startY.current;

      // Only pull down
      if (pullDistance > 0) {
        // Prevent default scrolling when pulling down at the top
        if (e.cancelable) {
          e.preventDefault();
        }
        
        // Add resistance
        const distance = Math.min(pullDistance * 0.4, MAX_PULL);
        setPullProgress(distance);
        controls.set({ y: distance });
      }
    };

    const handleTouchEnd = async () => {
      if (!isPulling) return;
      setIsPulling(false);

      if (pullProgress >= PULL_THRESHOLD) {
        setIsRefreshing(true);
        controls.start({ y: 50, transition: { type: 'spring', bounce: 0.2 } });
        
        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
          setPullProgress(0);
          controls.start({ y: 0, transition: { type: 'spring', bounce: 0.1 } });
        }
      } else {
        setPullProgress(0);
        controls.start({ y: 0, transition: { type: 'spring', bounce: 0.1 } });
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPulling, isRefreshing, pullProgress, controls, onRefresh]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Refresh Indicator */}
      <div className="absolute left-0 right-0 top-0 flex justify-center z-50 pointer-events-none">
        <motion.div 
          className="flex h-10 w-10 items-center justify-center rounded-full bg-background shadow-lg border border-border"
          initial={{ y: -60, scale: 0.8, opacity: 0 }}
          animate={{
            y: isRefreshing ? 20 : pullProgress > 0 ? Math.min(pullProgress - 40, 20) : -60,
            scale: isRefreshing ? 1 : pullProgress > 0 ? Math.min(pullProgress / PULL_THRESHOLD, 1) : 0.8,
            opacity: pullProgress > 0 || isRefreshing ? 1 : 0
          }}
          transition={isRefreshing ? { duration: 0.2 } : { duration: 0 }}
        >
          <Loader2 
            className={`h-5 w-5 text-primary ${isRefreshing ? 'animate-spin' : ''}`} 
            style={{ 
              transform: isRefreshing ? 'none' : `rotate(${pullProgress * 2}deg)` 
            }}
          />
        </motion.div>
      </div>

      {/* Content Container */}
      <motion.div 
        ref={containerRef}
        animate={controls}
        className="h-full w-full overflow-auto touch-pan-y"
      >
        {children}
      </motion.div>
    </div>
  );
}
