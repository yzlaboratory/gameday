import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions";
import {
  createRedactingExporter,
  gamedaySampler,
  trimTrailingSlashes,
} from "./telemetry-policy.ts";

let sdk: NodeSDK | undefined;

const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;

if (endpoint) {
  const tracesEndpoint =
    process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ??
    `${trimTrailingSlashes(endpoint)}/v1/traces`;

  sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME ?? "gameday",
      [ATTR_SERVICE_VERSION]:
        process.env.OTEL_SERVICE_VERSION ?? process.env.APP_VERSION ?? "unknown",
    }),
    traceExporter: createRedactingExporter(
      new OTLPTraceExporter({ url: tracesEndpoint }),
    ),
    sampler: gamedaySampler,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-pino": { enabled: false },
      }),
    ],
  });

  sdk.start();
}

export async function shutdownTelemetry(): Promise<void> {
  if (!sdk) {
    return;
  }
  const current = sdk;
  sdk = undefined;
  await current.shutdown().catch(() => undefined);
}
