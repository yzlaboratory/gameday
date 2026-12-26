#!/usr/bin/env node

import { spawn, spawnSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  mkdirSync,
  mkdtempSync,
  existsSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { runE2eServer } from "./e2e-server-lifecycle.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

function loadCredentials() {
  const path = resolve(homedir(), ".credentials");
  if (!existsSync(path)) return;
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.replace(/^\s*export\s+/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq);
    let value = line.slice(eq + 1);
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}
loadCredentials();

if (!process.env.PLAYWRIGHT_ADMIN_EMAIL && process.env.GAMEDAY_ADMIN_EMAIL) {
  process.env.PLAYWRIGHT_ADMIN_EMAIL = process.env.GAMEDAY_ADMIN_EMAIL;
}
if (
  !process.env.PLAYWRIGHT_ADMIN_PASSWORD &&
  process.env.GAMEDAY_ADMIN_PASSWORD
) {
  process.env.PLAYWRIGHT_ADMIN_PASSWORD = process.env.GAMEDAY_ADMIN_PASSWORD;
}

const PORT = process.env.E2E_PORT ?? "4322";
const providedDataDir = process.env.E2E_DATA_DIR;
const E2E_DATA_DIR =
  providedDataDir ?? mkdtempSync(resolve(tmpdir(), "gameday-e2e-"));
const dumpDir = resolve(repoRoot, "coverage", "raw", "server-e2e");
const dataDir = resolve(E2E_DATA_DIR);

if (providedDataDir && existsSync(dataDir)) {
  rmSync(dataDir, { recursive: true, force: true });
}
mkdirSync(resolve(dataDir, "media"), { recursive: true });

if (existsSync(dumpDir)) {
  rmSync(dumpDir, { recursive: true, force: true });
}
mkdirSync(dumpDir, { recursive: true });

if (process.env.E2E_SKIP_BUILD !== "1") {
  console.log("[run-e2e] building SPA with sourcemaps for coverage...");
  const build = spawnSync(
    process.execPath,
    [
      resolve(repoRoot, "node_modules", "vite", "bin", "vite.js"),
      "build",
      "--sourcemap=true",
    ],
    {
      cwd: repoRoot,
      stdio: "inherit",
    },
  );
  if (build.status !== 0) {
    console.error(`[run-e2e] vite build failed (${build.status})`);
    process.exit(build.status ?? 1);
  }
}

const baseUrl = `http://localhost:${PORT}`;

if (process.env.E2E_SKIP_PUBLIC_SEED !== "1") {
  const seedPublic = spawnSync(
    process.execPath,
    ["--import", "tsx", resolve(repoRoot, "scripts", "seed-local-demo.mjs")],
    {
      cwd: repoRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        DB_PATH: resolve(dataDir, "app.db"),
        MEDIA_ROOT: resolve(dataDir, "media"),
      },
    },
  );
  if (seedPublic.status !== 0) {
    console.error(`[run-e2e] public-data seed failed (${seedPublic.status})`);
    process.exit(seedPublic.status ?? 1);
  }
}

const adminEmail = process.env.PLAYWRIGHT_ADMIN_EMAIL;
const adminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD;
if (adminEmail && adminPassword) {
  const seedResult = spawnSync(
    process.execPath,
    ["--import", "tsx", resolve(repoRoot, "backend", "server", "seed-admin.ts"), adminEmail, adminPassword],
    {
      cwd: repoRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        DB_PATH: resolve(dataDir, "app.db"),
        MEDIA_ROOT: resolve(dataDir, "media"),
      },
    },
  );
  if (seedResult.status !== 0) {
    console.error(`[run-e2e] admin seed failed (${seedResult.status})`);
    process.exit(seedResult.status ?? 1);
  }
}

async function waitForReady() {
  const deadline = Date.now() + 30_000;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (res.status >= 200 && res.status < 500) return;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(
    `e2e server never came up at ${baseUrl}: ${lastErr?.message ?? "timeout"}`,
  );
}

async function runPlaywright() {
  return new Promise((resolvePromise, rejectPromise) => {
    const extra = process.argv.slice(2);
    const args = [
      resolve(repoRoot, "node_modules", "@playwright", "test", "cli.js"),
      "test",
      ...extra,
    ];
    const child = spawn(process.execPath, args, {
      cwd: repoRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        E2E_BASE_URL: baseUrl,
      },
    });
    child.once("exit", (code) => {
      if (code === 0) resolvePromise();
      else rejectPromise(new Error(`playwright exited ${code}`));
    });
    child.once("error", rejectPromise);
  });
}

const result = await runE2eServer({
  command: process.execPath,
  args: ["--import", "tsx", resolve(repoRoot, "scripts", "e2e-server-entry.mjs")],
  env: {
    PORT,
    DB_PATH: resolve(dataDir, "app.db"),
    MEDIA_ROOT: resolve(dataDir, "media"),
    IG_ACCESS_TOKEN: "placeholder",
  },
  dumpDir,
  timeoutMs: 5_000,
  readyTimeoutMs: 30_000,
  waitForReady,
  task: runPlaywright,
});

if (result.exitCode !== 0) {
  console.error(`[run-e2e] failed: ${result.error ?? "(no message)"}`);
}
process.exit(result.exitCode);
