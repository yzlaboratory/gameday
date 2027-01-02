import express, { type Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware.ts";
import {
  TAB_BUCKETS,
  bucketForPath,
  utcDay,
  type TabBucket,
} from "../tab-views.ts";
import { recordPageviewMetric } from "../metrics.ts";
import type { Db } from "../types.ts";

const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

function emptyCounts(): Record<TabBucket, number> {
  return Object.fromEntries(
    TAB_BUCKETS.map((bucket) => [bucket, 0]),
  ) as Record<TabBucket, number>;
}

export function recordPageview(
  db: Db,
  pathname: string,
  now = new Date(),
): TabBucket | null {
  const bucket = bucketForPath(pathname);
  if (!bucket) return null;
  db.prepare(
    `INSERT INTO pageviews (day, bucket, count) VALUES (?, ?, 1)
     ON CONFLICT(day, bucket) DO UPDATE SET count = count + 1`,
  ).run(utcDay(now), bucket);
  recordPageviewMetric(bucket);
  return bucket;
}

export function readTabCounts(
  db: Db,
  days = 7,
  now = new Date(),
): Record<TabBucket, number> & { total: number } {
  const cutoff = utcDay(new Date(now.getTime() - (days - 1) * 86400000));
  const rows = db
    .prepare(
      "SELECT bucket, SUM(count) AS total FROM pageviews WHERE day >= ? GROUP BY bucket",
    )
    .all(cutoff) as { bucket: string; total: number }[];
  const counts = emptyCounts();
  for (const row of rows) {
    if (row.bucket in counts) {
      counts[row.bucket as TabBucket] = Number(row.total);
    }
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { ...counts, total };
}

export default function analyticsRoutes(db: Db): Router {
  const router = express.Router();

  router.post("/view", trackLimiter, (req, res) => {
    const body: unknown =
      req.body && typeof req.body === "object" ? req.body : {};
    const pathname =
      typeof (body as { path?: unknown }).path === "string"
        ? ((body as { path: string }).path).slice(0, 200)
        : "";
    recordPageview(db, pathname);
    res.status(204).end();
  });

  router.get("/tabs", requireAuth, (req, res) => {
    const requested = Number(req.query.days);
    const days =
      Number.isInteger(requested) && requested > 0 && requested <= 3650
        ? requested
        : 7;
    res.json({ days, counts: readTabCounts(db, days) });
  });

  return router;
}
