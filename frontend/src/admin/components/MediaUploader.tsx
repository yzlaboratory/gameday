import { useState } from "react";
import { api, ApiError } from "../api";
import type { Media, MediaKind } from "../types";
import { MediaLibraryPicker } from "../pages/media/MediaLibraryPicker";

interface Props {
  kind: MediaKind;
  value: Media | null;
  onChange: (media: Media | null) => void;
  label?: string;
  helper?: string;
}

export default function MediaUploader({
  kind,
  value,
  onChange,
  label = "Bild",
  helper,
}: Readonly<Props>) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      const media = await api.upload<Media>("/api/media", form);
      onChange(media);
    } catch (error_) {
      if (error_ instanceof ApiError) setErr(error_.message);
      else setErr("Upload fehlgeschlagen.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  const preview =
    value?.variants["400w"] ||
    value?.variants["320w"] ||
    value?.variants["200w"] ||
    value?.variants.svg;
  let uploadLabel = "Hochladen";
  if (busy) uploadLabel = "Lädt…";
  else if (value) uploadLabel = "Ersetzen";

  return (
    <div>
      <div
        className="caps mb-1.5 text-[11px]"
        style={{ color: "var(--ink-3)" }}
      >
        {label}
      </div>
      <div className="flex items-center gap-4">
        <div
          className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md"
          style={{
            border: "1px solid var(--rule-2)",
            background: "var(--paper)",
          }}
        >
          {preview ? (
            <img src={preview} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[12px]" style={{ color: "var(--ink-3)" }}>
              Kein Bild
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-ghost cs-focus inline-flex h-9 cursor-pointer items-center rounded-md px-4 text-[13px] font-medium">
            {uploadLabel}
            <input
              type="file"
              className="sr-only"
              accept={
                kind === "sponsor"
                  ? "image/png,image/jpeg,image/svg+xml"
                  : "image/png,image/jpeg,image/webp"
              }
              onChange={onFile}
              disabled={busy}
              data-testid={`media-uploader-file-${kind}`}
            />
          </label>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            disabled={busy}
            data-testid={`media-uploader-pick-${kind}`}
            className="btn-ghost cs-focus inline-flex h-9 items-center rounded-md px-4 text-[13px] font-medium disabled:opacity-50"
          >
            Aus Bibliothek
          </button>
          {value && (
            <button
              type="button"
              className="cs-focus text-[12px]"
              style={{ color: "var(--ink-3)" }}
              onClick={() => onChange(null)}
            >
              Entfernen
            </button>
          )}
        </div>
      </div>
      {helper && (
        <div className="mt-2 text-[12px]" style={{ color: "var(--ink-3)" }}>
          {helper}
        </div>
      )}
      {err && (
        <div className="mt-1 text-[12px]" style={{ color: "var(--accent)" }}>
          {err}
        </div>
      )}

      <MediaLibraryPicker
        open={pickerOpen}
        kind={kind}
        current={value}
        onClose={() => setPickerOpen(false)}
        onPick={(m) => onChange(m)}
      />
    </div>
  );
}
