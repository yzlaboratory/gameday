import {
  SamplingDecision,
  SpanKind,
  TraceFlags,
  isSpanContextValid,
  trace,
  type Attributes,
  type AttributeValue,
  type SpanContext,
} from "@opentelemetry/api";
import type {
  ReadableSpan,
  Sampler,
  SpanExporter,
} from "@opentelemetry/sdk-trace";

const REDACTED = "REDACTED";
const DROPPED_SERVER_PATHS = new Set(["/health", "/metrics"]);

function isSensitiveQueryKey(rawKey: string): boolean {
  let key = rawKey;
  try {
    key = decodeURIComponent(rawKey.replace(/\+/g, " "));
  } catch {
    key = rawKey;
  }
  const normalized = key.toLowerCase();
  return (
    normalized.includes("token") ||
    normalized.includes("secret") ||
    normalized.includes("password") ||
    normalized === "passwd" ||
    normalized === "key" ||
    normalized === "api_key" ||
    normalized === "apikey" ||
    normalized === "sig" ||
    normalized === "signature" ||
    normalized === "auth" ||
    normalized === "authorization"
  );
}

function redactQueryString(query: string): string {
  let changed = false;
  const pairs = query.split("&").map((pair) => {
    const separator = pair.indexOf("=");
    if (separator === -1) return pair;
    const rawKey = pair.slice(0, separator);
    if (!isSensitiveQueryKey(rawKey)) return pair;
    changed = true;
    return `${rawKey}=${REDACTED}`;
  });
  return changed ? pairs.join("&") : query;
}

export function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === "/") end -= 1;
  return value.slice(0, end);
}

export function redactSensitiveQuery(value: string): string {
  const fragmentIndex = value.indexOf("#");
  const withoutFragment =
    fragmentIndex === -1 ? value : value.slice(0, fragmentIndex);
  const fragment = fragmentIndex === -1 ? "" : value.slice(fragmentIndex);
  const queryIndex = withoutFragment.indexOf("?");
  if (queryIndex === -1) {
    const redacted = redactQueryString(withoutFragment);
    return redacted === withoutFragment ? value : `${redacted}${fragment}`;
  }
  const query = withoutFragment.slice(queryIndex + 1);
  const redactedQuery = redactQueryString(query);
  if (redactedQuery === query) return value;
  return `${withoutFragment.slice(0, queryIndex + 1)}${redactedQuery}${fragment}`;
}

function redactAttributeValue(
  value: AttributeValue | undefined,
): AttributeValue | undefined {
  if (typeof value === "string") return redactSensitiveQuery(value);
  if (Array.isArray(value)) {
    let changed = false;
    const redacted = value.map((item) => {
      if (typeof item !== "string") return item;
      const next = redactSensitiveQuery(item);
      if (next !== item) changed = true;
      return next;
    });
    return changed ? redacted : value;
  }
  return value;
}

export function redactAttributes(attributes: Attributes): Attributes {
  let changed = false;
  const redacted: Attributes = {};
  for (const [key, value] of Object.entries(attributes)) {
    const next = redactAttributeValue(value);
    if (next !== value) changed = true;
    redacted[key] = next;
  }
  return changed ? redacted : attributes;
}

function redactEvents(events: ReadableSpan["events"]): ReadableSpan["events"] {
  let changed = false;
  const redacted = events.map((event) => {
    if (!event.attributes) return event;
    const attributes = redactAttributes(event.attributes);
    if (attributes === event.attributes) return event;
    changed = true;
    return { ...event, attributes };
  });
  return changed ? redacted : events;
}

function cloneSpanWith<T extends ReadableSpan>(
  span: T,
  attributes: Attributes,
  events: ReadableSpan["events"],
): T {
  const clone = Object.assign(
    Object.create(Object.getPrototypeOf(span)),
    span,
  ) as T;
  Object.defineProperty(clone, "attributes", {
    value: attributes,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(clone, "events", {
    value: events,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  return clone;
}

export function redactSpan<T extends ReadableSpan>(span: T): T {
  const attributes = redactAttributes(span.attributes);
  const events = redactEvents(span.events);
  if (attributes === span.attributes && events === span.events) return span;
  return cloneSpanWith(span, attributes, events);
}

export function createRedactingExporter(exporter: SpanExporter): SpanExporter {
  return {
    export(spans, resultCallback) {
      exporter.export(
        spans.map((span) => redactSpan(span)),
        resultCallback,
      );
    },
    shutdown() {
      return exporter.shutdown();
    },
    forceFlush() {
      return exporter.forceFlush ? exporter.forceFlush() : Promise.resolve();
    },
  };
}

function requestPath(attributes: Attributes): string | null {
  const direct = attributes["url.path"];
  if (typeof direct === "string") return direct;
  const target = attributes["http.target"] ?? attributes["http.url"];
  if (typeof target !== "string") return null;
  try {
    return new URL(target, "http://localhost").pathname;
  } catch {
    return null;
  }
}

function parentDecision(parent: SpanContext): SamplingDecision {
  return parent.traceFlags === TraceFlags.SAMPLED
    ? SamplingDecision.RECORD_AND_SAMPLED
    : SamplingDecision.NOT_RECORD;
}

export const gamedaySampler: Sampler = {
  shouldSample(context, _traceId, _spanName, spanKind, attributes) {
    if (spanKind === SpanKind.SERVER) {
      const path = requestPath(attributes);
      if (path !== null && DROPPED_SERVER_PATHS.has(path)) {
        return { decision: SamplingDecision.NOT_RECORD };
      }
    }
    const parent = trace.getSpanContext(context);
    if (parent && isSpanContextValid(parent)) {
      return { decision: parentDecision(parent) };
    }
    return { decision: SamplingDecision.RECORD_AND_SAMPLED };
  },
  toString() {
    return "gamedaySampler";
  },
};
