import { useCallback } from 'react';

type HapticFeedbackType = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

export function useHaptics() {
  const trigger = useCallback((type: HapticFeedbackType = 'light') => {
    if (typeof window === 'undefined' || !('vibrate' in navigator)) return;
    
    try {
      switch (type) {
        case 'light':
          navigator.vibrate(10);
          break;
        case 'medium':
          navigator.vibrate(40);
          break;
        case 'heavy':
          navigator.vibrate(80);
          break;
        case 'success':
          navigator.vibrate([10, 50, 20]);
          break;
        case 'warning':
          navigator.vibrate([20, 50, 40]);
          break;
        case 'error':
          navigator.vibrate([40, 50, 40, 50, 60]);
          break;
      }
    } catch (e) {
      // Ignore vibration errors
    }
  }, []);

  return { trigger };
}
