import express, { type Request, type Response } from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { handler as fupaHandler } from "./server/fupa.ts";
import {
  SITE_ORIGIN,
  injectMeta,
  resolvePageMeta,
  sitemapXml,
  type HeroVariants,
  type NewsMetaRow,
  type SitemapRow,
} from "./server/site-meta.ts";
import { openDb, dbPath, mediaRoot } from "./server/db.ts";
import { sweepExpiredSessions } from "./server/auth.ts";
import { helmetMiddleware, sessionMiddleware } from "./server/middleware.ts";
import analyticsRoutes from "./server/routes/analytics.ts";
import authRoutes from "./server/routes/auth.ts";
import mediaRoutes from "./server/routes/media.ts";
import newsRoutes, { runPublishTick } from "./server/routes/news.ts";
import sponsorRoutes from "./server/routes/sponsors.ts";
import vorstandRoutes from "./server/routes/vorstand.ts";
import trainingRoutes from "./server/routes/training.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir =
  path.basename(__dirname) === "dist-server"
    ? path.resolve(__dirname, "..")
    : __dirname;
const app = express();
const PORT = process.env.PORT || 4321;

fs.mkdirSync(path.dirname(dbPath()), { recursive: true });
fs.mkdirSync(mediaRoot(), { recursive: true });
const db = openDb(dbPath());

app.set("trust proxy", 1);
app.use(helmetMiddleware());
app.use(compression());
app.use(express.json({ limit: "512kb" }));
app.use(cookieParser());
app.use(sessionMiddleware(db));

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

async function callFupa(req: Request, res: Response): Promise<void> {
  try {
    const result = await fupaHandler({ rawPath: req.path });
    res
      .status(result.statusCode)
      .set(result.headers || {})
      .send(result.body);
  } catch (err) {
    console.error("FuPa proxy error:", err);
    res.status(200).json({ fetchedAt: null });
  }
}

app.get("/api/fupa/standings", callFupa);
app.get("/api/fupa/fixtures", callFupa);

interface InstagramListResponse {
  data?: { id: string }[];
}

app.get("/api/instagram", async (_req: Request, res: Response) => {
  try {
    const token = process.env.IG_ACCESS_TOKEN;
    if (!token || token === "placeholder") {
      res.json([]);
      return;
    }

    const userId = "17841429201354204";
    const listUrl = `https://graph.instagram.com/v22.0/${userId}/media?access_token=${token}`;
    const listRes = await fetch(listUrl);
    const listData = (await listRes.json()) as InstagramListResponse;

    if (!listData.data || !listData.data.length) {
      res.json([]);
      return;
    }

    const fields =
      "caption,comments_count,id,like_count,media_url,permalink,thumbnail_url,timestamp,username,media_type,media_product_type,children{media_url,media_type}";

    const details = await Promise.all(
      listData.data.map(async (item) => {
        const detailUrl = `https://graph.instagram.com/v22.0/${item.id}?fields=${fields}&access_token=${token}`;
        const detailRes = await fetch(detailUrl);
        return detailRes.json();
      }),
    );

    res.json(details);
  } catch (error) {
    console.error("Instagram API error:", error);
    res.json([]);
  }
});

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

app.get("/{*splat}", (req, res) => {
  if (path.extname(req.path)) {
    res.status(404).type("text/plain").send("Not found");
    return;
  }
  let meta;
  const newsMatch = req.path.match(/^\/news\/([^/]+)\/?$/);
  if (newsMatch) {
    let slug = newsMatch[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {
      slug = newsMatch[1];
    }
    const { news, heroVariants } = loadNewsMeta(slug);
    meta = resolvePageMeta({ pathname: req.path, news, heroVariants });
  } else {
    meta = resolvePageMeta({ pathname: req.path });
  }
  res.setHeader("Cache-Control", "no-cache");
  res.type("html").send(injectMeta(indexTemplate, meta));
});

setInterval(() => {
  try {
    runPublishTick(db);
  } catch (e) {
    console.error("publish tick:", e);
  }
  try {
    sweepExpiredSessions(db);
  } catch (e) {
    console.error("session sweep:", e);
  }
}, 60_000);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
