import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import * as Icons from "./Icons";

export type ToastTone = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  notify: (message: string, tone?: ToastTone) => void;
}

const NOOP_API: ToastApi = { notify: () => {} };
const ToastContext = createContext<ToastApi>(NOOP_API);
const TOAST_DURATION_MS = 3500;

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

export function ToastProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = "success") => {
      nextId.current += 1;
      const id = nextId.current;
      setItems((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
    },
    [dismiss],
  );

  const api = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          className="admin-shell fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
          aria-live="polite"
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: "1rem",
            zIndex: 60,
            minHeight: 0,
            background: "transparent",
            pointerEvents: "none",
          }}
        >
          {items.map((t) => {
            const className =
              "pointer-events-auto flex max-w-md items-center gap-2 rounded-lg px-4 py-2.5 text-[13px]";
            const style = {
              background: "var(--paper-3)",
              border: `1px solid ${t.tone === "error" ? "oklch(0.5 0.15 25 / 0.6)" : "var(--rule-2)"}`,
              color: "var(--ink)",
              boxShadow: "0 12px 32px -12px rgba(0,0,0,.7)",
            };
            const content = (
              <>
                {t.tone === "success" ? (
                  <Icons.Check size={14} stroke="var(--primary-2)" />
                ) : (
                  <Icons.X size={14} stroke="var(--accent)" />
                )}
                <span>{t.message}</span>
              </>
            );
            return t.tone === "error" ? (
              <div
                key={t.id}
                role="alert"
                data-testid="toast"
                className={className}
                style={style}
              >
                {content}
              </div>
            ) : (
              <output
                key={t.id}
                data-testid="toast"
                className={className}
                style={style}
              >
                {content}
              </output>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
