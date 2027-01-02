import { logger } from "../logger.ts";
import { timingSafeEqual } from "node:crypto";
import express, { type Router } from "express";
import { recordAuthEvent } from "../metrics.ts";
import { z } from "zod";
import {
  attemptLogin,
  consumePasswordResetToken,
  createPasswordResetToken,
  createSession,
  destroySession,
  hashPassword,
  lookupAdmin,
  markResetUsed,
  validatePassword,
} from "../auth.ts";
import {
  authenticateWithYzAuth,
  consumeYzPasswordReset,
  disableYzAuthAccount,
  inviteYzAuthAccount,
  oidcConfigured,
  requestYzPasswordReset,
} from "../oidc.ts";
import {
  CSRF_COOKIE,
  SESSION_COOKIE,
  cookieOptions,
  csrfCookieOptions,
  errorEnvelope,
  loginRateLimiter,
  requireAuth,
  requireCsrf,
} from "../middleware.ts";
import type { Db } from "../types.ts";

const ABS_MS = 24 * 60 * 60 * 1000;

export default function authRoutes(db: Db): Router {
  const router = express.Router();

  const loginSchema = z.object({
    email: z.email().max(254),
    password: z.string().min(1).max(128),
  });

  function ensureAdmin(email: string): { id: number; email: string } {
    const existing = lookupAdmin(db, email);
    if (existing) return { id: existing.id, email: existing.email };
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO admins (email, password_hash, must_change_password, created_at, updated_at)
         VALUES (?, ?, 0, ?, ?)`,
      )
      .run(email, "!oidc-only", now, now);
    return { id: Number(info.lastInsertRowid), email };
  }

  function startSession(
    res: express.Response,
    admin: { id: number; email: string },
  ) {
    const session = createSession(db, admin.id);
    res.cookie(SESSION_COOKIE, session.id, cookieOptions(ABS_MS));
    res.cookie(CSRF_COOKIE, session.csrf, csrfCookieOptions(ABS_MS));
    return session;
  }

  router.get("/config", (_req, res) => {
    res.json({ oidc: oidcConfigured() });
  });

  const revocationSchema = z.object({
    type: z.enum(["account.disabled", "password_reset"]),
    email: z.email().max(254),
  });
  router.post("/revocations", (req, res) => {
    const expected = process.env.YZ_AUTH_INTERNAL_TOKEN?.trim();
    const header = req.headers.authorization ?? "";
    if (!expected || !oidcConfigured()) {
      errorEnvelope(res, 401, "unauthorized", "Nicht autorisiert.");
      return;
    }
    const providedBuffer = Buffer.from(header);
    const expectedBuffer = Buffer.from(`Bearer ${expected}`);
    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      errorEnvelope(res, 401, "unauthorized", "Nicht autorisiert.");
      return;
    }
    const parsed = revocationSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Eingabe.");
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const admin = db
      .prepare("SELECT id FROM admins WHERE email = ?")
      .get(email) as { id: number } | undefined;
    if (admin) {
      db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(admin.id);
      if (parsed.data.type === "account.disabled") {
        db.prepare("DELETE FROM admins WHERE id = ?").run(admin.id);
      }
    }
    res.json({ ok: true });
  });

  router.post("/login", loginRateLimiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      recordAuthEvent("login_invalid");
      errorEnvelope(res, 400, "bad_request", "Ungültige Anmeldedaten.");
      return;
    }
    const { email, password } = parsed.data;
    if (oidcConfigured()) {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await authenticateWithYzAuth(
        normalizedEmail,
        password,
        req.ip,
      );
      if (result === "invalid") {
        recordAuthEvent("login_failure");
        errorEnvelope(
          res,
          401,
          "invalid_credentials",
          "E-Mail oder Passwort stimmt nicht.",
        );
        return;
      }
      if (result === "unverified") {
        recordAuthEvent("login_unverified");
        errorEnvelope(
          res,
          403,
          "unverified",
          "E-Mail-Adresse ist noch nicht bestätigt.",
        );
        return;
      }
      if (result !== "success") {
        recordAuthEvent("login_upstream_error");
        errorEnvelope(
          res,
          502,
          "upstream_error",
          "Anmeldung derzeit nicht verfügbar.",
        );
        return;
      }
      const admin = lookupAdmin(db, normalizedEmail);
      if (!admin) {
        recordAuthEvent("login_not_authorized");
        errorEnvelope(
          res,
          403,
          "not_authorized",
          "Dieses Konto ist nicht als Administrator freigegeben.",
        );
        return;
      }
      const session = startSession(res, admin);
      recordAuthEvent("login_success");
      res.json({
        admin: { id: admin.id, email: admin.email },
        csrfToken: session.csrf,
        mustChangePassword: false,
      });
      return;
    }
    const result = await attemptLogin(db, email.toLowerCase(), password);
    if (!result.ok) {
      if (result.reason === "locked") {
        recordAuthEvent("login_locked");
        errorEnvelope(
          res,
          423,
          "locked",
          "Konto vorübergehend gesperrt. Bitte in 15 Minuten erneut versuchen.",
        );
        return;
      }
      recordAuthEvent("login_failure");
      errorEnvelope(
        res,
        401,
        "invalid_credentials",
        "E-Mail oder Passwort stimmt nicht.",
      );
      return;
    }
    recordAuthEvent("login_success");
    res.cookie(SESSION_COOKIE, result.session.id, cookieOptions(ABS_MS));
    res.cookie(CSRF_COOKIE, result.session.csrf, csrfCookieOptions(ABS_MS));
    res.json({
      admin: { id: result.admin.id, email: result.admin.email },
      csrfToken: result.session.csrf,
      mustChangePassword: !!result.admin.must_change_password,
    });
  });

  router.post(
    "/logout",
    requireAuth,
    requireCsrf,
    (req, res) => {
      destroySession(db, req.session!.id);
      res.clearCookie(SESSION_COOKIE, cookieOptions(0));
      res.clearCookie(CSRF_COOKIE, csrfCookieOptions(0));
      res.json({ ok: true });
    },
  );

  router.get("/me", (req, res) => {
    if (!req.session || !req.admin) {
      res.status(401).json({ code: "unauthenticated" });
      return;
    }
    res.json({
      admin: { id: req.admin.id, email: req.admin.email },
      csrfToken: req.session.csrf_token,
    });
  });

  const issueResetSchema = z.object({ email: z.email().max(254) });
  router.post("/reset-link", requireAuth, requireCsrf, (req, res) => {
    if (oidcConfigured()) {
      errorEnvelope(res, 404, "not_found", "Nicht verfügbar.");
      return;
    }
    const parsed = issueResetSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige E-Mail.");
      return;
    }
    const target = db
      .prepare("SELECT id FROM admins WHERE email = ?")
      .get(parsed.data.email.toLowerCase()) as { id: number } | undefined;
    if (!target) {
      errorEnvelope(
        res,
        404,
        "not_found",
        "Kein Administrator mit dieser E-Mail.",
      );
      return;
    }
    const token = createPasswordResetToken(db, target.id);
    res.json({ token });
  });

  const forgotSchema = z.object({ email: z.email().max(254) });
  router.post("/forgot-password", loginRateLimiter, async (req, res) => {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige E-Mail.");
      return;
    }
    if (oidcConfigured()) {
      const resetUrlBase = `${req.protocol}://${req.get("host")}/admin/reset`;
      await requestYzPasswordReset(
        parsed.data.email.trim().toLowerCase(),
        resetUrlBase,
        req.ip,
      );
    }
    recordAuthEvent("password_reset_requested");
    res.json({
      ok: true,
      message:
        "Wenn ein Konto mit dieser E-Mail existiert, wurde eine E-Mail zum Zurücksetzen versendet.",
    });
  });

  const consumeSchema = z.object({
    token: z.string().min(32).max(200),
    newPassword: z.string().min(12).max(128),
  });
  router.post("/reset-consume", async (req, res) => {
    const parsed = consumeSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Eingabe.");
      return;
    }
    if (oidcConfigured()) {
      const result = await consumeYzPasswordReset(
        parsed.data.token,
        parsed.data.newPassword,
        req.ip,
      );
      if (result === "policy") {
        errorEnvelope(res, 422, "password_policy", "Ungültiges Passwort.");
        return;
      }
      if (result === "invalid_token") {
        errorEnvelope(
          res,
          400,
          "invalid_token",
          "Reset-Link ungültig oder abgelaufen.",
        );
        return;
      }
      if (result !== "success") {
        errorEnvelope(
          res,
          502,
          "upstream_error",
          "Passwort konnte derzeit nicht gesetzt werden.",
        );
        return;
      }
      recordAuthEvent("password_reset_completed");
      res.json({ ok: true });
      return;
    }
    const result = consumePasswordResetToken(
      db,
      parsed.data.token,
      parsed.data.newPassword,
    );
    if (!result.ok) {
      if (result.reason === "policy") {
        errorEnvelope(
          res,
          422,
          "password_policy",
          result.message || "Ungültiges Passwort.",
        );
        return;
      }
      errorEnvelope(
        res,
        400,
        "invalid_token",
        "Reset-Link ungültig oder abgelaufen.",
      );
      return;
    }
    const hash = await hashPassword(parsed.data.newPassword);
    db.prepare(
      "UPDATE admins SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?",
    ).run(hash, new Date().toISOString(), result.adminId);
    markResetUsed(db, parsed.data.token);
    db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(result.adminId);
    recordAuthEvent("password_reset_completed");
    res.json({ ok: true });
  });

  const createAdminSchema = z.object({
    email: z.email().max(254),
    password: z.string().min(12).optional(),
    mustChangePassword: z.boolean().optional().default(false),
  });
  router.post("/admins", requireAuth, requireCsrf, async (req, res) => {
    const parsed = createAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Eingabe.");
      return;
    }
    const oidc = oidcConfigured();
    if (!oidc) {
      if (!parsed.data.password) {
        errorEnvelope(res, 400, "bad_request", "Ungültige Eingabe.");
        return;
      }
      const policy = validatePassword(parsed.data.password);
      if (policy) {
        errorEnvelope(res, 422, "password_policy", policy);
        return;
      }
    }
    const email = parsed.data.email.toLowerCase();
    const exists = db
      .prepare("SELECT 1 FROM admins WHERE email = ?")
      .get(email);
    if (exists) {
      errorEnvelope(res, 409, "already_exists", "E-Mail bereits vergeben.");
      return;
    }
    if (oidc) {
      const resetUrlBase = `${req.protocol}://${req.get("host")}/admin/reset`;
      const invited = await inviteYzAuthAccount(email, req.ip, resetUrlBase);
      if (!invited) {
        errorEnvelope(
          res,
          502,
          "upstream_error",
          "Einladung über yz-auth fehlgeschlagen.",
        );
        return;
      }
      const admin = ensureAdmin(email);
      res.status(201).json(admin);
      return;
    }
    const hash = await hashPassword(parsed.data.password!);
    const now = new Date().toISOString();
    const mustChange = Number(parsed.data.mustChangePassword);
    const info = db
      .prepare(
        `INSERT INTO admins (email, password_hash, must_change_password, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(email, hash, mustChange, now, now);
    res.status(201).json({
      id: info.lastInsertRowid,
      email,
    });
  });

  router.get("/admins", requireAuth, (_req, res) => {
    const rows = db
      .prepare(
        "SELECT id, email, must_change_password, created_at FROM admins ORDER BY email",
      )
      .all();
    res.json(rows);
  });

  router.delete("/admins/:id", requireAuth, requireCsrf, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      errorEnvelope(res, 400, "bad_request", "Ungültige ID.");
      return;
    }
    if (id === req.admin!.id) {
      errorEnvelope(
        res,
        400,
        "cannot_remove_self",
        "Der eigene Zugang kann nicht entfernt werden.",
      );
      return;
    }
    const target = db
      .prepare("SELECT id, email FROM admins WHERE id = ?")
      .get(id) as { id: number; email: string } | undefined;
    if (!target) {
      errorEnvelope(res, 404, "not_found", "Administrator nicht gefunden.");
      return;
    }
    const count = db.prepare("SELECT COUNT(*) AS n FROM admins").get() as {
      n: number;
    };
    if (count.n <= 1) {
      errorEnvelope(
        res,
        409,
        "last_admin",
        "Der letzte Administrator kann nicht entfernt werden.",
      );
      return;
    }
    db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(id);
    db.prepare("DELETE FROM admins WHERE id = ?").run(id);
    if (oidcConfigured()) {
      const disabled = await disableYzAuthAccount(target.email, req.ip);
      if (!disabled) {
        logger.error({ targetEmail: target.email }, "yz-auth account disable failed");
      }
    }
    res.status(204).end();
  });

  return router;
}
