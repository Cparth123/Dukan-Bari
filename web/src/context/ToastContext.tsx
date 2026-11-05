'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  showToast: (type: ToastType, message: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: ToastType, message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newToast: ToastItem = { id, type, message };

    setToasts((prev) => [...prev, newToast]);

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      {/* Toast Notification Container */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => {
          let bgClass = 'bg-slate-900 text-white';
          let icon = <Info className="w-5 h-5 flex-shrink-0 text-blue-400" />;

          if (toast.type === 'success') {
            bgClass = 'bg-emerald-600 text-white';
            icon = <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-white" />;
          } else if (toast.type === 'error') {
            bgClass = 'bg-rose-600 text-white';
            icon = <AlertCircle className="w-5 h-5 flex-shrink-0 text-white" />;
          } else if (toast.type === 'warning') {
            bgClass = 'bg-amber-500 text-slate-950';
            icon = <AlertTriangle className="w-5 h-5 flex-shrink-0 text-slate-950" />;
          } else if (toast.type === 'info') {
            bgClass = 'bg-[#2874f0] text-white';
            icon = <Info className="w-5 h-5 flex-shrink-0 text-white" />;
          }

          return (
            <div
              key={toast.id}
              className={`${bgClass} pointer-events-auto p-4 rounded-xl shadow-2xl flex items-start gap-3 border border-white/20 transform transition-all duration-300 ease-out translate-y-0 opacity-100 animate-in fade-in slide-in-from-top-4`}
              style={{ minWidth: '280px' }}
            >
              {icon}
              <div className="flex-1 text-xs font-bold leading-relaxed">{toast.message}</div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    // Graceful fallback if invoked outside provider
    return {
      showToast: (type: ToastType, message: string) => {
        if (type === 'error') console.error('[Toast Error]:', message);
        else console.log(`[Toast ${type}]:`, message);
      },
      removeToast: () => {},
    };
  }
  return context;
};

