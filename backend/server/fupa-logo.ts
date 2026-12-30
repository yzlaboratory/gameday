import { logger } from "./logger.ts";
import express, { type Router } from "express";

const ALLOWED_LOGO_HOSTS = [/^image\.fupa\.net$/i];
const USER_AGENT = "svthalexweiler-website/1.0 (+https://svthalexweiler.de)";
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_CONTENT_TYPE =
  /^image\/(png|jpeg|webp|gif|svg\+xml)(;|$)/i;

function isAllowedLogoUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!ALLOWED_LOGO_HOSTS.some((host) => host.test(url.hostname))) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

async function fetchAllowedLogo(
  url: URL,
  redirects = 0,
): Promise<Response> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "image/png,image/webp,image/svg+xml,image/*;q=0.9,*/*;q=0.1",
    },
    redirect: "manual",
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location || redirects >= 2) {
      throw new Error("FuPa logo redirect failed");
    }
    const next = isAllowedLogoUrl(new URL(location, url).toString());
    if (!next) throw new Error("FuPa logo redirect host not allowed");
    return fetchAllowedLogo(next, redirects + 1);
  }
  return response;
}

export default function fupaLogoRoutes(): Router {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const target = isAllowedLogoUrl(rawUrl);
    if (!target) {
      res
        .status(400)
        .json({ code: "bad_request", message: "Ungültige Logo-URL." });
      return;
    }
    try {
      const upstream = await fetchAllowedLogo(target);
      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status === 404 ? 404 : 502).end();
        return;
      }
      const contentType = upstream.headers.get("content-type") || "";
      if (!ALLOWED_CONTENT_TYPE.test(contentType)) {
        res.status(502).end();
        return;
      }
      const length = Number(upstream.headers.get("content-length") || "0");
      if (Number.isFinite(length) && length > MAX_LOGO_BYTES) {
        res.status(413).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.byteLength > MAX_LOGO_BYTES) {
        res.status(413).end();
        return;
      }
      res.setHeader("Content-Type", contentType);
      res.setHeader(
        "Cache-Control",
        "public, max-age=86400, stale-while-revalidate=604800",
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      );
      res.send(buffer);
    } catch (error) {
      logger.error({ err: error }, "FuPa logo proxy error");
      res.status(502).end();
    }
  });

  return router;
}
