import { cn } from '@/lib/utils';
import { useScrollDirection } from '@/hooks/useScrollDirection';
import { ReactNode } from 'react';

interface MobileHeaderProps {
  children: ReactNode;
  className?: string;
  variant?: 'light' | 'dark';
}

export function MobileHeader({ children, className, variant = 'light' }: MobileHeaderProps) {
  const hidden = useScrollDirection();

  return (
    <header
      className={cn(
        'md:hidden sticky top-0 z-nav backdrop-blur-lg border-b transition-opacity duration-200 ease-out',
        variant === 'dark'
          ? 'bg-sidebar/95 border-sidebar-border text-sidebar-foreground'
          : 'bg-card/95 border-border',
        hidden ? 'opacity-0 pointer-events-none' : 'opacity-100',
        className
      )}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {children}
    </header>
  );
}
