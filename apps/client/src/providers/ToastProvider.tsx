'use client';

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `TOAST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      setTimeout(() => {
        dismiss(id);
      }, 3600);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      pushToast,
      success: (title, description) => pushToast({ title, description, tone: 'success' }),
      error: (title, description) => pushToast({ title, description, tone: 'error' }),
      info: (title, description) => pushToast({ title, description, tone: 'info' }),
    }),
    [pushToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Notifications"
          className="pointer-events-none fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-2.5"
        >
          {toasts.map((item) => {
            const Icon =
              item.tone === 'success'
                ? CheckCircle2
                : item.tone === 'error'
                  ? AlertCircle
                  : Info;

            const iconTone =
              item.tone === 'success'
                ? 'bg-status-success-bg text-status-success-fg'
                : item.tone === 'error'
                  ? 'bg-status-danger-bg text-status-danger-fg'
                  : 'bg-brand-50 text-brand-600';

            return (
              <div
                key={item.id}
                className="boro-toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border border-surface-border bg-white/95 p-4 shadow-elevated backdrop-blur-md"
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink-950">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-ink-500">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Fermer la notification"
                  onClick={() => dismiss(item.id)}
                  className="rounded-lg p-1 text-ink-400 hover:bg-surface-muted hover:text-ink-950"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

const NOOP_TOAST: ToastContextValue = {
  pushToast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
};

export function useToast(): ToastContextValue {
  return useContext(ToastContext) ?? NOOP_TOAST;
}
