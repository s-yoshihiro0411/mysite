import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev.slice(-2), { id, message, type }]);
    timerRef.current[id] = setTimeout(() => {
      removeToast(id);
      delete timerRef.current[id];
    }, 2800);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-[99999] flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const Icon = toast.type === 'success' ? CheckCircle : toast.type === 'error' ? AlertCircle : Info;
  return (
    <div
      className="pointer-events-auto flex items-center gap-2.5 px-5 py-2.5 rounded bg-[#1C1A17] border border-[rgba(200,169,126,0.25)] text-[#FAF7F2] text-[13px] tracking-wider shadow-[0_8px_24px_rgba(0,0,0,0.4)] whitespace-nowrap animate-toast"
      style={{ fontFamily: "'Lato', sans-serif", letterSpacing: '0.04em' }}
    >
      <Icon size={15} className="text-[#B5651D] flex-shrink-0" />
      <span>{toast.message}</span>
      <button onClick={onClose} className="ml-2 text-[#7A7065] hover:text-[#FAF7F2] transition-colors">
        <X size={13} />
      </button>
    </div>
  );
}
