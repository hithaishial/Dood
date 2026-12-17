'use client';

import { X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-24 md:bottom-6 right-3 left-3 md:left-auto md:w-96 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const cls =
          t.type === 'success'
            ? 'bg-emerald-950/95 border-emerald-600 text-emerald-100'
            : t.type === 'error'
              ? 'bg-red-950/95 border-red-600 text-red-100'
              : 'bg-zinc-900/95 border-zinc-700 text-zinc-100';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-2 px-4 py-3 rounded-xl border shadow-xl text-xs sm:text-sm font-semibold ${cls}`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
