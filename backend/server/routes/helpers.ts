import type { Response } from "express";
import type { ZodType } from "zod";
import { errorEnvelope } from "../middleware.ts";
import type { Db } from "../types.ts";

export function parseInput<T>(
  res: Response,
  schema: ZodType<T>,
  body: unknown,
): T | null {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    errorEnvelope(
      res,
      400,
      "bad_request",
      "Ungültige Eingabe.",
      parsed.error.flatten().fieldErrors,
    );
    return null;
  }
  return parsed.data;
}

export function loadRowOr404<T>(
  db: Db,
  res: Response,
  query: string,
  id: number,
  notFoundMessage: string,
): T | null {
  const row = db.prepare(query).get(id) as T | undefined;
  if (!row) {
    errorEnvelope(res, 404, "not_found", notFoundMessage);
    return null;
  }
  return row;
}

export function deleteArchivedRecord(
  db: Db,
  res: Response,
  table: "sponsors" | "vorstand",
  id: number,
  messages: { notFound: string; mustArchive: string },
): void {
  const row = db
    .prepare(`SELECT status FROM ${table} WHERE id = ?`)
    .get(id) as { status: string } | undefined;
  if (!row) {
    errorEnvelope(res, 404, "not_found", messages.notFound);
    return;
  }
  if (row.status !== "archived") {
    errorEnvelope(res, 409, "not_archived", messages.mustArchive);
    return;
  }
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  res.json({ ok: true });
}
