
import { z } from "zod";
import { sanitizeNewsHtml } from "./sanitize.mjs";

export const BLOCK_KINDS = [
  "heading",
  "lead",
  "paragraph",
  "image",
  "quote",
  "callout",
];

export const CALLOUT_TONES = ["primary", "accent", "warn"];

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

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function textToHtml(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) return "";
  return esc(trimmed).replace(/\r?\n/g, "<br>");
}

export function blockToHtml(b, mediaById = new Map()) {
  switch (b?.kind) {
    case "heading": {
      const lvl = b.level === 1 ? "h1" : b.level === 3 ? "h3" : "h2";
      return `<${lvl}>${esc(b.text)}</${lvl}>`;
    }
    case "lead":
      return `<p class="lead">${textToHtml(b.text)}</p>`;
    case "paragraph":
      return `<p>${textToHtml(b.text)}</p>`;
    case "quote": {
      const attr = b.attr
        ? `<cite>${esc(b.attr)}</cite>`
        : "";
      return `<blockquote>${textToHtml(b.text)}${attr}</blockquote>`;
    }
    case "callout": {
      const tone = CALLOUT_TONES.includes(b.tone) ? b.tone : "primary";
      return `<aside class="callout callout-${tone}">${textToHtml(b.text)}</aside>`;
    }
    case "image": {
      if (!b.mediaId) return "";
      const media = mediaById.get(b.mediaId);
      if (!media) return "";
      const v = media.variants || {};
      const src = v["1600w"] || v["800w"] || v["400w"] || v.fallbackJpg || "";
      if (!src) return "";
      const alt = b.caption || "";
      const figcaption = b.caption || b.credit
        ? `<figcaption>${b.caption ? esc(b.caption) : ""}${
            b.credit ? ` <span class="credit">${esc(b.credit)}</span>` : ""
          }</figcaption>`
        : "";
      return `<figure><img src="${esc(src)}" alt="${esc(alt)}">${figcaption}</figure>`;
    }
    default:
      return "";
  }
}

export function compileBlocksToHtml(blocks, mediaById = new Map()) {
  if (!Array.isArray(blocks)) return "";
  return sanitizeNewsHtml(
    blocks.map((b) => blockToHtml(b, mediaById)).filter(Boolean).join("\n"),
  );
}

export function htmlToBlocks(html) {
  const s = String(html ?? "").trim();
  if (!s) return [];

  const blocks = [];
  const blockRegex =
    /<(h1|h2|h3|p|blockquote|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>|<img\b([^>]*)\/?>/gi;
  let m;
  let matched = false;
  while ((m = blockRegex.exec(s)) !== null) {
    matched = true;
    if (m[3] !== undefined) {
      const attrs = m[3];
      const src = (attrs.match(/\bsrc\s*=\s*"([^"]*)"/) || [])[1] || "";
      const alt = (attrs.match(/\balt\s*=\s*"([^"]*)"/) || [])[1] || "";
      blocks.push({
        kind: "image",
        mediaId: null,
        caption: alt,
        credit: "",
        srcHint: src,
      });
      continue;
    }
    const tag = m[1].toLowerCase();
    const inner = m[2] ?? "";
    if (tag === "ul" || tag === "ol") {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(
        (mm, i) =>
          `${tag === "ol" ? `${i + 1}. ` : "• "}${stripInline(mm[1])}`,
      );
      if (items.length)
        blocks.push({ kind: "paragraph", text: items.join("\n") });
      continue;
    }
    const text = stripInline(inner);
    if (!text.trim()) continue;
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      const level = tag === "h1" ? 1 : tag === "h2" ? 2 : 3;
      blocks.push({ kind: "heading", level, text });
      continue;
    }
    if (tag === "blockquote") {
      blocks.push({ kind: "quote", text, attr: "" });
      continue;
    }
    if (tag === "p") {
      blocks.push({ kind: "paragraph", text });
      continue;
    }
  }

  if (!matched) {
    return [{ kind: "paragraph", text: stripInline(s) }];
  }
  return blocks;
}

function stripInline(html) {
  return String(html ?? "")
    .replace(/<br\s*\/?>(\s*)/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function backfillNewsBlocks(db) {
  const rows = db
    .prepare(
      "SELECT id, long_html FROM news WHERE blocks_json IS NULL",
    )
    .all();
  if (!rows.length) return 0;
  const update = db.prepare("UPDATE news SET blocks_json = ? WHERE id = ?");
  const tx = db.transaction((batch) => {
    for (const r of batch) {
      const blocks = htmlToBlocks(r.long_html || "");
      update.run(JSON.stringify(blocks), r.id);
    }
  });
  tx(rows);
  return rows.length;
}
