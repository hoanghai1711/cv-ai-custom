/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState } from "react";
import ToastContainer from "../Toast/Toast";


type ToastType = "success" | "error" | "warning" | "info";

interface ToastOptions {
  duration?: number;
  toastId?: string;
  title?: string;
}

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  title?: string;
}

// allow callers to supply plain duration number for backwards compatibility
type ToastArg = ToastOptions | number | undefined;

interface ToastContextValue {
  success: (message: string, options?: ToastArg) => void;
  error: (message: string, options?: ToastArg) => void;
  info: (message: string, options?: ToastArg) => void;
  warning: (message: string, options?: ToastArg) => void;
  isActive: (id: string) => boolean;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  

  const normalizeOptions = (arg?: ToastArg): ToastOptions => {
    if (typeof arg === 'number') {
      return { duration: arg };
    }
    return arg || {};
  };

  const addToast = (
    message: string,
    type: ToastType,
    optionsArg?: ToastArg
  ) => {
    const options = normalizeOptions(optionsArg);
    const { duration = 5000, toastId } = options;
    let title = options.title;
    if (!title) {
      // default title based on type
      title = type.charAt(0).toUpperCase() + type.slice(1);
    }
    const id = toastId || crypto.randomUUID();
    console.log(`[ToastContext] Adding ${type} toast:`, { id, message, duration, title });
    setToasts(prev => {
      // avoid duplicate by id
      if (toastId && prev.some(t => t.id === toastId)) {
        return prev;
      }
      // also avoid duplicates with same message+type
      if (prev.some(t => t.message === message && t.type === type)) {
        return prev;
      }
      const updated = [...prev, { id, message, type, duration, title }];
      console.log(`[ToastContext] Toasts state updated, count:`, updated.length);
      return updated;
    });
  };

  const removeToast = (id: string) => {
    console.log(`[ToastContext] Removing toast:`, id);
    setToasts(prev => prev.filter(t => t.id !== id));
  };



  const isActive = (id: string) => {
    return toasts.some(t => t.id === id);
  };

  const api: ToastContextValue = {
    success: (m, opts) => addToast(m, "success", opts),
    error: (m, opts) => addToast(m, "error", opts),
    info: (m, opts) => addToast(m, "info", opts),
    warning: (m, opts) => addToast(m, "warning", opts),
    isActive,
  };

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* GLOBAL TOAST UI */}
      <ToastContainer
        toasts={toasts}
        onClose={removeToast}
      />
    </ToastContext.Provider>
  );
};

export const useToastContext = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToastContext must be used inside ToastProvider");
  }
  return ctx;
};
