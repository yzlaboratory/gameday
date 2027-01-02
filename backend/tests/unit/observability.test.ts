import { describe, it, expect } from "vitest";
import type { Request } from "express";
import {
  observeHttpRequest,
  recordAuthEvent,
  recordMediaUpload,
  recordNewsPublished,
  recordPageviewMetric,
  recordRequestBusinessEvent,
  registry,
} from "../../server/metrics.ts";
import { normalizeRoute } from "../../server/http-observability.ts";
import { runPublishTick } from "../../server/routes/news.ts";
import type { Db } from "../../server/types.ts";

function fakeRequest(path: string, routePath: string, baseUrl = ""): Request {
  return { path, baseUrl, route: { path: routePath } } as unknown as Request;
}

describe("observability metrics", () => {
  it("records business and HTTP metrics", async () => {
    recordAuthEvent("custom_event");
    recordPageviewMetric("start");
    recordMediaUpload("news");
    recordNewsPublished(2);
    runPublishTick({
      prepare: () => ({ run: () => ({ changes: 3 }) }),
    } as unknown as Db);
    recordRequestBusinessEvent("POST", "/api/auth/login", 200);
    recordRequestBusinessEvent("POST", "/api/auth/login", 401);
    recordRequestBusinessEvent("POST", "/api/auth/login", 502);
    recordRequestBusinessEvent("POST", "/api/auth/forgot-password", 200);
    recordRequestBusinessEvent("POST", "/api/auth/reset-consume", 200);
    recordRequestBusinessEvent("POST", "/api/media/", 201, "sponsor");
    observeHttpRequest("GET", "/unit-test", 200, 0.01);

    const text = await registry.metrics();
    expect(text).toMatch(/gameday_auth_events_total\{event="login_success"\} 1/);
    expect(text).toMatch(/gameday_pageviews_total\{bucket="start"\} 1/);
    expect(text).toMatch(/gameday_media_uploads_total\{kind="news"\} 1/);
    expect(text).toMatch(/gameday_news_published_total 5/);
    expect(text).toMatch(/gameday_auth_events_total\{event="custom_event"\} 1/);
    expect(text).toMatch(/gameday_auth_events_total\{event="login_success"\} 1/);
    expect(text).toMatch(/gameday_auth_events_total\{event="login_failure"\} 1/);
    expect(text).toMatch(/gameday_auth_events_total\{event="login_upstream_error"\} 1/);
    expect(text).toMatch(/gameday_auth_events_total\{event="password_reset_requested"\} 1/);
    expect(text).toMatch(/gameday_auth_events_total\{event="password_reset_completed"\} 1/);
    expect(text).toMatch(/gameday_media_uploads_total\{kind="sponsor"\} 1/);
    expect(text).toMatch(/http_requests_total\{method="GET",route="\/unit-test",status="200"\} 1/);
  });

  it("normalizes SPA catch-all routes without high cardinality", () => {
    expect(normalizeRoute(fakeRequest("/news/abc", "/{*splat}"))).toBe("/news");
    expect(normalizeRoute(fakeRequest("/admin/news/42", "/{*splat}"))).toBe("/admin/news");
    expect(normalizeRoute(fakeRequest("/assets/app.js", "/{*splat}"))).toBe("/static");
    expect(normalizeRoute(fakeRequest("/media/pic.webp", "/{*splat}"))).toBe("/media");
    expect(normalizeRoute(fakeRequest("/unknown-page", "/{*splat}"))).toBe("/other");
    expect(normalizeRoute(fakeRequest("/", "/{*splat}"))).toBe("/");
    expect(normalizeRoute(fakeRequest("/fixtures", "/fixtures", "/api/fupa"))).toBe("/api/fupa/fixtures");
  });
});
