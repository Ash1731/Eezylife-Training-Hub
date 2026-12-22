import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  IconCheckCircle,
  IconAlertCircle,
  IconAlertTriangle,
  IconInfo,
  IconX,
} from './Icons.jsx';

const ToastContext = createContext(null);

function iconFor(type) {
  if (type === 'success') return <IconCheckCircle />;
  if (type === 'error') return <IconAlertCircle />;
  if (type === 'warning') return <IconAlertTriangle />;
  return <IconInfo />;
}

export function Alert({ type = 'info', onClose, style, children }) {
  return (
    <div className={`alert ${type}`} role={type === 'error' ? 'alert' : 'status'} style={style}>
      <span className="alert-icon">{iconFor(type)}</span>
      <div className="alert-body">{children}</div>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss message">
          <IconX size={14} />
        </button>
      )}
    </div>
  );
}

let nextId = 1;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const dismiss = useCallback(id => {
    setItems(list => list.filter(t => t.id !== id));
  }, []);

  const push = useCallback((type, message, duration) => {
    const id = nextId++;
    const ms = duration ?? (type === 'error' ? 6000 : 4200);
    setItems(list => [...list.slice(-3), { id, type, message, duration: ms }]);
    window.setTimeout(() => {
      setItems(list => list.filter(t => t.id !== id));
    }, ms);
  }, []);

  const toast = useMemo(() => ({
    success: (msg, ms) => push('success', msg, ms),
    error: (msg, ms) => push('error', msg, ms),
    warning: (msg, ms) => push('warning', msg, ms),
    info: (msg, ms) => push('info', msg, ms),
  }), [push]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {items.map(t => (
          <div key={t.id} className={`toast ${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
            <span className="alert-icon">{iconFor(t.type)}</span>
            <div className="toast-body">{t.message}</div>
            <button
              type="button"
              className="alert-close"
              onClick={() => dismiss(t.id)}
              aria-label="Close notification"
            >
              <IconX size={14} />
            </button>
            <span
              className="toast-progress"
              style={{ animationDuration: `${t.duration}ms` }}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
