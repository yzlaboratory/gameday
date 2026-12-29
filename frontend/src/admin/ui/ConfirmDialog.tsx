import { useState } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface Props {
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busyLabel = "Löschen…",
  busy = false,
  onConfirm,
  onClose,
}: Readonly<Props>) {
  const [working, setWorking] = useState(false);

  async function confirm() {
    if (working) return;
    setWorking(true);
    try {
      await onConfirm();
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} widthClass="max-w-md">
      <p className="text-[14px] leading-relaxed" style={{ color: "var(--ink-2)" }}>
        {description}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button
          kind="ghost"
          size="md"
          onClick={onClose}
          disabled={busy || working}
          autoFocus
        >
          Abbrechen
        </Button>
        <Button
          kind="danger"
          size="md"
          onClick={confirm}
          disabled={busy || working}
        >
          {working || busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
