import { useEffect, useRef } from "react";
import type { NewsBlock, Media } from "../../types";
import MediaUploader from "../../components/MediaUploader";
import * as Icons from "../../ui/Icons";

interface Props {
  block: NewsBlock;
  onUpdate: (patch: Partial<NewsBlock>) => void;
  mediaForId?: Media | null;
  onPickMedia?: (m: Media | null) => void;
}

function AutoGrow({
  value,
  onChange,
  className,
  placeholder,
  style,
  minRows = 1,
  dataTestid,
  label,
}: Readonly<{
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  style?: React.CSSProperties;
  minRows?: number;
  dataTestid?: string;
  label: string;
}>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full resize-none bg-transparent outline-none ${className ?? ""}`}
      placeholder={placeholder}
      style={style}
      data-testid={dataTestid}
    />
  );
}

function headingSizeClass(level: number): string {
  if (level === 1) return "text-[34px]";
  if (level === 2) return "text-[26px]";
  return "text-[20px]";
}

function calloutToneVar(
  tone: Extract<NewsBlock, { kind: "callout" }>["tone"],
): string {
  if (tone === "accent") return "var(--accent)";
  if (tone === "warn") return "var(--warn)";
  return "var(--primary)";
}

export default function BlockBody({
  block,
  onUpdate,
  mediaForId,
  onPickMedia,
}: Readonly<Props>) {
  switch (block.kind) {
    case "heading":
      return (
        <AutoGrow
          value={block.text}
          onChange={(v) => onUpdate({ text: v })}
          placeholder={`Überschrift H${block.level}…`}
          className={`font-display leading-tight ${headingSizeClass(block.level)}`}
          style={{ letterSpacing: "-0.015em" }}
          dataTestid="block-heading"
          label="Überschrift"
        />
      );
    case "lead":
      return (
        <AutoGrow
          value={block.text}
          onChange={(v) => onUpdate({ text: v })}
          minRows={2}
          placeholder="Einleitungstext…"
          className="text-[17px] leading-[1.5]"
          style={{ color: "var(--ink-2)" }}
          dataTestid="block-lead"
          label="Einleitung"
        />
      );
    case "paragraph":
      return (
        <AutoGrow
          value={block.text}
          onChange={(v) => onUpdate({ text: v })}
          minRows={2}
          placeholder="Absatz…"
          className="text-[15px] leading-[1.65]"
          dataTestid="block-paragraph"
          label="Absatz"
        />
      );
    case "quote":
      return (
        <div
          className="py-1 pl-5"
          style={{ borderLeft: "3px solid var(--accent)" }}
        >
          <AutoGrow
            value={block.text}
            onChange={(v) => onUpdate({ text: v })}
            minRows={2}
            placeholder="Zitat…"
            className="font-display text-[22px] italic leading-[1.35]"
            dataTestid="block-quote-text"
            label="Zitat"
          />
          <input
            value={block.attr}
            aria-label="Attribution"
            onChange={(e) => onUpdate({ attr: e.target.value })}
            placeholder="Attribution (Name)…"
            className="mt-2 w-full bg-transparent font-mono text-[12px] outline-none"
            style={{ color: "var(--ink-3)" }}
            data-testid="block-quote-attr"
          />
        </div>
      );
    case "callout": {
      const toneVar = calloutToneVar(block.tone);
      return (
        <div
          className="flex items-start gap-3 rounded-md p-4"
          style={{
            background: `color-mix(in oklab, ${toneVar} 10%, transparent)`,
            border: `1px solid ${toneVar}`,
          }}
        >
          <div
            className="w-1 shrink-0 self-stretch rounded-full"
            style={{ background: toneVar }}
          />
          <AutoGrow
            value={block.text}
            onChange={(v) => onUpdate({ text: v })}
            placeholder="Hinweis…"
            className="flex-1 text-[13.5px] font-medium"
            dataTestid="block-callout"
            label="Hinweis"
          />
        </div>
      );
    }
    case "image": {
      const preview =
        mediaForId?.variants["800w"] ||
        mediaForId?.variants["400w"] ||
        block.srcHint ||
        "";
      return (
        <div>
          {preview ? (
            <div
              className="overflow-hidden rounded-md"
              style={{ border: "1px solid var(--rule-2)" }}
            >
              <img src={preview} alt={block.caption} className="block w-full" />
            </div>
          ) : (
            <div
              className="flex aspect-[16/9] items-center justify-center rounded-md"
              style={{
                border: "1px dashed var(--rule-2)",
                background:
                  "repeating-linear-gradient(-45deg, var(--paper-2), var(--paper-2) 6px, var(--paper) 6px, var(--paper) 12px)",
              }}
            >
              <div className="text-center">
                <Icons.Image size={22} stroke="var(--primary-2)" />
                <div
                  className="mt-2 text-[12px] font-medium"
                  style={{ color: "var(--primary-2)" }}
                >
                  Bild aus Mediathek wählen
                </div>
              </div>
            </div>
          )}
          <div className="mt-3">
            <MediaUploader
              kind="news"
              value={mediaForId ?? null}
              onChange={(m) => onPickMedia?.(m)}
              label=""
            />
          </div>
          <input
            value={block.caption}
            aria-label="Bildunterschrift"
            onChange={(e) => onUpdate({ caption: e.target.value })}
            placeholder="Bildunterschrift…"
            className="mt-2 w-full bg-transparent text-[12.5px] italic outline-none"
            style={{ color: "var(--ink-2)" }}
            data-testid="block-image-caption"
          />
          <input
            value={block.credit}
            aria-label="Bildnachweis"
            onChange={(e) => onUpdate({ credit: e.target.value })}
            placeholder="Bildnachweis…"
            className="mt-1 w-full bg-transparent font-mono text-[11px] outline-none"
            style={{ color: "var(--ink-3)" }}
            data-testid="block-image-credit"
          />
        </div>
      );
    }
    default:
      return null;
  }
}
