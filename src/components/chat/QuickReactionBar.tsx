import { motion, AnimatePresence } from 'framer-motion';

const QUICK_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

interface QuickReactionBarProps {
  visible: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
  isMine: boolean;
}

export function QuickReactionBar({ visible, onSelect, onClose, isMine }: QuickReactionBarProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.7, y: 4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 28 }}
          className={`absolute -top-12 ${isMine ? 'right-0' : 'left-0'} flex items-center gap-0.5 px-2 py-1.5 rounded-full z-dropdown bg-card border border-border`}
          style={{ boxShadow: '0 8px 30px hsl(var(--foreground) / 0.15)' }}
          onMouseLeave={onClose}
        >
          {QUICK_EMOJIS.map((emoji, i) => (
            <motion.button
              key={emoji}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.03, type: 'spring', stiffness: 600, damping: 20 }}
              whileHover={{ scale: 1.35 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => { onSelect(emoji); onClose(); }}
              className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors text-[18px]"
            >
              {emoji}
            </motion.button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
