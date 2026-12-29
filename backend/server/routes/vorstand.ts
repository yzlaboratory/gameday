import express, { type Router } from "express";
import { z } from "zod";
import { errorEnvelope, requireAuth, requireCsrf } from "../middleware.ts";
import type { Db, PublicMedia, VorstandRow } from "../types.ts";
import {
  deleteArchivedRecord,
  loadRowOr404,
  parseInput,
} from "./helpers.ts";

function toPublic(row: VorstandRow, media: PublicMedia | null) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    email: row.email,
    phone: row.phone,
    notes: row.notes,
    status: row.status,
    displayOrder: row.display_order,
    portrait: media,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function loadPortrait(db: Db, id: number | null): PublicMedia | null {
  if (!id) return null;
  const row = db
    .prepare(
      "SELECT variants_json, mime_type, original_filename FROM media WHERE id = ?",
    )
    .get(id) as
    | {
        variants_json: string;
        mime_type: string;
        original_filename: string | null;
      }
    | undefined;
  if (!row) return null;
  return {
    id,
    variants: JSON.parse(row.variants_json) as Record<string, string>,
    mimeType: row.mime_type,
    filename: row.original_filename ?? null,
  };
}

export function listPublicVorstand(db: Db) {
  const rows = db
    .prepare(
      "SELECT * FROM vorstand WHERE status = 'active' ORDER BY display_order, id",
    )
    .all() as VorstandRow[];
  return rows.map((r) => toPublic(r, loadPortrait(db, r.portrait_media_id)));
}

export default function vorstandRoutes(db: Db): Router {
  const router = express.Router();

  const schema = z.object({
    name: z.string().min(1).max(120),
    role: z.string().min(1).max(120),
    email: z.email().nullable().optional(),
    phone: z.string().max(50).nullable().optional(),
    portraitMediaId: z.number().int().nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
  });

  router.get("/", requireAuth, (_req, res) => {
    const rows = db
      .prepare("SELECT * FROM vorstand ORDER BY display_order, id")
      .all() as VorstandRow[];
    res.json(
      rows.map((r) => toPublic(r, loadPortrait(db, r.portrait_media_id))),
    );
  });

  router.get("/public", (_req, res) => {
    res.json(listPublicVorstand(db));
  });

  router.post("/", requireAuth, requireCsrf, (req, res) => {
    const d = parseInput(res, schema, req.body);
    if (!d) return;
    const maxOrder = db
      .prepare("SELECT MAX(display_order) AS m FROM vorstand")
      .get() as { m: number | null } | undefined;
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO vorstand (
           name, role, email, phone, portrait_media_id, notes, status,
           display_order, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        d.name,
        d.role,
        d.email ?? null,
        d.phone ?? null,
        d.portraitMediaId ?? null,
        d.notes ?? null,
        "active",
        (maxOrder?.m ?? 0) + 1,
        now,
        now,
      );
    const row = db
      .prepare("SELECT * FROM vorstand WHERE id = ?")
      .get(info.lastInsertRowid) as VorstandRow;
    res
      .status(201)
      .json(toPublic(row, loadPortrait(db, row.portrait_media_id)));
  });

  router.patch("/:id", requireAuth, requireCsrf, (req, res) => {
    const id = Number(req.params.id);
    const row = loadRowOr404<VorstandRow>(
      db,
      res,
      "SELECT * FROM vorstand WHERE id = ?",
      id,
      "Mitglied nicht gefunden.",
    );
    if (!row) return;
    const d = parseInput(res, schema.partial(), req.body);
    if (!d) return;
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE vorstand SET
         name = ?, role = ?, email = ?, phone = ?,
         portrait_media_id = ?, notes = ?, status = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      d.name ?? row.name,
      d.role ?? row.role,
      "email" in d ? (d.email ?? null) : row.email,
      "phone" in d ? (d.phone ?? null) : row.phone,
      "portraitMediaId" in d
        ? (d.portraitMediaId ?? null)
        : row.portrait_media_id,
      "notes" in d ? (d.notes ?? null) : row.notes,
      "active",
      now,
      id,
    );
    const updated = db
      .prepare("SELECT * FROM vorstand WHERE id = ?")
      .get(id) as VorstandRow;
    res.json(toPublic(updated, loadPortrait(db, updated.portrait_media_id)));
  });

  router.delete("/:id", requireAuth, requireCsrf, (req, res) => {
    deleteArchivedRecord(db, res, "vorstand", Number(req.params.id), {
      notFound: "Mitglied nicht gefunden.",
      mustArchive: "Mitglied muss erst archiviert werden.",
    });
  });

  const reorderSchema = z.object({
    orderedIds: z.array(z.number().int()).min(1),
  });

  router.post("/reorder", requireAuth, requireCsrf, (req, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Reihenfolge.");
      return;
    }
    const stmt = db.prepare(
      "UPDATE vorstand SET display_order = ?, updated_at = ? WHERE id = ?",
    );
    const now = new Date().toISOString();
    const tx = db.transaction((ids: number[]) => {
      ids.forEach((id, idx) => stmt.run(idx + 1, now, id));
    });
    tx(parsed.data.orderedIds);
    const rows = db
      .prepare("SELECT * FROM vorstand ORDER BY display_order, id")
      .all() as VorstandRow[];
    res.json(
      rows.map((r) => toPublic(r, loadPortrait(db, r.portrait_media_id))),
    );
  });

  return router;
}
