import { describe, expect, it, vi } from "vitest";
import {
  ROOT_CONTEXT,
  SamplingDecision,
  SpanKind,
  SpanStatusCode,
  TraceFlags,
  trace,
  type Attributes,
  type Context,
} from "@opentelemetry/api";
import type { ReadableSpan, SpanExporter } from "@opentelemetry/sdk-trace";
import {
  createRedactingExporter,
  gamedaySampler,
  redactSensitiveQuery,
  redactSpan,
  trimTrailingSlashes,
} from "../../server/telemetry-policy.ts";

const TRACE_ID = "a".repeat(32);
const SPAN_ID = "b".repeat(16);

function makeSpan(
  overrides: {
    attributes?: Attributes;
    events?: ReadableSpan["events"];
  } = {},
): ReadableSpan {
  return {
    name: "GET",
    kind: SpanKind.CLIENT,
    spanContext: () => ({
      traceId: TRACE_ID,
      spanId: SPAN_ID,
      traceFlags: TraceFlags.SAMPLED,
      isRemote: false,
    }),
    startTime: [0, 0],
    endTime: [1, 0],
    status: { code: SpanStatusCode.UNSET },
    attributes: overrides.attributes ?? {},
    links: [],
    events: overrides.events ?? [],
    duration: [1, 0],
    ended: true,
    resource: {} as ReadableSpan["resource"],
    instrumentationScope: { name: "test" },
    droppedAttributesCount: 0,
    droppedEventsCount: 0,
    droppedLinksCount: 0,
  } as ReadableSpan;
}

function sample(
  kind: SpanKind,
  attributes: Attributes,
  context: Context = ROOT_CONTEXT,
): SamplingDecision {
  return gamedaySampler.shouldSample(
    context,
    TRACE_ID,
    "GET",
    kind,
    attributes,
    [],
  ).decision;
}

function parentContext(traceFlags: number): Context {
  return trace.setSpanContext(ROOT_CONTEXT, {
    traceId: TRACE_ID,
    spanId: SPAN_ID,
    traceFlags,
    isRemote: false,
  });
}

describe("trimTrailingSlashes", () => {
  it("removes only trailing slashes", () => {
    expect(trimTrailingSlashes("http://alloy:4318///")).toBe(
      "http://alloy:4318",
    );
    expect(trimTrailingSlashes("http://alloy:4318")).toBe("http://alloy:4318");
    expect(trimTrailingSlashes("///")).toBe("");
    expect(trimTrailingSlashes("")).toBe("");
  });
});

describe("redactSensitiveQuery", () => {
  it("redacts sensitive query values in absolute URLs", () => {
    expect(
      redactSensitiveQuery(
        "https://graph.facebook.com/v22.0/123?fields=caption,id&access_token=secret&limit=5",
      ),
    ).toBe(
      "https://graph.facebook.com/v22.0/123?fields=caption,id&access_token=REDACTED&limit=5",
    );
    expect(
      redactSensitiveQuery(
        "https://example.test/callback?sig=abc&token=t#section",
      ),
    ).toBe("https://example.test/callback?sig=REDACTED&token=REDACTED#section");
  });

  it("redacts raw query strings and relative URLs", () => {
    expect(
      redactSensitiveQuery("fields=caption&access_token=secret&limit=5"),
    ).toBe("fields=caption&access_token=REDACTED&limit=5");
    expect(
      redactSensitiveQuery("/media?secret=abc&url=https%3A%2F%2Fcdn"),
    ).toBe("/media?secret=REDACTED&url=https%3A%2F%2Fcdn");
    expect(redactSensitiveQuery("access_token=secret&flag")).toBe(
      "access_token=REDACTED&flag",
    );
  });

  it("handles encoded and malformed query keys", () => {
    expect(
      redactSensitiveQuery(
        "client_secret=abc&access%5Ftoken=def&API_KEY=ghi&passwd=jkl&%E0%A4%A=raw",
      ),
    ).toBe(
      "client_secret=REDACTED&access%5Ftoken=REDACTED&API_KEY=REDACTED&passwd=REDACTED&%E0%A4%A=raw",
    );
  });

  it("leaves non-sensitive values unchanged", () => {
    const url =
      "https://example.test/api/instagram/media?url=https%3A%2F%2Fcdn";
    expect(redactSensitiveQuery(url)).toBe(url);
    expect(redactSensitiveQuery("/health?a=1&b=2")).toBe("/health?a=1&b=2");
    expect(redactSensitiveQuery("plain text")).toBe("plain text");
    expect(redactSensitiveQuery("a=1&flag#frag")).toBe("a=1&flag#frag");
  });
});

describe("redactSpan", () => {
  it("returns the original span when nothing needs redaction", () => {
    const span = makeSpan({
      attributes: {
        "url.path": "/api/instagram",
        "http.response.status_code": 200,
        tags: ["safe", 3],
        ratio: 0.5,
      },
      events: [
        { name: "no-attrs", time: [0, 0] },
        { name: "safe-event", time: [0, 0], attributes: { ok: true } },
      ],
    });
    expect(redactSpan(span)).toBe(span);
  });

  it("clones the span, redacts attributes and events, and preserves methods", () => {
    const span = makeSpan({
      attributes: {
        "url.full":
          "https://graph.facebook.com/v22.0/123?fields=caption,id&access_token=secret",
        "url.query": "fields=caption,id&access_token=secret",
        tags: ["access_token=secret", "safe", 3],
        "http.response.status_code": 200,
      },
      events: [
        { name: "no-attrs", time: [0, 0] },
        { name: "safe-event", time: [0, 0], attributes: { ok: true } },
        {
          name: "sensitive-event",
          time: [0, 0],
          attributes: { "url.full": "https://example.test/?token=abc" },
        },
      ],
    });
    const redacted = redactSpan(span);

    expect(redacted).not.toBe(span);
    expect(redacted.spanContext()).toEqual(span.spanContext());
    expect(redacted.attributes).toEqual({
      "url.full":
        "https://graph.facebook.com/v22.0/123?fields=caption,id&access_token=REDACTED",
      "url.query": "fields=caption,id&access_token=REDACTED",
      tags: ["access_token=REDACTED", "safe", 3],
      "http.response.status_code": 200,
    });
    expect(redacted.events[0]).toBe(span.events[0]);
    expect(redacted.events[1]).toBe(span.events[1]);
    expect(redacted.events[2]?.attributes).toEqual({
      "url.full": "https://example.test/?token=REDACTED",
    });
    expect(span.attributes["url.full"]).toContain("access_token=secret");
    expect(span.events[2]?.attributes?.["url.full"]).toContain("token=abc");
  });

  it("clones the span when only events need redaction", () => {
    const span = makeSpan({
      attributes: { "url.path": "/api/instagram" },
      events: [
        {
          name: "sensitive-event",
          time: [0, 0],
          attributes: { "url.query": "access_token=secret" },
        },
      ],
    });
    const redacted = redactSpan(span);
    expect(redacted).not.toBe(span);
    expect(redacted.attributes).toEqual({ "url.path": "/api/instagram" });
    expect(redacted.events[0]?.attributes).toEqual({
      "url.query": "access_token=REDACTED",
    });
  });
});

describe("createRedactingExporter", () => {
  it("redacts spans before handing them to the wrapped exporter", () => {
    const exported: ReadableSpan[] = [];
    const callback = vi.fn();
    const inner: SpanExporter = {
      export(spans, resultCallback) {
        exported.push(...spans);
        resultCallback({ code: 0 as never });
      },
      shutdown: vi.fn().mockResolvedValue(undefined),
      forceFlush: vi.fn().mockResolvedValue(undefined),
    };
    const exporter = createRedactingExporter(inner);
    const span = makeSpan({
      attributes: {
        "url.full": "https://graph.facebook.com/v22.0/123?access_token=secret",
        "url.path": "/v22.0/123",
      },
    });

    exporter.export([span], callback);

    expect(exported).toHaveLength(1);
    expect(exported[0]?.attributes).toEqual({
      "url.full": "https://graph.facebook.com/v22.0/123?access_token=REDACTED",
      "url.path": "/v22.0/123",
    });
    expect(callback).toHaveBeenCalledWith({ code: 0 });
    expect(span.attributes["url.full"]).toContain("access_token=secret");
  });

  it("delegates shutdown and forceFlush", async () => {
    const inner: SpanExporter = {
      export: vi.fn(),
      shutdown: vi.fn().mockResolvedValue(undefined),
      forceFlush: vi.fn().mockResolvedValue(undefined),
    };
    const exporter = createRedactingExporter(inner);

    await exporter.shutdown();
    await exporter.forceFlush?.();

    expect(inner.shutdown).toHaveBeenCalledTimes(1);
    expect(inner.forceFlush).toHaveBeenCalledTimes(1);

    const minimal: SpanExporter = {
      export: vi.fn(),
      shutdown: vi.fn().mockResolvedValue(undefined),
    };
    await expect(
      createRedactingExporter(minimal).forceFlush?.(),
    ).resolves.toBeUndefined();
  });
});

describe("gamedaySampler", () => {
  it("drops health and metrics server traces", () => {
    expect(sample(SpanKind.SERVER, { "url.path": "/health" })).toBe(
      SamplingDecision.NOT_RECORD,
    );
    expect(sample(SpanKind.SERVER, { "url.path": "/metrics" })).toBe(
      SamplingDecision.NOT_RECORD,
    );
    expect(sample(SpanKind.SERVER, { "http.target": "/health?probe=1" })).toBe(
      SamplingDecision.NOT_RECORD,
    );
    expect(
      sample(SpanKind.SERVER, {
        "http.url": "http://10.0.0.1:9464/metrics?x=1",
      }),
    ).toBe(SamplingDecision.NOT_RECORD);
    expect(
      sample(
        SpanKind.SERVER,
        { "url.path": "/health" },
        parentContext(TraceFlags.SAMPLED),
      ),
    ).toBe(SamplingDecision.NOT_RECORD);
  });

  it("samples application server traces and non-server spans", () => {
    expect(sample(SpanKind.SERVER, { "url.path": "/" })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.SERVER, { "url.path": "/api/instagram" })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.CLIENT, { "url.path": "/health" })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.SERVER, { "url.path": "/metrics/extra" })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.SERVER, {})).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.SERVER, { "http.target": 42 })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
    expect(sample(SpanKind.SERVER, { "http.url": "http://[" })).toBe(
      SamplingDecision.RECORD_AND_SAMPLED,
    );
  });

  it("follows the parent sampling decision for child spans", () => {
    expect(
      sample(SpanKind.INTERNAL, {}, parentContext(TraceFlags.SAMPLED)),
    ).toBe(SamplingDecision.RECORD_AND_SAMPLED);
    expect(sample(SpanKind.INTERNAL, {}, parentContext(TraceFlags.NONE))).toBe(
      SamplingDecision.NOT_RECORD,
    );
  });

  it("exposes a sampler name", () => {
    expect(gamedaySampler.toString()).toBe("gamedaySampler");
  });
});
