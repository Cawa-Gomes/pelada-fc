import { createContext, useContext } from 'react';

export const ToastStateContext = createContext(null);
export const ToastDispatchContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastDispatchContext);
  if (!ctx) {
    throw new Error('useToast deve ser usado dentro de ToastProvider');
  }
  return ctx;
}

export function useToastState() {
  return useContext(ToastStateContext);
}
