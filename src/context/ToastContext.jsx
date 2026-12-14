import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { ToastStateContext, ToastDispatchContext } from './toastHooks';

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, tone = 'success', duration = 2600) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const dispatchValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastDispatchContext.Provider value={dispatchValue}>
      <ToastStateContext.Provider value={toast}>{children}</ToastStateContext.Provider>
    </ToastDispatchContext.Provider>
  );
};
