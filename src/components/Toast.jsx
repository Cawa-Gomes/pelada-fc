import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';

const Toast = () => {
  const { toast } = useAppContext();
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isAmber = toast.tone === 'amber' || toast.tone === 'info';

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div
        key={toast.id}
        className={`toast ${isError ? 'error' : isAmber ? 'amber' : ''}`}
      >
        {isError ? (
          <AlertCircle size={17} color="#ef4444" />
        ) : isAmber ? (
          <Info size={17} color="#f59e0b" />
        ) : (
          <CheckCircle2 size={17} color="#39ff14" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
};

export default Toast;
