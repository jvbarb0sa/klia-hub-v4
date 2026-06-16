import { useRef, useState, ReactNode } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { Reply } from 'lucide-react';

interface SwipeableMessageProps {
  children: ReactNode;
  onSwipeReply: () => void;
  enabled?: boolean;
}

const SWIPE_THRESHOLD = 60;

export function SwipeableMessage({ children, onSwipeReply, enabled = true }: SwipeableMessageProps) {
  const x = useMotionValue(0);
  const replyOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1]);
  const replyScale = useTransform(x, [0, SWIPE_THRESHOLD], [0.5, 1]);
  const isDragging = useRef(false);
  const [triggered, setTriggered] = useState(false);

  if (!enabled) return <>{children}</>;

  return (
    <div className="relative overflow-visible">
      {/* Reply icon behind */}
      <motion.div
        className="absolute left-[-36px] top-1/2 -translate-y-1/2 h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full flex items-center justify-center bg-primary/10"
        style={{ opacity: replyOpacity, scale: replyScale }}
      >
        <Reply className="h-4 w-4 text-primary" />
      </motion.div>

      <motion.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.35}
        dragMomentum={false}
        onDrag={(_, info) => {
          if (info.offset.x >= SWIPE_THRESHOLD && !triggered) {
            setTriggered(true);
          }
        }}
        onDragEnd={() => {
          if (triggered) {
            onSwipeReply();
            setTriggered(false);
          }
          animate(x, 0, { type: 'spring', stiffness: 400, damping: 30 });
        }}
        dragDirectionLock
        onDirectionLock={(axis) => {
          if (axis === 'y') isDragging.current = false;
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
