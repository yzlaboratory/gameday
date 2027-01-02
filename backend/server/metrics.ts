import { createServer, type Server } from "node:http";
import { Counter, Histogram, Registry, collectDefaultMetrics } from "prom-client";

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

const httpRequestsTotal = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [registry],
});

const authEventsTotal = new Counter({
  name: "gameday_auth_events_total",
  help: "Gameday admin authentication and password reset events",
  labelNames: ["event"],
  registers: [registry],
});

const pageviewsTotal = new Counter({
  name: "gameday_pageviews_total",
  help: "Gameday tracked page views by tab bucket",
  labelNames: ["bucket"],
  registers: [registry],
});

const mediaUploadsTotal = new Counter({
  name: "gameday_media_uploads_total",
  help: "Gameday media uploads by kind",
  labelNames: ["kind"],
  registers: [registry],
});

const newsPublishedTotal = new Counter({
  name: "gameday_news_published_total",
  help: "Gameday news articles published",
  registers: [registry],
});

const httpRequestDurationSeconds = new Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [registry],
});

export function recordAuthEvent(event: string): void {
  authEventsTotal.inc({ event });
}

export function recordPageviewMetric(bucket: string): void {
  pageviewsTotal.inc({ bucket });
}

export function recordMediaUpload(kind: string): void {
  mediaUploadsTotal.inc({ kind });
}

export function recordNewsPublished(count = 1): void {
  newsPublishedTotal.inc(count);
}

export function observeHttpRequest(
  method: string,
  route: string,
  statusCode: number,
  durationSeconds: number,
): void {
  const labels = { method, route, status: String(statusCode) };
  httpRequestsTotal.inc(labels);
  httpRequestDurationSeconds.observe(labels, durationSeconds);
}

export function startMetricsServer(port = Number(process.env.METRICS_PORT ?? 9464)): Server {
  const server = createServer((request, response) => {
    if ((request.method === "GET" || request.method === "HEAD") && request.url === "/metrics") {
      void registry.metrics().then(
        (body) => {
          response.writeHead(200, { "Content-Type": registry.contentType });
          response.end(body);
        },
        () => {
          response.writeHead(500);
          response.end();
        },
      );
      return;
    }
    response.writeHead(404);
    response.end("not found");
  });

  server.on("error", (error) => {
    console.error(`metrics server error: ${String(error)}`);
  });
  server.listen(port, "0.0.0.0");
  return server;
}
