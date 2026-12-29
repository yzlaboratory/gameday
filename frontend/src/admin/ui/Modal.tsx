import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import * as Icons from "./Icons";

interface Props {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  widthClass?: string;
  testId?: string;
}

export function Modal({
  title,
  onClose,
  children,
  widthClass = "max-w-lg",
  testId,
}: Readonly<Props>) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    const onCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) onCloseRef.current();
    };
    dialog?.addEventListener("cancel", onCancel);
    dialog?.addEventListener("click", onClick);
    return () => {
      dialog?.removeEventListener("cancel", onCancel);
      dialog?.removeEventListener("click", onClick);
      if (dialog?.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      data-testid={testId}
      aria-modal="true"
      aria-labelledby={titleId}
      className="admin-shell fixed inset-0 z-50 m-0 flex h-auto max-h-none w-auto max-w-none items-center justify-center overflow-y-auto border-0 p-4"
      style={{
        color: "var(--ink)",
        font: "inherit",
        background: "rgba(0,0,0,.7)",
        minHeight: 0,
      }}
    >
      <div
        className={`cs-card max-h-[calc(100vh-2rem)] w-full ${widthClass} overflow-y-auto p-5 md:p-6`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="font-display text-[22px] leading-tight md:text-[24px]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="cs-focus inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
            style={{ color: "var(--ink-2)" }}
          >
            <Icons.X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
