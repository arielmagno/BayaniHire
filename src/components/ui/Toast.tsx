import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import React, { createContext, useContext, useState } from 'react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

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

  const showToast = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substring(7);
    const newToast = { ...toast, id };
    setToasts((prev) => [...prev, newToast]);

    // Auto dismiss after duration
    const duration = toast.duration || 5000;
    setTimeout(() => {
      hideToast(id);
    }, duration);
  };

  const hideToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, showToast, hideToast }}>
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
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-3 pointer-events-none w-full max-w-md px-4">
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
      gradient: 'from-d60 to-d70',
      iconBg: 'bg-wh/20',
      iconColor: 'text-wh',
    },
    error: {
      icon: XCircle,
      gradient: 'from-neg to-[#C0392B]',
      iconBg: 'bg-wh/20',
      iconColor: 'text-wh',
    },
    warning: {
      icon: AlertCircle,
      gradient: 'from-a50 to-a60',
      iconBg: 'bg-wh/20',
      iconColor: 'text-wh',
    },
    info: {
      icon: Info,
      gradient: 'from-d70 to-d80',
      iconBg: 'bg-wh/20',
      iconColor: 'text-wh',
    },
  };

  const { icon: Icon, gradient, iconBg, iconColor } = config[toast.type];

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
        className={`relative bg-gradient-to-r ${gradient} backdrop-blur-lg shadow-[0_8px_32px_rgba(18,168,152,0.25)] rounded-2xl p-4 pr-12 w-full border border-wh/25`}
      >
        {/* Progress Bar */}
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: (toast.duration || 5000) / 1000, ease: 'linear' }}
          className="absolute bottom-0 left-0 right-0 h-1 bg-wh/30 rounded-b-2xl origin-left"
        />

        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={`${iconBg} rounded-xl p-2 backdrop-blur-sm`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h4 className="font-brand font-bold text-base text-wh mb-0.5 tracking-tight">{toast.title}</h4>
            {toast.message && (
              <p className="font-body text-sm text-wh/90 leading-relaxed">{toast.message}</p>
            )}
          </div>

          {/* Close Button */}
          <button
            onClick={() => onClose(toast.id)}
            className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-lg bg-wh/10 hover:bg-wh/20 transition-colors"
          >
            <X className="w-4 h-4 text-wh" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// Convenience hooks
export const useSuccessToast = () => {
  const { showToast } = useToast();
  return (title: string, message?: string) => showToast({ type: 'success', title, message });
};

export const useErrorToast = () => {
  const { showToast } = useToast();
  return (title: string, message?: string) => showToast({ type: 'error', title, message });
};

export const useWarningToast = () => {
  const { showToast } = useToast();
  return (title: string, message?: string) => showToast({ type: 'warning', title, message });
};

export const useInfoToast = () => {
  const { showToast } = useToast();
  return (title: string, message?: string) => showToast({ type: 'info', title, message });
};
