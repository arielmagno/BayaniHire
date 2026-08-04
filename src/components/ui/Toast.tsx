import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { hapticError, hapticSuccess } from '../../lib/haptics';

type ToastType = 'success' | 'error' | 'warning' | 'info' | 'apoy';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (toast: Omit<Toast, 'id'>) => void;
  hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const hideToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    // Native notification haptic matched to the toast intent.
    if (toast.type === 'success') void hapticSuccess();
    else if (toast.type === 'error' || toast.type === 'warning') void hapticError();
    setToasts((prev) => {
      // Prevent identical toast spam (e.g. effect/fetch loops).
      const duplicate = prev.some(
        (existing) =>
          existing.type === toast.type &&
          existing.title === toast.title &&
          existing.message === toast.message,
      );
      if (duplicate) return prev;
      return [...prev, { ...toast, id }];
    });

    const duration = toast.duration || 5000;
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const value = useMemo(
    () => ({ toasts, showToast, hideToast }),
    [toasts, showToast, hideToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onClose={hideToast} />
    </ToastContext.Provider>
  );
};

const ToastContainer: React.FC<{ toasts: Toast[]; onClose: (id: string) => void }> = ({
  toasts,
  onClose,
}) => {
  return (
    <div
      className="fixed left-1/2 z-[200] flex w-full max-w-md -translate-x-1/2 flex-col gap-3 pointer-events-none px-4"
      style={{
        top: 'calc(max(44px, var(--spacing-safe-top)) + 8px)',
      }}
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={onClose} />
        ))}
      </AnimatePresence>
    </div>
  );
};

const ToastItem: React.FC<{ toast: Toast; onClose: (id: string) => void }> = ({
  toast,
  onClose,
}) => {
  const config = {
    success: {
      icon: CheckCircle2,
      surface: 'bg-d60',
      iconBg: 'bg-d70',
      iconColor: 'text-wh',
      titleColor: 'text-wh',
      messageColor: 'text-wh/90',
      closeBtn: 'bg-wh/10 hover:bg-wh/20 focus:ring-wh',
      closeIcon: 'text-wh',
      progress: 'bg-wh/40',
    },
    error: {
      icon: XCircle,
      surface: 'bg-neg',
      iconBg: 'bg-neg',
      iconColor: 'text-wh',
      titleColor: 'text-wh',
      messageColor: 'text-wh/90',
      closeBtn: 'bg-wh/10 hover:bg-wh/20 focus:ring-wh',
      closeIcon: 'text-wh',
      progress: 'bg-wh/40',
    },
    warning: {
      icon: AlertCircle,
      surface: 'bg-a50',
      iconBg: 'bg-a60',
      iconColor: 'text-wh',
      titleColor: 'text-wh',
      messageColor: 'text-wh/90',
      closeBtn: 'bg-wh/10 hover:bg-wh/20 focus:ring-wh',
      closeIcon: 'text-wh',
      progress: 'bg-wh/40',
    },
    info: {
      icon: Info,
      surface: 'bg-d70',
      iconBg: 'bg-d80',
      iconColor: 'text-wh',
      titleColor: 'text-wh',
      messageColor: 'text-wh/90',
      closeBtn: 'bg-wh/10 hover:bg-wh/20 focus:ring-wh',
      closeIcon: 'text-wh',
      progress: 'bg-wh/40',
    },
    // Light Apoy — Client mode cues (readable warm wash, not a solid CTA brick)
    apoy: {
      icon: CheckCircle2,
      surface: 'border border-a30/50 bg-a20',
      iconBg: 'bg-a50',
      iconColor: 'text-wh',
      titleColor: 'text-a60',
      messageColor: 'text-i1',
      closeBtn: 'bg-a50/10 hover:bg-a50/20 focus:ring-a50',
      closeIcon: 'text-a60',
      progress: 'bg-a50/35',
    },
  };

  const {
    icon: Icon,
    surface,
    iconBg,
    iconColor,
    titleColor,
    messageColor,
    closeBtn,
    closeIcon,
    progress,
  } = config[toast.type];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, y: -50 }}
      transition={{
        type: 'spring',
        stiffness: 500,
        damping: 40,
      }}
      className="pointer-events-auto"
    >
      <div
        className={`relative ${surface} shadow-toast rounded-[20px] p-4 pr-12 w-full font-body`}
      >
        {/* Progress Bar */}
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: (toast.duration || 5000) / 1000, ease: 'linear' }}
          className={`absolute bottom-0 left-0 right-0 h-1 ${progress} rounded-b-2xl origin-left`}
        />

        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={`${iconBg} rounded-xl p-2 backdrop-blur-sm`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h4 className={`font-brand font-bold text-base ${titleColor} mb-0.5 tracking-tight`}>
              {toast.title}
            </h4>
            {toast.message && (
              <p className={`font-body text-sm ${messageColor} leading-relaxed`}>{toast.message}</p>
            )}
          </div>

          {/* Close Button */}
          <button
            onClick={() => onClose(toast.id)}
            className={`absolute top-2 right-2 min-h-11 min-w-11 flex items-center justify-center rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent active:scale-[0.98] ${closeBtn}`}
            aria-label="Dismiss notification"
          >
            <X className={`w-4 h-4 ${closeIcon}`} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// Convenience hooks — stable refs so effects depending on them do not re-fire.
export const useSuccessToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (title: string, message?: string) => showToast({ type: 'success', title, message }),
    [showToast],
  );
};

export const useErrorToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (title: string, message?: string) => showToast({ type: 'error', title, message }),
    [showToast],
  );
};

export const useWarningToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (title: string, message?: string) => showToast({ type: 'warning', title, message }),
    [showToast],
  );
};

export const useInfoToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (title: string, message?: string) => showToast({ type: 'info', title, message }),
    [showToast],
  );
};

/** Light Apoy surface — Client mode / hiring cues */
export const useApoyToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (title: string, message?: string) => showToast({ type: 'apoy', title, message }),
    [showToast],
  );
};
