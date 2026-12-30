import express, { type Request, type Response } from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import {
  handler as fupaHandler,
  peekFixtures,
  peekStandings,
} from "./server/fupa.ts";
import fupaLogoRoutes from "./server/fupa-logo.ts";
import {
  SITE_ORIGIN,
  injectInitialData,
  injectMeta,
  resolvePageMeta,
  sitemapXml,
  type HeroVariants,
  type NewsMetaRow,
  type PageMeta,
  type SitemapRow,
} from "./server/site-meta.ts";
import { openDb, dbPath, mediaRoot } from "./server/db.ts";
import { readMediaObject, usingR2 } from "./server/media-store.ts";
import { oidcConfigured } from "./server/oidc.ts";
import { sweepExpiredSessions } from "./server/auth.ts";
import { helmetMiddleware, sessionMiddleware } from "./server/middleware.ts";
import { requestObservability } from "./server/http-observability.ts";
import { logger } from "./server/logger.ts";
import { startMetricsServer } from "./server/metrics.ts";
import { shutdownTelemetry } from "./server/telemetry.ts";
import analyticsRoutes from "./server/routes/analytics.ts";
import authRoutes from "./server/routes/auth.ts";
import mediaRoutes from "./server/routes/media.ts";
import newsRoutes, {
  findPublicNews,
  listPublicNews,
  runPublishTick,
} from "./server/routes/news.ts";
import sponsorRoutes, { listPublicSponsors } from "./server/routes/sponsors.ts";
import vorstandRoutes, { listPublicVorstand } from "./server/routes/vorstand.ts";
import trainingRoutes, { publicTraining } from "./server/routes/training.ts";
import instagramRoutes, {
  createInstagramFeedLoader,
} from "./server/instagram.ts";
import { redirectRoutes } from "./server/redirects.ts";

if (process.env.NODE_ENV === "production" && !oidcConfigured()) {
  throw new Error("YZ_AUTH_ISSUER and YZ_AUTH_INTERNAL_TOKEN are required in production");
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const app = express();
const PORT = process.env.PORT || 4321;
app.disable("x-powered-by");

fs.mkdirSync(path.dirname(dbPath()), { recursive: true });
fs.mkdirSync(mediaRoot(), { recursive: true });
const db = openDb(dbPath());

app.set("trust proxy", 1);
app.use(requestObservability);
app.use(helmetMiddleware());
app.use(compression());
app.get("/health", (_req, res) => {
  try {
    db.prepare("SELECT 1").get();
    res.status(200).json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});
app.use(express.json({ limit: "512kb" }));
app.use(cookieParser());
app.use(sessionMiddleware(db));

app.use("/media", async (req, res, next) => {
  if (!usingR2()) {
    next();
    return;
  }
  let key: string;
  try {
    key = decodeURIComponent(req.path).replace(/^\/+/, "");
  } catch {
    res.status(404).end();
    return;
  }
  if (!key || key.includes("..")) {
    res.status(404).end();
    return;
  }
  try {
    const object = await readMediaObject(key);
    if (!object) {
      res.status(404).end();
      return;
    }
    res.setHeader("Content-Type", object.contentType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.end(object.body);
  } catch (error) {
    next(error);
  }
});
app.use(
  "/media",
  express.static(mediaRoot(), {
    fallthrough: true,
    maxAge: "1y",
    immutable: true,
  }),
);

app.use("/api/analytics", analyticsRoutes(db));
app.use("/api/auth", authRoutes(db));
app.use("/api/media", mediaRoutes(db));
app.use("/api/news", newsRoutes(db));
app.use("/api/sponsors", sponsorRoutes(db));
app.use("/api/vorstand", vorstandRoutes(db));
app.use("/api/training", trainingRoutes(db));
const instagramFeed = createInstagramFeedLoader();
app.use("/api/instagram", instagramRoutes({}, instagramFeed));
app.use("/api/fupa/logo", fupaLogoRoutes());

async function callFupa(req: Request, res: Response): Promise<void> {
  try {
    const result = await fupaHandler({ rawPath: req.path });
    res
      .status(result.statusCode)
      .set(result.headers || {})
      .send(result.body);
  } catch (err) {
    logger.error({ err }, "FuPa proxy error");
    res.status(200).json({ fetchedAt: null });
  }
}

app.get("/api/fupa/standings", callFupa);
app.get("/api/fupa/fixtures", callFupa);

app.use(redirectRoutes());

const distDir = path.join(rootDir, "dist");
const indexTemplate = fs.readFileSync(
  path.join(distDir, "index.html"),
  "utf8",
);
const assetDir = `${path.sep}assets${path.sep}`;

app.get("/sitemap.xml", (_req, res) => {
  const rows = db
    .prepare(
      "SELECT slug, publish_at, updated_at FROM news WHERE status = 'published' AND (publish_at IS NULL OR publish_at <= ?) ORDER BY COALESCE(publish_at, created_at) DESC",
    )
    .all(new Date().toISOString()) as SitemapRow[];
  res.type("application/xml").send(sitemapXml(SITE_ORIGIN, rows));
});

app.use(
  express.static(distDir, {
    index: false,
    setHeaders(res, filePath) {
      res.setHeader(
        "Cache-Control",
        filePath.includes(assetDir)
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600",
      );
    },
  }),
);

function loadNewsMeta(slug: string): {
  news: NewsMetaRow | null;
  heroVariants: HeroVariants;
} {
  try {
    const row = db
      .prepare(
        "SELECT slug, title, short, publish_at, hero_media_id FROM news WHERE slug = ? AND status = 'published' AND (publish_at IS NULL OR publish_at <= ?)",
      )
      .get(slug, new Date().toISOString()) as
      | (NewsMetaRow & { hero_media_id: number | null })
      | undefined;
    if (!row) return { news: null, heroVariants: null };
    let heroVariants: HeroVariants = null;
    if (row.hero_media_id) {
      const media = db
        .prepare("SELECT variants_json FROM media WHERE id = ?")
        .get(row.hero_media_id) as { variants_json: string } | undefined;
      if (media) {
        heroVariants = JSON.parse(media.variants_json) as Record<
          string,
          string
        >;
      }
    }
    return { news: row, heroVariants };
  } catch {
    return { news: null, heroVariants: null };
  }
}

function decodeSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug);
}

function resolveRequestMeta(req: Request): {
  meta: PageMeta | null;
  newsSlug: string | null;
} {
  const newsMatch = /^\/news\/([^/]+)\/?$/.exec(req.path);
  if (!newsMatch) {
    return { meta: resolvePageMeta({ pathname: req.path }), newsSlug: null };
  }
  const newsSlug = decodeSlug(newsMatch[1]);
  const { news, heroVariants } = loadNewsMeta(newsSlug);
  return {
    meta: resolvePageMeta({ pathname: req.path, news, heroVariants }),
    newsSlug,
  };
}

function baseInitialData(meta: PageMeta | null): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (meta?.path !== undefined && !meta.path.startsWith("/admin")) {
    data["/api/sponsors/public"] = listPublicSponsors(db);
  }
  if (meta?.path === "/" || meta?.path === "/Impressum") {
    data["/api/vorstand/public"] = listPublicVorstand(db);
  }
  if (meta?.path === "/" || meta?.path === "/training") {
    data["/api/training/public"] = publicTraining(db);
  }
  return data;
}

function newsInitialData(
  data: Record<string, unknown>,
  meta: PageMeta | null,
  newsSlug: string | null,
): void {
  const isNewsSurface = meta?.path === "/news" || meta?.path === "/";
  if (isNewsSurface) {
    data["/api/news/public"] = listPublicNews(db);
    const instagram = instagramFeed.peek();
    if (instagram !== null) {
      data["/api/instagram"] = instagram;
    } else {
      void instagramFeed.load().catch(() => {});
    }
  }
  if (newsSlug) {
    const item = findPublicNews(db, newsSlug);
    if (item) {
      data[`/api/news/public/${encodeURIComponent(item.slug)}`] = item;
    }
  }
}

function fupaInitialData(
  data: Record<string, unknown>,
  meta: PageMeta | null,
): void {
  if (meta?.path === "/" || meta?.path === "/spiele") {
    const fixtures = peekFixtures();
    if (fixtures) data["/api/fupa/fixtures"] = fixtures;
  }
  if (meta?.path === "/") {
    const standings = peekStandings();
    if (standings) data["/api/fupa/standings"] = standings;
  }
}

function collectInitialData(
  meta: PageMeta | null,
  newsSlug: string | null,
): Record<string, unknown> {
  const data = baseInitialData(meta);
  newsInitialData(data, meta, newsSlug);
  fupaInitialData(data, meta);
  return data;
}

app.get("/{*splat}", (req, res) => {
  if (path.extname(req.path)) {
    res.status(404).type("text/plain").send("Not found");
    return;
  }
  const { meta, newsSlug } = resolveRequestMeta(req);
  let html = injectMeta(indexTemplate, meta);
  const initialData = collectInitialData(meta, newsSlug);
  if (Object.keys(initialData).length > 0) {
    html = injectInitialData(html, initialData);
  }
  res.setHeader("Cache-Control", "no-cache");
  res.type("html").send(html);
});

setInterval(() => {
  try {
    runPublishTick(db);
  } catch (e) {
    logger.error({ err: e }, "publish tick failed");
  }
  try {
    sweepExpiredSessions(db);
  } catch (e) {
    logger.error({ err: e }, "session sweep failed");
  }
}, 60_000);

const metricsServer = startMetricsServer(Number(process.env.METRICS_PORT ?? 9464));
const httpServer = app.listen(PORT, () => {
  logger.info({ port: Number(PORT) }, "gameday listening");
});

let shuttingDown = false;
const shutdown = (): void => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();
  httpServer.close(() => {
    metricsServer.close(() => {
      void shutdownTelemetry().finally(() => process.exit(0));
    });
  });
};
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
