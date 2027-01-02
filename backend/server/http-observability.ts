import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { context, trace } from "@opentelemetry/api";
import { logger } from "./logger.ts";
import { observeHttpRequest, recordRequestBusinessEvent } from "./metrics.ts";

const PAGE_ROUTES = [
  "/admin/news",
  "/admin/sponsors",
  "/admin/vorstand",
  "/admin/training",
  "/admin/admins",
  "/admin/public",
  "/admin/media",
  "/admin/login",
  "/admin/forgot",
  "/admin/reset",
  "/admin",
  "/news",
  "/spiele",
  "/training",
  "/impressum",
  "/datenschutzerklaerung",
];

export function normalizeRoute(req: Request): string {
  const routePath = req.route?.path ? `${req.baseUrl}${String(req.route.path)}` : "";
  if (routePath && !routePath.includes("*")) {
    return routePath;
  }
  const path = req.path.toLowerCase();
  if (path === "/") {
    return "/";
  }
  if (path.startsWith("/media/")) {
    return "/media";
  }
  if (path.includes(".")) {
    return "/static";
  }
  for (const prefix of PAGE_ROUTES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return prefix;
    }
  }
  return "/other";
}

export function requestObservability(req: Request, res: Response, next: NextFunction): void {
  const startedAt = process.hrtime.bigint();
  const requestId = randomUUID();
  const span = trace.getSpan(context.active());
  const spanContext = span?.spanContext();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const route = normalizeRoute(req);
    const status = res.statusCode;

    observeHttpRequest(req.method, route, status, durationMs / 1000);
    recordRequestBusinessEvent(req.method, route, status, req.body?.kind);

    const fields: Record<string, unknown> = {
      request_id: requestId,
      method: req.method,
      path: req.path,
      route,
      status,
      duration_ms: Math.round(durationMs * 1000) / 1000,
    };
    if (spanContext) {
      fields["trace_id"] = spanContext.traceId;
      fields["span_id"] = spanContext.spanId;
    }

    if (status >= 500) {
      logger.error(fields, "request failed");
    } else if (status >= 400) {
      logger.warn(fields, "request completed");
    } else {
      logger.info(fields, "request completed");
    }
  });

  next();
}
