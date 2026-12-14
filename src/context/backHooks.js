import { createContext, useContext, useRef, useEffect } from 'react';

export const BackNavigationContext = createContext(null);

export function useBackNavigation() {
  const ctx = useContext(BackNavigationContext);
  if (!ctx) {
    throw new Error('useBackNavigation deve ser usado dentro de BackNavigationProvider');
  }
  return ctx;
}

export function useBackHandler(active, onBack) {
  const { registerBackHandler } = useBackNavigation();
  const callbackRef = useRef(onBack);

  useEffect(() => {
    callbackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!active) return undefined;
    return registerBackHandler(() => {
      if (callbackRef.current) {
        return callbackRef.current();
      }
      return false;
    });
  }, [active, registerBackHandler]);
}
