import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import authRoutes from "../../server/routes/auth.ts";
import vorstandRoutes from "../../server/routes/vorstand.ts";
import { sessionMiddleware } from "../../server/middleware.ts";
import { hashPassword, createSession } from "../../server/auth.ts";
import request from "supertest";

function app(db: any) {
  const a = express();
  a.use(express.json());
  a.use(cookieParser());
  a.use(sessionMiddleware(db));
  a.use("/api/auth", authRoutes(db));
  a.use("/api/vorstand", vorstandRoutes(db));
  return a;
}

function bootstrap() {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  const schemaDir = path.resolve(__dirname, "../../server/schema");
  for (const file of fs.readdirSync(schemaDir).sort()) {
    if (!file.endsWith(".sql")) continue;
    db.exec(fs.readFileSync(path.join(schemaDir, file), "utf8"));
  }
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO media (kind, original_path, variants_json, mime_type, uploaded_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    "vorstand",
    "/media/vorstand/1/original.webp",
    JSON.stringify({ "320w": "/media/vorstand/1/320w.webp" }),
    "image/webp",
    now,
  );
  return db;
}

async function seedAdmin(db: any, email: string, password: string) {
  const hash = await hashPassword(password);
  const now = new Date().toISOString();
  const info = db
    .prepare(
      "INSERT INTO admins (email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)",
    )
    .run(email, hash, now, now);
  const { id, csrf } = createSession(db, Number(info.lastInsertRowid));
  return { cookie: `gameday_sid=${id}; gameday_csrf=${csrf}`, csrf };
}

const VALID_MEMBER = {
  name: "Anna Beispiel",
  role: "Vorsitzende",
  email: "anna@example.org",
  phone: "0151 0000000",
  portraitMediaId: 1,
  notes: null,
};

describe("vorstand routes", () => {
  let db: any;
  let srv: any;
  let auth: { cookie: string; csrf: string };

  beforeEach(async () => {
    db = bootstrap();
    srv = app(db);
    auth = await seedAdmin(
      db,
      "admin@example.org",
      "correct horse battery staple !!",
    );
  });

  it("requires auth for admin list and returns empty public list", async () => {
    expect((await request(srv).get("/api/vorstand")).status).toBe(401);
    const pub = await request(srv).get("/api/vorstand/public");
    expect(pub.status).toBe(200);
    expect(pub.body).toEqual([]);
  });

  it("creates, lists, patches, archives and deletes members", async () => {
    const created = await request(srv)
      .post("/api/vorstand")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send(VALID_MEMBER);
    expect(created.status).toBe(201);
    expect(created.body.name).toBe("Anna Beispiel");
    expect(created.body.status).toBe("active");
    expect(created.body.portrait?.variants["320w"]).toContain("320w.webp");
    const id = created.body.id;

    const second = await request(srv)
      .post("/api/vorstand")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ name: "Bruno", role: "Kassenwart" });
    expect(second.status).toBe(201);
    expect(second.body.portrait).toBeNull();
    expect(second.body.displayOrder).toBe(2);

    const listed = await request(srv)
      .get("/api/vorstand")
      .set("Cookie", auth.cookie);
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(2);

    const pub = await request(srv).get("/api/vorstand/public");
    expect(pub.body).toHaveLength(2);

    const patched = await request(srv)
      .patch(`/api/vorstand/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({
        name: "Anna Neu",
        email: null,
        phone: "0151 1111111",
        portraitMediaId: null,
        notes: "Notiz",
      });
    expect(patched.status).toBe(200);
    expect(patched.body.name).toBe("Anna Neu");
    expect(patched.body.email).toBeNull();
    expect(patched.body.phone).toBe("0151 1111111");
    expect(patched.body.portrait).toBeNull();
    expect(patched.body.notes).toBe("Notiz");

    const earlyDelete = await request(srv)
      .delete(`/api/vorstand/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(earlyDelete.status).toBe(409);

    const reordered = await request(srv)
      .post("/api/vorstand/reorder")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ orderedIds: [second.body.id, id] });
    expect(reordered.status).toBe(200);
    expect(reordered.body[0].id).toBe(second.body.id);

    db.prepare("UPDATE vorstand SET status = 'archived' WHERE id = ?").run(id);
    const removed = await request(srv)
      .delete(`/api/vorstand/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ ok: true });

    const missing = await request(srv)
      .delete(`/api/vorstand/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(missing.status).toBe(404);
  });

  it("rejects invalid payloads, missing records and bad reorder input", async () => {
    const invalid = await request(srv)
      .post("/api/vorstand")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ name: "", role: "" });
    expect(invalid.status).toBe(400);

    const created = await request(srv)
      .post("/api/vorstand")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ name: "Ohne Bild", role: "Beisitzer" });
    expect(created.status).toBe(201);
    expect(created.body.portrait).toBeNull();

    const badPatch = await request(srv)
      .patch(`/api/vorstand/${created.body.id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ email: "not-an-email" });
    expect(badPatch.status).toBe(400);

    const missingPatch = await request(srv)
      .patch("/api/vorstand/999")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ name: "X" });
    expect(missingPatch.status).toBe(404);

    const badReorder = await request(srv)
      .post("/api/vorstand/reorder")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ orderedIds: [] });
    expect(badReorder.status).toBe(400);
  });
});
