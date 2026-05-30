import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Shell editorial único para todas as páginas /internal/*.
 * - Título 15/600 -0.01em
 * - Meta (linha densa de stats) OU subtitle simples
 * - Slot de ações à direita
 * - Border-b sutil, padding bottom 12px
 *
 * Anti-IA: sem hero inflado, sem ícone decorativo, sem gradiente,
 * sem badge colorida no título. Ritmo Linear/Vercel.
 */
interface InternalPageHeaderProps {
  title: string;
  meta?: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
  animate?: boolean;
}

export function InternalPageHeader({
  title,
  meta,
  subtitle,
  actions,
  className,
  animate = true,
}: InternalPageHeaderProps) {
  const content = (
    <>
      <div className="min-w-0">
        <h1 className="text-[15px] font-semibold text-foreground tracking-[-0.01em] leading-tight">
          {title}
        </h1>
        {(meta || subtitle) && (
          <div className="text-[12px] text-muted-foreground mt-0.5 truncate">
            {meta ?? subtitle}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </>
  );

  const baseClass = cn(
    'flex flex-col md:flex-row md:items-end md:justify-between gap-3 pb-3 border-b border-border',
    className,
  );

  if (!animate) {
    return <header className={baseClass}>{content}</header>;
  }

  return (
    <motion.header
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={baseClass}
    >
      {content}
    </motion.header>
  );
}