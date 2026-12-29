import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import authRoutes from "../../server/routes/auth.ts";
import sponsorRoutes from "../../server/routes/sponsors.ts";
import { sessionMiddleware } from "../../server/middleware.ts";
import { hashPassword } from "../../server/auth.ts";
import request from "supertest";

function app(db: any) {
  const a = express();
  a.use(express.json());
  a.use(cookieParser());
  a.use(sessionMiddleware(db));
  a.use("/api/auth", authRoutes(db));
  a.use("/api/sponsors", sponsorRoutes(db));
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
  ).run("sponsor", "/media/sponsors/1/original.png", "{}", "image/png", now);
  return db;
}

async function seedAdmin(db: any, email: string, password: string) {
  const hash = await hashPassword(password);
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO admins (email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)",
  ).run(email, hash, now, now);
}

async function login(srv: any, email: string, password: string) {
  const res = await request(srv)
    .post("/api/auth/login")
    .send({ email, password });
  const setCookie = res.headers["set-cookie"] as unknown as string[];
  const sid = setCookie.find((c) => c.startsWith("gameday_sid"))!.split(";")[0];
  const csrfCookie = setCookie
    .find((c) => c.startsWith("gameday_csrf"))!
    .split(";")[0];
  return { cookie: `${sid}; ${csrfCookie}`, csrf: res.body.csrfToken };
}

const VALID_SPONSOR = {
  name: "Test Sponsor",
  tagline: "Seit immer",
  linkUrl: "https://example.org",
  logoMediaId: 1,
  logoHasOwnBackground: false,
  cardPalette: "transparent",
  weight: 50,
  status: "active",
  activeFrom: null,
  activeUntil: null,
  notes: null,
};

describe("sponsor routes", () => {
  let db: any;
  let srv: any;
  let auth: { cookie: string; csrf: string };

  beforeEach(async () => {
    db = bootstrap();
    srv = app(db);
    await seedAdmin(db, "admin@example.org", "correct horse battery staple !!");
    auth = await login(
      srv,
      "admin@example.org",
      "correct horse battery staple !!",
    );
  });

  it("GET / requires auth and returns an empty public list initially", async () => {
    expect((await request(srv).get("/api/sponsors")).status).toBe(401);
    const pub = await request(srv).get("/api/sponsors/public");
    expect(pub.status).toBe(200);
    expect(pub.body).toEqual([]);
  });

  it("creates, lists, filters, patches and deletes a sponsor across active/archived", async () => {
    const created = await request(srv)
      .post("/api/sponsors")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send(VALID_SPONSOR);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("active");
    const id = created.body.id;

    const listed = await request(srv)
      .get("/api/sponsors")
      .set("Cookie", auth.cookie);
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);

    const activeFilter = await request(srv)
      .get("/api/sponsors?status=active")
      .set("Cookie", auth.cookie);
    expect(activeFilter.body).toHaveLength(1);

    const archivedFilter = await request(srv)
      .get("/api/sponsors?status=archived")
      .set("Cookie", auth.cookie);
    expect(archivedFilter.body).toEqual([]);

    const pub = await request(srv).get("/api/sponsors/public");
    expect(pub.body).toHaveLength(1);

    const earlyDelete = await request(srv)
      .delete(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(earlyDelete.status).toBe(409);

    const archived = await request(srv)
      .patch(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ status: "archived", weight: 75 });
    expect(archived.status).toBe(200);
    expect(archived.body.status).toBe("archived");
    expect(archived.body.weight).toBe(75);

    const archivedOnly = await request(srv)
      .get("/api/sponsors?status=archived")
      .set("Cookie", auth.cookie);
    expect(archivedOnly.body).toHaveLength(1);
    expect((await request(srv).get("/api/sponsors/public")).body).toEqual([]);

    const reactivated = await request(srv)
      .patch(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ status: "active" });
    expect(reactivated.body.status).toBe("active");

    await request(srv)
      .patch(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ status: "archived" });
    const removed = await request(srv)
      .delete(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ ok: true });

    const missing = await request(srv)
      .delete(`/api/sponsors/${id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(missing.status).toBe(404);
  });

  it("rejects paused status and invalid input", async () => {
    const paused = await request(srv)
      .post("/api/sponsors")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ ...VALID_SPONSOR, status: "paused" });
    expect(paused.status).toBe(400);

    const invalid = await request(srv)
      .post("/api/sponsors")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ ...VALID_SPONSOR, name: "" });
    expect(invalid.status).toBe(400);

    const missingLogo = await request(srv)
      .post("/api/sponsors")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ ...VALID_SPONSOR, logoMediaId: 999 });
    expect(missingLogo.status).toBe(400);

    const missingPatch = await request(srv)
      .patch("/api/sponsors/999")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ status: "archived" });
    expect(missingPatch.status).toBe(404);

    const created = await request(srv)
      .post("/api/sponsors")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send(VALID_SPONSOR);
    const patchPaused = await request(srv)
      .patch(`/api/sponsors/${created.body.id}`)
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf)
      .send({ status: "paused" });
    expect(patchPaused.status).toBe(400);
  });

  it("omits active-window expired sponsors from the public list", async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    db.prepare(
      `INSERT INTO sponsors (
         name, link_url, logo_media_id, card_palette, weight, status,
         active_until, display_order, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "Expired",
      "https://example.org",
      1,
      "transparent",
      50,
      "active",
      past,
      1,
      past,
      past,
    );
    const pub = await request(srv).get("/api/sponsors/public");
    expect(pub.status).toBe(200);
    expect(pub.body).toEqual([]);
  });
});
