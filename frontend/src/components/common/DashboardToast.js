import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

/**
 * Floating bottom-right toast so success/error feedback stays visible
 * even when the user is scrolled down a long dashboard.
 */
const DashboardToast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    if (!message || !onClose) return undefined;
    const t = setTimeout(onClose, 5500);
    return () => clearTimeout(t);
  }, [message, onClose]);

  if (!message) return null;
  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-[105] rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-xl flex items-start gap-2.5 text-xs font-medium print:hidden ${
        isError
          ? 'bg-red-950/95 border-red-400/45 text-red-100'
          : 'bg-[#071c30]/95 border-emerald-400/45 text-emerald-100'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      )}
      <span className="min-w-0 flex-1 break-anywhere leading-relaxed">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export default DashboardToast;
