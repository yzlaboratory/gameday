import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import { loadSession } from "./auth.ts";
import type { AdminIdentity, Db, SessionRow } from "./types.ts";

declare global {
  namespace Express {
    interface Request {
      session: SessionRow | null;
      admin?: AdminIdentity;
    }
  }
}

export const SESSION_COOKIE = "clubsoft_sid";
export const CSRF_COOKIE = "clubsoft_csrf";

export function cookieOptions(maxAgeMs: number): CookieOptions {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeMs,
  };
}

export function csrfCookieOptions(maxAgeMs: number): CookieOptions {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: false,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeMs,
  };
}

export function helmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        frameAncestors: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        fontSrc: ["'self'", "data:"],
      },
    },
    crossOriginEmbedderPolicy: false,
  });
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    code: "rate_limited",
    message: "Zu viele Anmeldeversuche. Bitte später erneut versuchen.",
  },
});

export function sessionMiddleware(db: Db) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const sid = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const session = loadSession(db, sid);
    req.session = session;
    if (session) {
      req.admin = db
        .prepare("SELECT id, email FROM admins WHERE id = ?")
        .get(session.admin_id) as AdminIdentity | undefined;
    }
    next();
  };
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.session) {
    res.status(401).json({
      code: "unauthenticated",
      message: "Anmeldung erforderlich.",
    });
    return;
  }
  next();
}

function timingSafeEq(a: unknown, b: unknown): boolean {
  const ab = Buffer.from(String(a), "utf8");
  const bb = Buffer.from(String(b), "utf8");
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function requireCsrf(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.get("x-csrf-token");
  const cookie = req.cookies?.[CSRF_COOKIE] as string | undefined;
  const session = req.session?.csrf_token;
  if (
    !header ||
    !cookie ||
    !session ||
    !timingSafeEq(header, cookie) ||
    !timingSafeEq(cookie, session)
  ) {
    res.status(403).json({ code: "csrf", message: "Ungültiger CSRF-Token." });
    return;
  }
  next();
}

export function errorEnvelope(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string[] | undefined>,
): Response {
  return res.status(status).json({ code, message, fields });
}
