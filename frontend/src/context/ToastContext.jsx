import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

const STYLES = {
  success: 'border-success-500/40 bg-success-500/10 text-success-400',
  error: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
  info: 'border-accent-500/40 bg-accent-500/10 text-accent-300',
  warning: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
};

let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, { type = 'info', duration = 5000 } = {}) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-20 z-[100] flex flex-col gap-2 lg:inset-x-auto lg:bottom-4 lg:right-4 lg:w-full lg:max-w-sm">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] ?? Info;
          return (
            <div
              key={toast.id}
              role="alert"
              className={`animate-sheet-up pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-xl backdrop-blur bg-surface-900/95 ${STYLES[toast.type] ?? STYLES.info}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="flex-1 text-sm text-text-primary">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="flex h-7 w-7 -mr-1 -mt-1 items-center justify-center rounded-md text-text-muted hover:text-text-primary"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
