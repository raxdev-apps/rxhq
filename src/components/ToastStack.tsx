import React from 'react';
import type { ToastMessage } from '../types/bothq';

interface ToastStackProps {
  toasts: ToastMessage[];
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-[62px] left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-sm"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`w-full rounded-xl px-3.5 py-2.5 bg-[#0D1118]/98 border shadow-xl animate-panel-in ${
            toast.tone === 'emerald'
              ? 'border-emerald-500/40'
              : toast.tone === 'amber'
              ? 'border-amber-400/40'
              : 'border-white/12'
          }`}
        >
          <div className="text-xs font-semibold text-[#FAF9F5]">{toast.title}</div>
          {toast.detail && (
            <div className="text-[11px] text-neutral-300 mt-0.5 font-mono tabular-nums">
              {toast.detail}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
