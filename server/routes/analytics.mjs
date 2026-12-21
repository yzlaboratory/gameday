import express from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware.mjs";
import { TAB_BUCKETS, bucketForPath, utcDay } from "../tab-views.mjs";

const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

function emptyCounts() {
  return Object.fromEntries(TAB_BUCKETS.map((bucket) => [bucket, 0]));
}

export function recordPageview(db, pathname, now = new Date()) {
  const bucket = bucketForPath(pathname);
  if (!bucket) return null;
  db.prepare(
    `INSERT INTO pageviews (day, bucket, count) VALUES (?, ?, 1)
     ON CONFLICT(day, bucket) DO UPDATE SET count = count + 1`,
  ).run(utcDay(now), bucket);
  return bucket;
}

export function readTabCounts(db, days = 7, now = new Date()) {
  const cutoff = utcDay(new Date(now.getTime() - (days - 1) * 86400000));
  const rows = db
    .prepare(
      "SELECT bucket, SUM(count) AS total FROM pageviews WHERE day >= ? GROUP BY bucket",
    )
    .all(cutoff);
  const counts = emptyCounts();
  for (const row of rows) {
    if (row.bucket in counts) counts[row.bucket] = Number(row.total);
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { ...counts, total };
}

export default function analyticsRoutes(db) {
  const router = express.Router();

  router.post("/view", trackLimiter, (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const pathname = typeof body.path === "string" ? body.path.slice(0, 200) : "";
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
