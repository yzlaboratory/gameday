import express, { type Router } from "express";
import { z } from "zod";
import slug from "slug";
import { errorEnvelope, requireAuth, requireCsrf } from "../middleware.ts";
import { recordNewsPublished } from "../metrics.ts";
import {
  blocksSchema,
  compileBlocksToHtml,
  type BlockInput,
} from "../news-blocks.ts";
import type { Db, NewsRow, PublicMedia } from "../types.ts";

const STATUSES = new Set([
  "draft",
  "scheduled",
  "published",
  "withdrawn",
  "deleted",
]);

function parseBlocks(raw: string | null): BlockInput[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BlockInput[]) : [];
  } catch {
    return [];
  }
}

function toPublic(row: NewsRow, mediaMap: Map<number, PublicMedia>) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tag: row.tag,
    short: row.short,
    longHtml: row.long_html,
    blocks: parseBlocks(row.blocks_json),
    status: row.status,
    publishAt: row.publish_at,
    hero: row.hero_media_id
      ? mediaMap.get(row.hero_media_id) || null
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function collectMediaIds(blocks: unknown[]): number[] {
  const ids: number[] = [];
  for (const block of blocks) {
    const b = block as BlockInput | null | undefined;
    if (b?.kind === "image" && typeof b.mediaId === "number") {
      ids.push(b.mediaId);
    }
  }
  return ids;
}

function loadMediaMap(db: Db, ids: number[]): Map<number, PublicMedia> {
  if (!ids.length) return new Map();
  const placeholders = ids.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT id, variants_json, mime_type, original_filename
       FROM media WHERE id IN (${placeholders})`,
    )
    .all(...ids) as {
    id: number;
    variants_json: string;
    mime_type: string;
    original_filename: string | null;
  }[];
  return new Map(
    rows.map((r) => [
      r.id,
      {
        id: r.id,
        variants: JSON.parse(r.variants_json) as Record<string, string>,
        mimeType: r.mime_type,
        filename: r.original_filename ?? null,
      },
    ]),
  );
}

export function listPublicNews(db: Db) {
  const rows = db
    .prepare(
      "SELECT * FROM news WHERE status = 'published' AND (publish_at IS NULL OR publish_at <= ?) ORDER BY COALESCE(publish_at, created_at) DESC",
    )
    .all(new Date().toISOString()) as NewsRow[];
  const mediaMap = loadMediaMap(
    db,
    rows
      .filter((r) => r.hero_media_id)
      .map((r) => r.hero_media_id as number),
  );
  return rows.map((r) => toPublic(r, mediaMap));
}

export function findPublicNews(db: Db, slug: string) {
  const row = db
    .prepare(
      "SELECT * FROM news WHERE slug = ? AND status = 'published' AND (publish_at IS NULL OR publish_at <= ?)",
    )
    .get(slug, new Date().toISOString()) as NewsRow | undefined;
  if (!row) return null;
  const mediaMap = loadMediaMap(
    db,
    row.hero_media_id ? [row.hero_media_id] : [],
  );
  return toPublic(row, mediaMap);
}

export default function newsRoutes(db: Db): Router {
  const router = express.Router();

  const createSchema = z.object({
    title: z.string().min(1).max(240),
    tag: z.string().min(1).max(80),
    short: z.string().min(1).max(600),
    blocks: blocksSchema.default([]),
    slug: z.string().min(1).max(160).optional(),
    heroMediaId: z.number().int().nullable().optional(),
    status: z.enum(["draft", "scheduled", "published", "withdrawn"]),
    publishAt: z.iso.datetime().nullable().optional(),
  });

  const patchSchema = z.object({
    title: z.string().min(1).max(240).optional(),
    tag: z.string().min(1).max(80).optional(),
    short: z.string().min(1).max(600).optional(),
    blocks: blocksSchema.optional(),
    slug: z.string().min(1).max(160).optional(),
    heroMediaId: z.number().int().nullable().optional(),
    status: z.enum(["draft", "scheduled", "published", "withdrawn"]).optional(),
    publishAt: z.iso.datetime().nullable().optional(),
  });

  function compileFromBlocks(blocks: unknown[]): string {
    const ids = collectMediaIds(blocks);
    const mediaMap = loadMediaMap(db, ids);
    return compileBlocksToHtml(blocks, mediaMap);
  }

  function uniqueSlug(base: string, excludeId?: number): string {
    let candidate = base;
    let i = 2;
    for (;;) {
      const row = db
        .prepare("SELECT id FROM news WHERE slug = ?")
        .get(candidate) as { id: number } | undefined;
      if (!row || row.id === excludeId) return candidate;
      candidate = `${base}-${i}`;
      i += 1;
    }
  }

  router.get("/", requireAuth, (req, res) => {
    const status =
      typeof req.query.status === "string" ? req.query.status : null;
    const filteredStatus = status && STATUSES.has(status) ? status : null;
    const where = filteredStatus
      ? "WHERE status = ?"
      : "WHERE status != 'deleted'";
    const rows = (
      filteredStatus
        ? db
            .prepare(
              `SELECT * FROM news ${where} ORDER BY COALESCE(publish_at, created_at) DESC`,
            )
            .all(filteredStatus)
        : db
            .prepare(
              `SELECT * FROM news ${where} ORDER BY COALESCE(publish_at, created_at) DESC`,
            )
            .all()
    ) as NewsRow[];
    const mediaIds = rows
      .filter((r) => r.hero_media_id)
      .map((r) => r.hero_media_id as number);
    const mediaMap = loadMediaMap(db, mediaIds);
    res.json(rows.map((r) => toPublic(r, mediaMap)));
  });

  router.get("/public", (_req, res) => {
    res.json(listPublicNews(db));
  });

  router.get("/public/:slug", (req, res) => {
    const item = findPublicNews(db, req.params.slug);
    if (!item) {
      errorEnvelope(res, 404, "not_found", "Beitrag nicht gefunden.");
      return;
    }
    res.json(item);
  });

  router.post("/", requireAuth, requireCsrf, (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(
        res,
        400,
        "bad_request",
        "Ungültige Eingabe.",
        z.flattenError(parsed.error).fieldErrors,
      );
      return;
    }
    const data = parsed.data;
    const baseSlug = slug(data.slug || data.title, { lower: true });
    if (!baseSlug) {
      errorEnvelope(res, 400, "bad_request", "Titel darf nicht leer sein.");
      return;
    }
    const finalSlug = uniqueSlug(baseSlug);
    const now = new Date().toISOString();
    const publishAt =
      data.status === "scheduled" || data.status === "published"
        ? (data.publishAt ?? now)
        : null;
    const longHtml = compileFromBlocks(data.blocks);
    const info = db
      .prepare(
        `INSERT INTO news (slug, title, tag, short, long_html, blocks_json, hero_media_id, status, publish_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        finalSlug,
        data.title,
        data.tag,
        data.short,
        longHtml,
        JSON.stringify(data.blocks),
        data.heroMediaId ?? null,
        data.status,
        publishAt,
        now,
        now,
      );
    const row = db
      .prepare("SELECT * FROM news WHERE id = ?")
      .get(info.lastInsertRowid) as NewsRow;
    const mediaMap = loadMediaMap(
      db,
      row.hero_media_id ? [row.hero_media_id] : [],
    );
    if (data.status === "published") {
      recordNewsPublished();
    }
    res.status(201).json(toPublic(row, mediaMap));
  });

  router.patch("/:id", requireAuth, requireCsrf, (req, res) => {
    const id = Number(req.params.id);
    const row = db
      .prepare("SELECT * FROM news WHERE id = ?")
      .get(id) as NewsRow | undefined;
    if (!row) {
      errorEnvelope(res, 404, "not_found", "Beitrag nicht gefunden.");
      return;
    }
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(
        res,
        400,
        "bad_request",
        "Ungültige Eingabe.",
        z.flattenError(parsed.error).fieldErrors,
      );
      return;
    }
    const d = parsed.data;
    const nextTitle = d.title ?? row.title;
    const nextStatus = d.status ?? row.status;
    const nextSlug = d.slug
      ? uniqueSlug(slug(d.slug, { lower: true }), id)
      : row.slug;
    const nextPublishAt = (() => {
      if ("publishAt" in d) return d.publishAt ?? null;
      return row.publish_at;
    })();
    const hasBlocks = d.blocks !== undefined;
    const nextBlocks: unknown[] = d.blocks ?? parseBlocks(row.blocks_json);
    const nextBlocksJson = hasBlocks
      ? JSON.stringify(d.blocks)
      : row.blocks_json;
    const nextLongHtml = hasBlocks
      ? compileFromBlocks(nextBlocks)
      : row.long_html;
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE news SET
         slug = ?, title = ?, tag = ?, short = ?, long_html = ?, blocks_json = ?, hero_media_id = ?,
         status = ?, publish_at = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      nextSlug,
      nextTitle,
      d.tag ?? row.tag,
      d.short ?? row.short,
      nextLongHtml,
      nextBlocksJson,
      d.heroMediaId !== undefined ? d.heroMediaId : row.hero_media_id,
      nextStatus,
      nextPublishAt,
      now,
      id,
    );
    if (nextStatus === "published" && row.status !== "published") {
      recordNewsPublished();
    }
    const updated = db
      .prepare("SELECT * FROM news WHERE id = ?")
      .get(id) as NewsRow;
    const mediaMap = loadMediaMap(
      db,
      updated.hero_media_id ? [updated.hero_media_id] : [],
    );
    res.json(toPublic(updated, mediaMap));
  });

  router.delete("/:id", requireAuth, requireCsrf, (req, res) => {
    const id = Number(req.params.id);
    const row = db
      .prepare("SELECT status FROM news WHERE id = ?")
      .get(id) as { status: string } | undefined;
    if (!row) {
      errorEnvelope(res, 404, "not_found", "Beitrag nicht gefunden.");
      return;
    }
    if (row.status === "deleted") {
      db.prepare("DELETE FROM news WHERE id = ?").run(id);
      res.json({ ok: true, hard: true });
      return;
    }
    db.prepare(
      "UPDATE news SET status = 'deleted', updated_at = ? WHERE id = ?",
    ).run(new Date().toISOString(), id);
    res.json({ ok: true, hard: false });
  });

  return router;
}

export function runPublishTick(db: Db): void {
  const now = new Date().toISOString();
  const info = db
    .prepare(
      "UPDATE news SET status = 'published' WHERE status = 'scheduled' AND publish_at <= ?",
    )
    .run(now);
  if (info.changes > 0) {
    recordNewsPublished(info.changes);
  }
}
