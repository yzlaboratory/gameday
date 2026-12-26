import { z } from "zod";
import { sanitizeNewsHtml } from "./sanitize.ts";
import type { Db } from "./types.ts";

export const BLOCK_KINDS = [
  "heading",
  "lead",
  "paragraph",
  "image",
  "quote",
  "callout",
] as const;

export const CALLOUT_TONES = ["primary", "accent", "warn"] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

export const blockSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("heading"),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string().max(240).default(""),
  }),
  z.object({
    kind: z.literal("lead"),
    text: z.string().max(600).default(""),
  }),
  z.object({
    kind: z.literal("paragraph"),
    text: z.string().max(4000).default(""),
  }),
  z.object({
    kind: z.literal("image"),
    mediaId: z.number().int().positive().nullable().default(null),
    caption: z.string().max(240).default(""),
    credit: z.string().max(120).default(""),
  }),
  z.object({
    kind: z.literal("quote"),
    text: z.string().max(1000).default(""),
    attr: z.string().max(120).default(""),
  }),
  z.object({
    kind: z.literal("callout"),
    tone: z.enum(["primary", "accent", "warn"]).default("primary"),
    text: z.string().max(800).default(""),
  }),
]);

export const blocksSchema = z.array(blockSchema).max(200);
export type NewsBlock = z.infer<typeof blockSchema>;

export type BlockInput = {
  kind?: string;
  level?: number;
  text?: string;
  attr?: string;
  tone?: string;
  mediaId?: number | null;
  caption?: string;
  credit?: string;
  srcHint?: string;
};

export interface BlockMedia {
  variants?: Record<string, string>;
}

export type MediaMap = Map<number, BlockMedia>;

function coerceText(value: unknown): string {
  if (typeof value === "string") return value;
  const type = typeof value;
  if (type === "number" || type === "boolean" || type === "bigint") {
    return String(value);
  }
  return "";
}

function esc(s: unknown): string {
  return coerceText(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function textToHtml(text: unknown): string {
  const trimmed = coerceText(text).trim();
  if (!trimmed) return "";
  return esc(trimmed).replace(/\r?\n/g, "<br>");
}

function headingTag(level: unknown): string {
  if (level === 1) return "h1";
  if (level === 3) return "h3";
  return "h2";
}

function calloutTone(tone: unknown): CalloutTone {
  return CALLOUT_TONES.includes(tone as CalloutTone)
    ? (tone as CalloutTone)
    : "primary";
}

function renderHeading(b: BlockInput): string {
  const lvl = headingTag(b.level);
  return `<${lvl}>${esc(b.text)}</${lvl}>`;
}

function renderQuote(b: BlockInput): string {
  const attr = b.attr ? `<cite>${esc(b.attr)}</cite>` : "";
  return `<blockquote>${textToHtml(b.text)}${attr}</blockquote>`;
}

function renderCallout(b: BlockInput): string {
  const tone = calloutTone(b.tone);
  return `<aside class="callout callout-${tone}">${textToHtml(b.text)}</aside>`;
}

function renderFigcaption(
  caption: string | undefined,
  credit: string | undefined,
): string {
  if (!caption && !credit) return "";
  const captionHtml = caption ? esc(caption) : "";
  const creditHtml = credit
    ? ` <span class="credit">${esc(credit)}</span>`
    : "";
  return `<figcaption>${captionHtml}${creditHtml}</figcaption>`;
}

function renderImage(b: BlockInput, mediaById: MediaMap): string {
  if (!b.mediaId) return "";
  const media = mediaById.get(b.mediaId);
  if (!media) return "";
  const v = media.variants || {};
  const src = v["1600w"] || v["800w"] || v["400w"] || v.fallbackJpg || "";
  if (!src) return "";
  const alt = b.caption || "";
  const figcaption = renderFigcaption(b.caption, b.credit);
  return `<figure><img src="${esc(src)}" alt="${esc(alt)}">${figcaption}</figure>`;
}

export function blockToHtml(
  b: BlockInput | null | undefined,
  mediaById: MediaMap = new Map(),
): string {
  switch (b?.kind) {
    case "heading":
      return renderHeading(b);
    case "lead":
      return `<p class="lead">${textToHtml(b.text)}</p>`;
    case "paragraph":
      return `<p>${textToHtml(b.text)}</p>`;
    case "quote":
      return renderQuote(b);
    case "callout":
      return renderCallout(b);
    case "image":
      return renderImage(b, mediaById);
    default:
      return "";
  }
}

export function compileBlocksToHtml(
  blocks: unknown,
  mediaById: MediaMap = new Map(),
): string {
  if (!Array.isArray(blocks)) return "";
  return sanitizeNewsHtml(
    (blocks as (BlockInput | null)[])
      .map((b) => blockToHtml(b, mediaById))
      .filter(Boolean)
      .join("\n"),
  );
}

const BLOCK_REGEX =
  /<(h1|h2|h3|p|blockquote|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>|<img\b([^>]*)\/?>/gi;
const SRC_ATTR_RE = /\bsrc\s*=\s*"([^"]*)"/;
const ALT_ATTR_RE = /\balt\s*=\s*"([^"]*)"/;
const LIST_ITEM_RE = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;

function parseImageBlock(attrs: string): BlockInput {
  const src = SRC_ATTR_RE.exec(attrs)?.[1] || "";
  const alt = ALT_ATTR_RE.exec(attrs)?.[1] || "";
  return {
    kind: "image",
    mediaId: null,
    caption: alt,
    credit: "",
    srcHint: src,
  };
}

function listPrefix(tag: string, index: number): string {
  return tag === "ol" ? `${index + 1}. ` : "• ";
}

function listToBlock(tag: string, inner: string): BlockInput | null {
  const items = [...inner.matchAll(LIST_ITEM_RE)].map(
    (mm, i) => `${listPrefix(tag, i)}${stripInline(mm[1])}`,
  );
  if (!items.length) return null;
  return { kind: "paragraph", text: items.join("\n") };
}

function headingLevel(tag: string): number {
  if (tag === "h1") return 1;
  if (tag === "h2") return 2;
  return 3;
}

function elementToBlocks(tag: string, inner: string): BlockInput[] {
  if (tag === "ul" || tag === "ol") {
    const block = listToBlock(tag, inner);
    return block ? [block] : [];
  }
  const text = stripInline(inner);
  if (!text.trim()) return [];
  if (tag === "h1" || tag === "h2" || tag === "h3") {
    return [{ kind: "heading", level: headingLevel(tag), text }];
  }
  if (tag === "blockquote") {
    return [{ kind: "quote", text, attr: "" }];
  }
  return [{ kind: "paragraph", text }];
}

export function htmlToBlocks(html: unknown): BlockInput[] {
  const s = coerceText(html).trim();
  if (!s) return [];

  const blocks: BlockInput[] = [];
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = BLOCK_REGEX.exec(s)) !== null) {
    matched = true;
    if (m[3] !== undefined) {
      blocks.push(parseImageBlock(m[3]));
      continue;
    }
    const tag = m[1].toLowerCase();
    blocks.push(...elementToBlocks(tag, m[2] ?? ""));
  }

  if (!matched) {
    return [{ kind: "paragraph", text: stripInline(s) }];
  }
  return blocks;
}

function stripHtmlTags(value: string): string {
  let out = "";
  let index = 0;
  while (index < value.length) {
    const start = value.indexOf("<", index);
    if (start === -1) {
      out += value.slice(index);
      break;
    }
    const end = value.indexOf(">", start + 1);
    if (end === -1) {
      out += value.slice(index);
      break;
    }
    if (end > start + 1) {
      out += value.slice(index, start);
      index = end + 1;
      continue;
    }
    out += value.slice(index, start + 1);
    index = start + 1;
  }
  return out;
}

function stripInline(html: unknown): string {
  const withBreaks = coerceText(html)
    .replace(/<br\s*\/?>(\s*)/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n");
  return stripHtmlTags(withBreaks)
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function backfillNewsBlocks(db: Db): number {
  const rows = db
    .prepare("SELECT id, long_html FROM news WHERE blocks_json IS NULL")
    .all() as { id: number; long_html: string | null }[];
  if (!rows.length) return 0;
  const update = db.prepare("UPDATE news SET blocks_json = ? WHERE id = ?");
  const tx = db.transaction((batch: { id: number; long_html: string | null }[]) => {
    for (const r of batch) {
      const blocks = htmlToBlocks(r.long_html || "");
      update.run(JSON.stringify(blocks), r.id);
    }
  });
  tx(rows);
  return rows.length;
}
