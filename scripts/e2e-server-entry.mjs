#!/usr/bin/env node

import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import v8 from "node:v8";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

function shutdown() {
  try {
    if (typeof v8.takeCoverage === "function") {
      v8.takeCoverage();
    }
  } catch (err) {
    console.error("[e2e-server-entry] v8.takeCoverage failed:", err);
  }
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

await import(resolve(repoRoot, "backend", "server.ts"));
