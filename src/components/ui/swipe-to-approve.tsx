import React, { useState, useRef, useEffect } from 'react';
import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion';
import { ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useHaptics } from '@/hooks/useHaptics';

interface SwipeToApproveProps {
  onApprove: () => void;
  isLoading?: boolean;
  text?: string;
  className?: string;
}

export function SwipeToApprove({ 
  onApprove, 
  isLoading = false,
  text = 'Deslize para Aprovar',
  className 
}: SwipeToApproveProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isApproved, setIsApproved] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const x = useMotionValue(0);
  const controls = useAnimation();
  const haptics = useHaptics();

  const handleWidth = () => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
  };

  useEffect(() => {
    handleWidth();
    window.addEventListener('resize', handleWidth);
    return () => window.removeEventListener('resize', handleWidth);
  }, []);

  const buttonWidth = 52; // size of the swipe button
  const padding = 6; // padding inside container
  const dragConstraints = { left: 0, right: containerWidth > 0 ? containerWidth - buttonWidth - (padding * 2) : 0 };

  // Feedback colors based on swipe progress
  const opacityText = useTransform(x, [0, Math.max(100, dragConstraints.right * 0.8)], [1, 0]);
  
  // Create a dynamic background that "fills" as the user swipes
  const progressWidth = useTransform(x, (latest) => latest + buttonWidth + padding);

  const handleDragEnd = async (event: any, info: any) => {
    if (isApproved || isLoading) return;

    if (info.offset.x > dragConstraints.right * 0.75) {
      haptics.trigger('success');
      setIsApproved(true);
      await controls.start({ x: dragConstraints.right, transition: { duration: 0.2 } });
      onApprove();
    } else {
      haptics.trigger('light');
      controls.start({ x: 0, transition: { type: 'spring', stiffness: 400, damping: 25 } });
    }
  };

  const handleDrag = (event: any, info: any) => {
    if (info.offset.x > 0 && info.offset.x < dragConstraints.right * 0.2) {
      // Small haptic feedback when starting to drag
    }
  };

  return (
    <div 
      ref={containerRef}
      className={cn(
        "relative h-[64px] rounded-[32px] flex items-center px-[6px] overflow-hidden bg-muted/50 border border-border/80 shadow-inner",
        isLoading && "opacity-70 pointer-events-none",
        className
      )}
    >
      {/* Dynamic green fill that follows the thumb */}
      <motion.div 
        className="absolute left-0 top-0 bottom-0 bg-status-success/20 pointer-events-none" 
        style={{ width: progressWidth }}
      />
      
      <motion.span 
        style={{ opacity: opacityText }}
        className="absolute inset-0 flex items-center justify-center text-[15px] font-bold text-muted-foreground/80 tracking-wide pointer-events-none select-none z-0"
      >
        {isLoading ? 'Processando...' : isApproved ? 'Aprovado!' : text}
      </motion.span>

      <motion.div
        drag={isApproved || isLoading ? false : 'x'}
        dragConstraints={dragConstraints}
        dragElastic={0.05}
        dragMomentum={false}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{ x }}
        whileTap={{ scale: isApproved || isLoading ? 1 : 0.95 }}
        className={cn(
          "h-[52px] w-[52px] rounded-full shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing relative z-10 transition-colors",
          isApproved 
            ? "bg-status-success text-status-success-foreground shadow-lg shadow-status-success/30" 
            : "bg-background text-foreground border border-black/5 dark:border-white/5"
        )}
      >
        {isApproved ? (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
            <Check className="h-6 w-6 text-white" />
          </motion.div>
        ) : (
          <ChevronRight className="h-6 w-6 text-muted-foreground" />
        )}
      </motion.div>
    </div>
  );
}
