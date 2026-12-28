import { useState } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface Props {
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel?: string;
  requireText?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busyLabel = "Löschen…",
  requireText,
  busy = false,
  onConfirm,
  onClose,
}: Readonly<Props>) {
  const [typed, setTyped] = useState("");
  const [working, setWorking] = useState(false);
  const blocked = Boolean(requireText) && typed !== requireText;

  async function confirm() {
    if (blocked || working) return;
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
      {requireText && (
        <label className="mt-4 block">
          <span
            className="mb-1 block text-[11px] caps"
            style={{ color: "var(--ink-3)" }}
          >
            Zur Bestätigung „{requireText}“ eingeben
          </span>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="cs-input"
            aria-label="Bestätigungstext"
          />
        </label>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button kind="ghost" size="md" onClick={onClose} disabled={busy || working}>
          Abbrechen
        </Button>
        <Button
          kind="danger"
          size="md"
          onClick={confirm}
          disabled={blocked || busy || working}
        >
          {working || busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
