import { Button } from "./Button";

export function ModalFormActions(
  props: Readonly<{
    error: string | null;
    saving: boolean;
    onCancel: () => void;
  }>,
) {
  const { error, saving, onCancel } = props;
  return (
    <>
      {error && (
        <div
          role="alert"
          className="mt-3 rounded-md px-3 py-2 text-[12px]"
          style={{
            border: "1px solid oklch(0.5 0.15 25 / 0.5)",
            background: "oklch(0.25 0.15 25 / 0.25)",
            color: "oklch(0.85 0.12 25)",
          }}
        >
          {error}
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button kind="ghost" size="md" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button kind="primary" size="md" type="submit" disabled={saving}>
          {saving ? "Speichere…" : "Speichern"}
        </Button>
      </div>
    </>
  );
}
