import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
    >
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-xl text-sm font-medium whitespace-nowrap">
        <Icon className="w-4 h-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
};
