import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import authRoutes from "../../server/routes/auth.mjs";
import analyticsRoutes, {
  readTabCounts,
  recordPageview,
} from "../../server/routes/analytics.mjs";
import { sessionMiddleware } from "../../server/middleware.mjs";
import { hashPassword } from "../../server/auth.mjs";
import { utcDay } from "../../server/tab-views.mjs";

function app(db: any) {
  const a = express();
  a.use(express.json());
  a.use(cookieParser());
  a.use(sessionMiddleware(db));
  a.use("/api/auth", authRoutes(db));
  a.use("/api/analytics", analyticsRoutes(db));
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
  const request = (await import("supertest")).default;
  const res = await request(srv)
    .post("/api/auth/login")
    .send({ email, password });
  const setCookie = res.headers["set-cookie"] as unknown as string[];
  return setCookie[0].split(";")[0];
}

describe("recordPageview + readTabCounts", () => {
  let db: any;
  beforeEach(() => {
    db = bootstrap();
  });

  it("increments daily counts per bucket and ignores unknown paths", () => {
    const day = new Date("2026-12-21T10:00:00.000Z");
    expect(recordPageview(db, "/", day)).toBe("start");
    expect(recordPageview(db, "/", day)).toBe("start");
    expect(recordPageview(db, "/spiele", day)).toBe("spiele");
    expect(recordPageview(db, "/news/foo", day)).toBe("artikel");
    expect(recordPageview(db, "/Impressum", day)).toBeNull();
    const counts = readTabCounts(db, 7, day);
    expect(counts).toEqual({
      start: 2,
      spiele: 1,
      training: 0,
      news: 0,
      artikel: 1,
      total: 4,
    });
  });

  it("only sums rows inside the requested day window", () => {
    const now = new Date("2026-12-21T10:00:00.000Z");
    recordPageview(db, "/", new Date("2026-12-20T10:00:00.000Z"));
    recordPageview(db, "/training", new Date("2026-12-01T10:00:00.000Z"));
    db.prepare(
      "INSERT INTO pageviews (day, bucket, count) VALUES (?, ?, ?)",
    ).run(utcDay(new Date("2026-12-21T00:00:00.000Z")), "legacy", 5);
    expect(readTabCounts(db, 7, now)).toMatchObject({
      start: 1,
      training: 0,
      total: 1,
    });
    expect(readTabCounts(db, 30, now)).toMatchObject({
      start: 1,
      training: 1,
      total: 2,
    });
  });
});

describe("analytics routes", () => {
  let db: any;
  let srv: any;
  beforeEach(async () => {
    db = bootstrap();
    srv = app(db);
    await seedAdmin(db, "admin@example.org", "correct horse battery staple !!");
  });

  it("accepts public view beacons and drops invalid payloads", async () => {
    const request = (await import("supertest")).default;
    const first = await request(srv)
      .post("/api/analytics/view")
      .send({ path: "/news" });
    expect(first.status).toBe(204);
    const second = await request(srv)
      .post("/api/analytics/view")
      .send({ path: "/news" });
    expect(second.status).toBe(204);
    const bad = await request(srv)
      .post("/api/analytics/view")
      .send({ path: "/Impressum" });
    expect(bad.status).toBe(204);
    const missing = await request(srv).post("/api/analytics/view").send({});
    expect(missing.status).toBe(204);
    const notObject = await request(srv)
      .post("/api/analytics/view")
      .set("Content-Type", "application/json")
      .send(JSON.stringify("nope"));
    expect(notObject.status).toBe(400);
    const rows = db.prepare("SELECT bucket, count FROM pageviews").all();
    expect(rows).toEqual([{ bucket: "news", count: 2 }]);
  });

  it("requires an admin session to read tab counts", async () => {
    const request = (await import("supertest")).default;
    const unauth = await request(srv).get("/api/analytics/tabs");
    expect(unauth.status).toBe(401);

    recordPageview(db, "/");
    recordPageview(db, "/training");
    const cookie = await login(srv, "admin@example.org", "correct horse battery staple !!");
    const res = await request(srv)
      .get("/api/analytics/tabs")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      days: 7,
      counts: {
        start: 1,
        spiele: 0,
        training: 1,
        news: 0,
        artikel: 0,
        total: 2,
      },
    });
  });

  it("honours a valid days query and falls back for invalid values", async () => {
    const request = (await import("supertest")).default;
    const cookie = await login(srv, "admin@example.org", "correct horse battery staple !!");
    recordPageview(db, "/", new Date("2026-11-01T10:00:00.000Z"));

    const thirty = await request(srv)
      .get("/api/analytics/tabs?days=30")
      .set("Cookie", cookie);
    expect(thirty.body.days).toBe(30);

    for (const query of ["?days=0", "?days=-5", "?days=99999", "?days=abc"]) {
      const res = await request(srv)
        .get(`/api/analytics/tabs${query}`)
        .set("Cookie", cookie);
      expect(res.body.days).toBe(7);
    }
  });
});
