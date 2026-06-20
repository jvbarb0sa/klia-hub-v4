import logoWhite from '@/assets/logo-klia-white.svg';
import logoDark from '@/assets/logo-klia-dark.svg';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

/**
 * KLIA logo that auto-swaps with the active theme using CSS.
 * - dark theme → white logo
 * - light theme → dark logo
 * Avoids hydration flicker by relying entirely on CSS media/classes instead of React state.
 */
export function BrandLogo({ className, alt = 'KLIA Hub' }: BrandLogoProps) {
  return (
    <>
      <img src={logoDark} alt={alt} className={cn(className, "dark:hidden")} />
      <img src={logoWhite} alt={alt} className={cn(className, "hidden dark:block")} />
    </>
  );
}
