import { useEffect, useState } from 'react';

export type LoadingPhase = 'skeleton' | 'hint' | 'timeout';

/**
 * Tracks how long a loading state has been visible and returns one of three
 * phases. Timers pause while the tab is hidden so background tabs don't
 * prematurely escalate to the timeout fallback.
 */
export function useLoadingPhase(hintMs = 4000, timeoutMs = 12000): LoadingPhase {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let start = Date.now();
    let acc = 0;
    let raf: number | null = null;

    const tick = () => {
      if (document.visibilityState === 'hidden') {
        raf = window.setTimeout(tick, 500) as unknown as number;
        return;
      }
      const now = acc + (Date.now() - start);
      setElapsed(now);
      if (now >= timeoutMs) return;
      raf = window.setTimeout(tick, 250) as unknown as number;
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        acc += Date.now() - start;
      } else {
        start = Date.now();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    raf = window.setTimeout(tick, 250) as unknown as number;
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (raf !== null) window.clearTimeout(raf);
    };
  }, [hintMs, timeoutMs]);

  if (elapsed >= timeoutMs) return 'timeout';
  if (elapsed >= hintMs) return 'hint';
  return 'skeleton';
}