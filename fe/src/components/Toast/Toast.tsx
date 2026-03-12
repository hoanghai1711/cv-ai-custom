import { useEffect, useState, useCallback } from "react";
import './Toast.css';


/* ===== INTERNAL TYPES (KHÔNG EXPORT) ===== */
type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  title?: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onClose: (id: string) => void;
}

/* ===== INTERNAL TOAST ===== */
const Toast = ({
  id,
  message,
  type,
  duration = 5000,
  title,
  onClose,
}: ToastItem & { onClose: (id: string) => void }) => {
  const [visible, setVisible] = useState(true);
  console.log(`[Toast Component] Rendering:`, { id, message, type, duration, visible });

  const close = useCallback(() => {
    console.log(`[Toast] Closing:`, id);
    setVisible(false);
    setTimeout(() => onClose(id), 300);
  }, [id, onClose]);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        close();
      }, duration);
      return () => {
        clearTimeout(timer);
      };
    }
  }, [duration, close]);

  if (!visible) {
    console.log(`[Toast] Not rendering because visible=false`);
    return null;
  }

  const typeIcons: Record<ToastType, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
  };

  return (
    <div className={`toast toast-${type}`} role="status" aria-live="polite" aria-label={message}>
      <span
        className="toast-icon"
        style={{
          color: type === 'error' ? '#DC2626' : type === 'success' ? '#059669' : undefined,
        }}
      >
        {typeIcons[type]}
      </span>
      <div className="toast-content">
        {title && <div className="toast-title">{title}</div>}
        <div className="toast-message">{message}</div>
      </div>
      <button className="toast-close" onClick={close} aria-label="Close toast">
        ×
      </button>
    </div>
  );
};

/* ===== ONLY EXPORT (FAST REFRESH OK) ===== */
const ToastContainer = ({ toasts, onClose }: ToastContainerProps) => {
  console.log(`[ToastContainer] Rendering with ${toasts.length} toasts:`, toasts);

  return (
    <div 
      className="toast-container" 
      aria-live="polite" 
      aria-atomic="true"
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 9999999,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxWidth: '400px',
        pointerEvents: 'auto',
      }}
    >
      {toasts.map((t) => (
        <Toast key={t.id} {...t} onClose={onClose} />
      ))}
    </div>
  );
};

export default ToastContainer;
