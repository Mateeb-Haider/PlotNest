import { createContext, useCallback, useContext, useState } from "react";
import { FaCheck, FaExclamation, FaInfo, FaTimes } from "react-icons/fa";

const ToastContext = createContext(() => {});

const ICONS = {
  success: <FaCheck className="text-[#4ade80]" />,
  error: <FaExclamation className="text-[#f87171]" />,
  info: <FaInfo className="text-neutral-300" />,
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, type = "success") => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="fixed bottom-6 left-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div key={t.id} className="toast-in flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg">
            <span className="text-xs">{ICONS[t.type]}</span>
            <p className="flex-1">{t.message}</p>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-neutral-400 hover:text-white">
              <FaTimes className="text-xs" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
