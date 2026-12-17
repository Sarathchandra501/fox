import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useModalLock } from './useModalLock';

const ConfirmDialog = ({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel
}) => {
  useModalLock(isOpen, onCancel);
  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain"
      onClick={onCancel}
    >
      <div
        className="modal-panel-fullscreen bg-[#071c30]/95 backdrop-blur-xl sm:rounded-2xl border-0 sm:border sm:border-white/15 shadow-2xl w-full sm:max-w-md text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#041221]/90 border-b border-white/10 px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-red-500/15 border border-red-400/35 text-red-300'
                : 'bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648]'
            }`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 id="confirm-dialog-title" className="text-base font-bold text-white truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="modal-scroll-body p-5 text-sm text-slate-200 leading-relaxed">
          {message}
        </div>

        <div className="shrink-0 bg-[#041221]/70 border-t border-white/10 px-5 py-3.5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[2.75rem] px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[2.75rem] px-5 rounded-xl text-xs font-bold transition shadow-md ${
              tone === 'danger'
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-[#C68A2B] hover:bg-[#d89935] text-slate-950'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
