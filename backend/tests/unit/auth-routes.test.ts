import { describe, it, expect, beforeEach, vi } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import authRoutes from "../../server/routes/auth.ts";
import { sessionMiddleware } from "../../server/middleware.ts";
import { hashPassword, createSession } from "../../server/auth.ts";
import request from "supertest";

function app(db: any) {
  const a = express();
  a.use(express.json());
  a.use(cookieParser());
  a.use(sessionMiddleware(db));
  a.use("/api/auth", authRoutes(db));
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

async function seedAdmin(
  db: any,
  email: string,
  password: string,
  mustChange = 0,
) {
  const hash = await hashPassword(password);
  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO admins (email, password_hash, must_change_password, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(email, hash, mustChange, now, now);
  return Number(info.lastInsertRowid);
}

function authFor(db: any, adminId: number) {
  const { id, csrf } = createSession(db, adminId);
  return { cookie: `gameday_sid=${id}; gameday_csrf=${csrf}`, csrf };
}

function sessionCount(db: any, adminId: number) {
  return db
    .prepare("SELECT COUNT(*) AS n FROM sessions WHERE admin_id = ?")
    .get(adminId).n as number;
}

describe("auth routes", () => {
  let db: any;
  let srv: any;
  let adminId: number;
  let auth: { cookie: string; csrf: string };

  beforeEach(async () => {
    db = bootstrap();
    srv = app(db);
    adminId = await seedAdmin(
      db,
      "admin@example.org",
      "correct horse battery staple !!",
    );
    auth = authFor(db, adminId);
  });

  it("handles me, login, logout and lockout", async () => {
    expect((await request(srv).get("/api/auth/me")).status).toBe(401);

    const me = await request(srv)
      .get("/api/auth/me")
      .set("Cookie", auth.cookie);
    expect(me.status).toBe(200);
    expect(me.body.admin.email).toBe("admin@example.org");

    expect(
      (
        await request(srv)
          .post("/api/auth/login")
          .send({ email: "bad", password: "" })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(srv)
          .post("/api/auth/login")
          .send({ email: "admin@example.org", password: "wrong-password" })
      ).status,
    ).toBe(401);

    const ok = await request(srv)
      .post("/api/auth/login")
      .send({
        email: "ADMIN@example.org",
        password: "correct horse battery staple !!",
      });
    expect(ok.status).toBe(200);
    expect(ok.body.csrfToken).toBeTruthy();
    expect(ok.body.mustChangePassword).toBe(false);

    const logout = await request(srv)
      .post("/api/auth/logout")
      .set("Cookie", auth.cookie)
      .set("x-csrf-token", auth.csrf);
    expect(logout.status).toBe(200);
    expect(sessionCount(db, adminId)).toBe(1);

    const lockedAuth = authFor(db, adminId);
    db.prepare("UPDATE admins SET locked_until = ? WHERE id = ?").run(
      new Date(Date.now() + 60_000).toISOString(),
      adminId,
    );
    const locked = await request(srv)
      .post("/api/auth/login")
      .send({
        email: "admin@example.org",
        password: "correct horse battery staple !!",
      });
    expect(locked.status).toBe(423);
    expect(lockedAuth.csrf).toBeTruthy();
  });

  it("issues and consumes password reset links", async () => {
    const freshAuth = authFor(db, adminId);
    expect(
      (
        await request(srv)
          .post("/api/auth/reset-link")
          .set("Cookie", freshAuth.cookie)
          .set("x-csrf-token", freshAuth.csrf)
          .send({ email: "bad" })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(srv)
          .post("/api/auth/reset-link")
          .set("Cookie", freshAuth.cookie)
          .set("x-csrf-token", freshAuth.csrf)
          .send({ email: "nobody@example.org" })
      ).status,
    ).toBe(404);

    const issued = await request(srv)
      .post("/api/auth/reset-link")
      .set("Cookie", freshAuth.cookie)
      .set("x-csrf-token", freshAuth.csrf)
      .send({ email: "ADMIN@example.org" });
    expect(issued.status).toBe(200);
    const token = issued.body.token as string;
    expect(token.length).toBeGreaterThanOrEqual(32);

    expect(
      (
        await request(srv)
          .post("/api/auth/reset-consume")
          .send({ token: "short", newPassword: "short" })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(srv)
          .post("/api/auth/reset-consume")
          .send({ token, newPassword: "password1234" })
      ).status,
    ).toBe(422);
    expect(
      (
        await request(srv)
          .post("/api/auth/reset-consume")
          .send({
            token: "x".repeat(40),
            newPassword: "Q7vT2mN9xLp4-Wq8",
          })
      ).status,
    ).toBe(400);

    const consumed = await request(srv)
      .post("/api/auth/reset-consume")
      .send({ token, newPassword: "Q7vT2mN9xLp4-Wq8" });
    expect(consumed.status).toBe(200);
    expect(sessionCount(db, adminId)).toBe(0);
    const row = db
      .prepare("SELECT must_change_password FROM admins WHERE id = ?")
      .get(adminId);
    expect(row.must_change_password).toBe(0);
  });

  it("creates and lists administrators with validation", async () => {
    const freshAuth = authFor(db, adminId);
    expect(
      (
        await request(srv)
          .post("/api/auth/admins")
          .set("Cookie", freshAuth.cookie)
          .set("x-csrf-token", freshAuth.csrf)
          .send({ email: "bad", password: "short" })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(srv)
          .post("/api/auth/admins")
          .set("Cookie", freshAuth.cookie)
          .set("x-csrf-token", freshAuth.csrf)
          .send({ email: "new@example.org", password: "password1234" })
      ).status,
    ).toBe(422);
    expect(
      (
        await request(srv)
          .post("/api/auth/admins")
          .set("Cookie", freshAuth.cookie)
          .set("x-csrf-token", freshAuth.csrf)
          .send({
            email: "admin@example.org",
            password: "Q7vT2mN9xLp4-Wq8",
          })
      ).status,
    ).toBe(409);

    const created = await request(srv)
      .post("/api/auth/admins")
      .set("Cookie", freshAuth.cookie)
      .set("x-csrf-token", freshAuth.csrf)
      .send({
        email: "New@example.org",
        password: "Q7vT2mN9xLp4-Wq8",
        mustChangePassword: true,
      });
    expect(created.status).toBe(201);
    expect(created.body.email).toBe("new@example.org");

    const listed = await request(srv)
      .get("/api/auth/admins")
      .set("Cookie", freshAuth.cookie);
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(2);
    expect(
      listed.body.find((a: { email: string }) => a.email === "new@example.org")
        .must_change_password,
    ).toBe(1);
  });

  it("authenticates via the yz-auth api when configured", async () => {
    process.env.YZ_AUTH_ISSUER = "https://auth.example.test/t/gameday";
    process.env.YZ_AUTH_INTERNAL_TOKEN = "internal-token";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/authenticate")) {
        return new Response("{}", { status: 200 });
      }
      if (url.endsWith("/accounts")) {
        return new Response("{}", { status: 201 });
      }
      if (url.endsWith("/accounts/disable")) {
        return new Response("{}", { status: 200 });
      }
      if (url.endsWith("/password-reset")) {
        return new Response("{}", { status: 200 });
      }
      return new Response("{}", { status: 500 });
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const config = await request(srv).get("/api/auth/config");
      expect(config.status).toBe(200);
      expect(config.body).toEqual({ oidc: true });

      const rejected = await request(srv)
        .post("/api/auth/login")
        .send({ email: "not-admin@example.org", password: "secret-password" });
      expect(rejected.status).toBe(403);
      expect(rejected.body.code).toBe("not_authorized");

      const login = await request(srv)
        .post("/api/auth/login")
        .send({ email: "admin@example.org", password: "secret-password" });
      expect(login.status).toBe(200);
      expect(login.body.admin.email).toBe("admin@example.org");
      expect(login.headers["set-cookie"]).toBeTruthy();

      const freshAuth = authFor(db, adminId);
      const created = await request(srv)
        .post("/api/auth/admins")
        .set("Cookie", freshAuth.cookie)
        .set("x-csrf-token", freshAuth.csrf)
        .send({ email: "oidc@example.org" });
      expect(created.status).toBe(201);
      expect(
        (
          await request(srv)
            .post("/api/auth/reset-link")
            .set("Cookie", freshAuth.cookie)
            .set("x-csrf-token", freshAuth.csrf)
            .send({ email: "admin@example.org" })
        ).status,
      ).toBe(404);

      const removed = await request(srv)
        .delete(`/api/auth/admins/${created.body.id as number}`)
        .set("Cookie", freshAuth.cookie)
        .set("x-csrf-token", freshAuth.csrf);
      expect(removed.status).toBe(204);

      const forgot = await request(srv)
        .post("/api/auth/forgot-password")
        .send({ email: "admin@example.org" });
      expect(forgot.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledWith(
        "https://auth.example.test/internal/t/gameday/password-reset",
        expect.objectContaining({ method: "POST" }),
      );

      const reset = await request(srv)
        .post("/api/auth/reset-consume")
        .send({ token: "a".repeat(40), newPassword: "new-password-123" });
      expect(reset.status).toBe(502);

      const unauthorized = await request(srv)
        .post("/api/auth/revocations")
        .set("authorization", "Bearer wrong")
        .send({ type: "password_reset", email: "admin@example.org" });
      expect(unauthorized.status).toBe(401);

      const revoked = await request(srv)
        .post("/api/auth/revocations")
        .set("authorization", "Bearer internal-token")
        .send({ type: "password_reset", email: "admin@example.org" });
      expect(revoked.status).toBe(200);
      expect(sessionCount(db, adminId)).toBe(0);
      expect(
        db.prepare("SELECT id FROM admins WHERE id = ?").get(adminId),
      ).toBeDefined();

      const removedAdmin = await request(srv)
        .post("/api/auth/revocations")
        .set("authorization", "Bearer internal-token")
        .send({ type: "account.disabled", email: "admin@example.org" });
      expect(removedAdmin.status).toBe(200);
      expect(
        db.prepare("SELECT id FROM admins WHERE id = ?").get(adminId),
      ).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
      delete process.env.YZ_AUTH_ISSUER;
      delete process.env.YZ_AUTH_INTERNAL_TOKEN;
    }
  });
});
