import { logger } from "../logger.ts";
import express, { type Router } from "express";
import multer from "multer";
import sharp from "sharp";
import crypto from "node:crypto";
import { errorEnvelope, requireAuth, requireCsrf } from "../middleware.ts";
import { recordMediaUpload } from "../metrics.ts";
import {
  deleteMediaObjectDir,
  writeMediaObject,
} from "../media-store.ts";
import { sanitizeSvg } from "../sanitize.ts";
import type { Db, MediaRow } from "../types.ts";

interface VariantSpec {
  key: string;
  width: number;
}

const NEWS_VARIANTS: VariantSpec[] = [
  { key: "400w", width: 400 },
  { key: "800w", width: 800 },
  { key: "1600w", width: 1600 },
];
const SPONSOR_VARIANTS: VariantSpec[] = [
  { key: "200w", width: 200 },
  { key: "400w", width: 400 },
];
const VORSTAND_VARIANTS: VariantSpec[] = [
  { key: "160w", width: 160 },
  { key: "320w", width: 320 },
  { key: "640w", width: 640 },
];

const KINDS = ["news", "sponsor", "vorstand"] as const;
type MediaKind = (typeof KINDS)[number];

const MAX_SIZE: Record<MediaKind, number> = {
  news: 10 * 1024 * 1024,
  sponsor: 2 * 1024 * 1024,
  vorstand: 5 * 1024 * 1024,
};
const UPLOAD_LIMIT_BYTES = Math.max(...Object.values(MAX_SIZE));

const ALLOWED_MIMES: Record<MediaKind, string[]> = {
  news: ["image/png", "image/jpeg", "image/webp"],
  sponsor: ["image/png", "image/jpeg", "image/svg+xml"],
  vorstand: ["image/png", "image/jpeg", "image/webp"],
};

const KIND_DIRS: Record<MediaKind, string> = {
  news: "news",
  sponsor: "sponsors",
  vorstand: "vorstand",
};

function isMediaKind(value: unknown): value is MediaKind {
  return typeof value === "string" && (KINDS as readonly string[]).includes(value);
}

function variantsFor(kind: MediaKind): VariantSpec[] {
  if (kind === "news") return NEWS_VARIANTS;
  if (kind === "sponsor") return SPONSOR_VARIANTS;
  return VORSTAND_VARIANTS;
}

function rowToMedia(row: MediaRow) {
  return {
    id: row.id,
    kind: row.kind,
    variants: JSON.parse(row.variants_json) as Record<string, string>,
    mimeType: row.mime_type,
    filename: row.original_filename ?? null,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by_email ?? null,
  };
}

function findReferrers(db: Db, id: number) {
  const news = (
    db
      .prepare("SELECT id, title FROM news WHERE hero_media_id = ?")
      .all(id) as { id: number; title: string }[]
  ).map((r) => ({ kind: "news", id: r.id, label: r.title }));
  const sponsors = (
    db
      .prepare("SELECT id, name FROM sponsors WHERE logo_media_id = ?")
      .all(id) as { id: number; name: string }[]
  ).map((r) => ({ kind: "sponsor", id: r.id, label: r.name }));
  const vorstand = (
    db
      .prepare("SELECT id, name FROM vorstand WHERE portrait_media_id = ?")
      .all(id) as { id: number; name: string }[]
  ).map((r) => ({ kind: "vorstand", id: r.id, label: r.name }));
  return [...news, ...sponsors, ...vorstand];
}

export default function mediaRoutes(db: Db): Router {
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: UPLOAD_LIMIT_BYTES, files: 1 },
  });

  const listStmt = db.prepare(
    `SELECT m.id, m.kind, m.variants_json, m.mime_type, m.original_filename, m.uploaded_at,
            a.email AS uploaded_by_email
     FROM media m
     LEFT JOIN admins a ON a.id = m.uploaded_by
     ORDER BY m.uploaded_at DESC, m.id DESC`,
  );
  const listByKindStmt = db.prepare(
    `SELECT m.id, m.kind, m.variants_json, m.mime_type, m.original_filename, m.uploaded_at,
            a.email AS uploaded_by_email
     FROM media m
     LEFT JOIN admins a ON a.id = m.uploaded_by
     WHERE m.kind = ?
     ORDER BY m.uploaded_at DESC, m.id DESC`,
  );
  const getStmt = db.prepare(
    `SELECT m.id, m.kind, m.variants_json, m.mime_type, m.original_filename, m.uploaded_at, m.original_path,
            a.email AS uploaded_by_email
     FROM media m
     LEFT JOIN admins a ON a.id = m.uploaded_by
     WHERE m.id = ?`,
  );

  router.get("/", requireAuth, (req, res) => {
    const kind = typeof req.query.kind === "string" ? req.query.kind : null;
    if (kind && !isMediaKind(kind)) {
      errorEnvelope(res, 400, "bad_request", "Unbekannter Medientyp.");
      return;
    }
    const rows = (kind ? listByKindStmt.all(kind) : listStmt.all()) as MediaRow[];
    res.json(rows.map(rowToMedia));
  });

  router.post(
    "/",
    requireAuth,
    requireCsrf,
    upload.single("file"),
    async (req, res) => {
      const rawKind: unknown = req.body?.kind;
      const kind = typeof rawKind === "string" ? rawKind.trim() : "";
      if (!isMediaKind(kind)) {
        errorEnvelope(res, 400, "bad_request", "Unbekannter Medientyp.");
        return;
      }
      const file = req.file;
      if (!file) {
        errorEnvelope(res, 400, "bad_request", "Keine Datei hochgeladen.");
        return;
      }
      if (file.size > MAX_SIZE[kind]) {
        errorEnvelope(
          res,
          413,
          "too_large",
          "Datei überschreitet die Größenbeschränkung.",
        );
        return;
      }
      if (!ALLOWED_MIMES[kind].includes(file.mimetype)) {
        errorEnvelope(res, 415, "unsupported_type", "Dateityp nicht erlaubt.");
        return;
      }

      const uuid = crypto.randomUUID();
      const dirKey = `${KIND_DIRS[kind]}/${uuid}`;

      const variantsJson: Record<string, string> = {};
      let originalPath: string;

      if (file.mimetype === "image/svg+xml") {
        const sanitized = sanitizeSvg(file.buffer.toString("utf8"));
        const key = `${dirKey}/original.svg`;
        originalPath = await writeMediaObject(
          key,
          Buffer.from(sanitized),
          "image/svg+xml",
        );
        variantsJson.svg = `/media/${key}`;
      } else {
        const ext = "webp";
        const img = sharp(file.buffer, { failOn: "error" });
        const meta = await img.metadata();
        const makeVariant = async (variant: VariantSpec) => {
          const key = `${dirKey}/${variant.key}.webp`;
          const output = await sharp(file.buffer)
            .resize({ width: variant.width, withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
          await writeMediaObject(key, output, "image/webp");
          variantsJson[variant.key] = `/media/${key}`;
        };
        await Promise.all(variantsFor(kind).map(makeVariant));
        if (kind === "news") {
          const fallbackKey = `${dirKey}/fallback.jpg`;
          const fallback = await sharp(file.buffer)
            .resize({
              width: Math.min(meta.width || 1600, 1600),
              withoutEnlargement: true,
            })
            .jpeg({ quality: 82 })
            .toBuffer();
          await writeMediaObject(fallbackKey, fallback, "image/jpeg");
          variantsJson.fallbackJpg = `/media/${fallbackKey}`;
        }
        const original = await sharp(file.buffer)
          .webp({ quality: 90 })
          .toBuffer();
        originalPath = await writeMediaObject(
          `${dirKey}/original.${ext}`,
          original,
          "image/webp",
        );
      }

      const now = new Date().toISOString();
      const filename = file.originalname || null;
      const info = db
        .prepare(
          `INSERT INTO media (kind, original_path, variants_json, mime_type, original_filename, uploaded_at, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          kind,
          originalPath,
          JSON.stringify(variantsJson),
          file.mimetype,
          filename,
          now,
          req.admin!.id,
        );
      recordMediaUpload(kind);
      res.status(201).json({
        id: info.lastInsertRowid,
        kind,
        variants: variantsJson,
        mimeType: file.mimetype,
        filename,
        uploadedAt: now,
        uploadedBy: req.admin!.email,
      });
    },
  );

  router.get("/:id", requireAuth, (req, res) => {
    const row = getStmt.get(Number(req.params.id)) as MediaRow | undefined;
    if (!row) {
      errorEnvelope(res, 404, "not_found", "Medium nicht gefunden.");
      return;
    }
    res.json(rowToMedia(row));
  });

  router.delete("/:id", requireAuth, requireCsrf, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      errorEnvelope(res, 400, "bad_request", "Ungültige ID.");
      return;
    }
    const row = getStmt.get(id) as MediaRow | undefined;
    if (!row) {
      errorEnvelope(res, 404, "not_found", "Medium nicht gefunden.");
      return;
    }

    const refs = findReferrers(db, id);
    if (refs.length) {
      res.status(409).json({
        code: "in_use",
        message: "Medium ist noch verknüpft und kann nicht gelöscht werden.",
        references: refs,
      });
      return;
    }

    db.prepare("DELETE FROM media WHERE id = ?").run(id);
    try {
      await deleteMediaObjectDir(row.original_path || "");
    } catch (err) {
      logger.error({ err }, "media file cleanup failed");
    }
    res.status(204).end();
  });

  return router;
}
