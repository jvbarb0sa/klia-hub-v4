import { motion } from 'framer-motion';
import { MessageSquare, Plus, Send, ArrowRight, Users, Hash } from 'lucide-react';

interface ChatEmptyStateProps {
  type: 'no-selection' | 'no-messages' | 'no-results' | 'no-conversations';
  searchTerm?: string;
  conversationName?: string;
  onNewConversation?: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
};

export function ChatEmptyState({ type, searchTerm, conversationName, onNewConversation }: ChatEmptyStateProps) {
  if (type === 'no-selection') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-background relative overflow-hidden">
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="relative z-dropdown max-w-[320px]">
          {/* Clean icon */}
          <motion.div variants={itemVariants} className="relative mx-auto mb-6">
            <div className="h-[52px] w-[52px] rounded-[6px] bg-muted border border-border flex items-center justify-center mx-auto">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
            </div>
          </motion.div>

          <motion.h3 variants={itemVariants} className="text-[15px] font-semibold text-foreground mb-2 tracking-tight">
            Comunicação da equipe
          </motion.h3>
          <motion.p variants={itemVariants} className="text-[13px] text-muted-foreground leading-relaxed mb-6">
            Selecione uma conversa ao lado ou inicie uma nova.
          </motion.p>

          {onNewConversation && (
            <motion.button
              variants={itemVariants}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={onNewConversation}
              className="inline-flex items-center gap-2 h-10 sm:h-8 px-3 rounded-[6px] text-[13px] font-semibold transition-colors text-primary-foreground bg-primary hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Nova conversa
            </motion.button>
          )}
        </motion.div>
      </div>
    );
  }

  if (type === 'no-conversations') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="max-w-[280px]">
          <motion.div variants={itemVariants} className="h-[52px] w-[52px] rounded-[6px] bg-muted border border-border flex items-center justify-center mx-auto mb-5">
            <Users className="h-5 w-5 text-muted-foreground" />
          </motion.div>
          <motion.p variants={itemVariants} className="text-[15px] font-semibold mb-2 text-foreground">
            Nenhuma conversa
          </motion.p>
          <motion.p variants={itemVariants} className="text-[13px] text-muted-foreground leading-relaxed mb-6">
            Comece a se comunicar com sua equipe.
          </motion.p>
          {onNewConversation && (
            <motion.button
              variants={itemVariants}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={onNewConversation}
              className="inline-flex items-center gap-2 h-10 sm:h-8 px-3 rounded-[6px] text-[13px] font-semibold text-primary-foreground bg-primary hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Iniciar conversa
            </motion.button>
          )}
        </motion.div>
      </div>
    );
  }

  if (type === 'no-messages') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="max-w-[260px]">
          <motion.div variants={itemVariants} className="h-[52px] w-[52px] rounded-[6px] bg-muted border border-border flex items-center justify-center mx-auto mb-5">
            <Send className="h-5 w-5 text-muted-foreground -rotate-12" />
          </motion.div>
          <motion.p variants={itemVariants} className="text-[15px] font-semibold text-foreground mb-2">
            {conversationName ? `Converse com ${conversationName}` : 'Inicie a conversa'}
          </motion.p>
          <motion.p variants={itemVariants} className="text-[13px] text-muted-foreground">
            Envie a primeira mensagem para começar.
          </motion.p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-[260px]">
        <div className="h-[44px] w-[44px] rounded-[6px] bg-muted border border-border flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-[13px] text-muted-foreground">
          Nenhum resultado para "<span className="font-medium text-foreground">{searchTerm}</span>"
        </p>
      </motion.div>
    </div>
  );
}
