import crypto from "node:crypto";
import express, { type Router } from "express";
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
  authorizationUrl,
  completeLogin,
  endSessionUrl,
  oidcConfigured,
  oidcSignupUrl,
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
    email: z.email(),
    password: z.string().min(1),
  });

  async function inviteYzAuthAccount(email: string): Promise<boolean> {
    const issuer = process.env.YZ_AUTH_ISSUER?.trim();
    const token = process.env.YZ_AUTH_INTERNAL_TOKEN?.trim();
    if (!issuer || !token) return false;
    const issuerUrl = new URL(issuer);
    const slug = issuerUrl.pathname.split("/").filter(Boolean).pop();
    if (!slug) return false;
    try {
      const response = await fetch(
        `${issuerUrl.origin}/internal/t/${encodeURIComponent(slug)}/accounts`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({ email }),
        },
      );
      return response.ok;
    } catch (error) {
      console.error("yz-auth account invite failed:", error);
      return false;
    }
  }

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
    res.json({ oidc: oidcConfigured(), signupUrl: oidcSignupUrl() });
  });

  router.get("/login", async (_req, res) => {
    if (!oidcConfigured()) {
      errorEnvelope(res, 404, "not_found", "OIDC ist nicht konfiguriert.");
      return;
    }
    try {
      const url = await authorizationUrl();
      if (!url) {
        errorEnvelope(res, 503, "unavailable", "Anmeldung nicht verfügbar.");
        return;
      }
      const target = new URL(url);
      const issuer = new URL(process.env.YZ_AUTH_ISSUER!);
      if (target.protocol !== "https:" || target.origin !== issuer.origin) {
        errorEnvelope(res, 502, "upstream_error", "Anmeldung nicht verfügbar.");
        return;
      }
      res.json({ url: target.toString() });
    } catch (error) {
      console.error("OIDC authorization start failed:", error);
      errorEnvelope(res, 502, "upstream_error", "Anmeldung nicht verfügbar.");
    }
  });

  router.get("/callback", async (req, res) => {
    if (!oidcConfigured()) {
      res.status(404).end();
      return;
    }
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    if (!code || !state) {
      res.redirect("/admin/login?error=oidc");
      return;
    }
    try {
      const identity = await completeLogin(code, state);
      if (!identity) {
        res.redirect("/admin/login?error=oidc");
        return;
      }
      const admin = ensureAdmin(identity.email);
      startSession(res, admin);
      res.redirect("/admin/news");
    } catch (error) {
      console.error("OIDC callback failed:", error);
      res.redirect("/admin/login?error=oidc");
    }
  });

  router.post("/login", loginRateLimiter, async (req, res) => {
    if (oidcConfigured()) {
      errorEnvelope(
        res,
        400,
        "oidc_required",
        "Anmeldung erfolgt über yz-auth.",
      );
      return;
    }
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Anmeldedaten.");
      return;
    }
    const { email, password } = parsed.data;
    const result = await attemptLogin(db, email.toLowerCase(), password);
    if (!result.ok) {
      if (result.reason === "locked") {
        errorEnvelope(
          res,
          423,
          "locked",
          "Konto vorübergehend gesperrt. Bitte in 15 Minuten erneut versuchen.",
        );
        return;
      }
      errorEnvelope(
        res,
        401,
        "invalid_credentials",
        "E-Mail oder Passwort stimmt nicht.",
      );
      return;
    }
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
    async (req, res) => {
      destroySession(db, req.session!.id);
      res.clearCookie(SESSION_COOKIE, cookieOptions(0));
      res.clearCookie(CSRF_COOKIE, csrfCookieOptions(0));
      const redirectUrl = await endSessionUrl();
      res.json({ ok: true, redirectUrl });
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

  const issueResetSchema = z.object({ email: z.email() });
  router.post("/reset-link", requireAuth, requireCsrf, (req, res) => {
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

  const consumeSchema = z.object({
    token: z.string().min(32),
    newPassword: z.string().min(12),
  });
  router.post("/reset-consume", async (req, res) => {
    const parsed = consumeSchema.safeParse(req.body);
    if (!parsed.success) {
      errorEnvelope(res, 400, "bad_request", "Ungültige Eingabe.");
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
    res.json({ ok: true });
  });

  const createAdminSchema = z.object({
    email: z.email(),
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
      const invited = await inviteYzAuthAccount(email);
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

  return router;
}
