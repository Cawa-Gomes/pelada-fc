import React, { useRef, useCallback, useMemo } from 'react';
import { BackNavigationContext } from './backHooks';

export const BackNavigationProvider = ({ children }) => {
  const stackRef = useRef([]);
  const idCounterRef = useRef(0);

  const registerBackHandler = useCallback((handler) => {
    const id = ++idCounterRef.current;
    stackRef.current.push({ id, handler });
    return () => {
      stackRef.current = stackRef.current.filter((item) => item.id !== id);
    };
  }, []);

  const consumeTopHandler = useCallback(() => {
    for (let i = stackRef.current.length - 1; i >= 0; i -= 1) {
      const entry = stackRef.current[i];
      if (entry && typeof entry.handler === 'function') {
        const handled = entry.handler();
        if (handled !== false) {
          return true;
        }
      }
    }
    return false;
  }, []);

  const value = useMemo(
    () => ({ registerBackHandler, consumeTopHandler }),
    [registerBackHandler, consumeTopHandler]
  );

  return (
    <BackNavigationContext.Provider value={value}>
      {children}
    </BackNavigationContext.Provider>
  );
};
