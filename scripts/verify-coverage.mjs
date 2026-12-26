#!/usr/bin/env node

import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { diffCoverage } from "./coverage-diff.mjs";
import { readBaseline, writeBaseline } from "./coverage-baseline.mjs";

export function resolveGitDir(cwd) {
  const envDir = process.env.GIT_DIR;
  if (envDir) return resolve(cwd, envDir);
  const dotGit = resolve(cwd, ".git");
  try {
    if (statSync(dotGit).isDirectory()) return dotGit;
    const content = readFileSync(dotGit, "utf8").trim();
    const prefix = "gitdir:";
    if (content.startsWith(prefix)) {
      return resolve(cwd, content.slice(prefix.length).trim());
    }
  } catch {
    return dotGit;
  }
  return dotGit;
}

function stripTotal(s) {
  if (!s) return s;
  const { total, ...rest } = s;
  return rest;
}

export function runVerify({
  summaryPath,
  baselinePath,
  threshold = 0,
  updateBaseline = true,
  log = () => {},
  error = () => {},
}) {
  if (!existsSync(summaryPath)) {
    error(
      `[verify-coverage] missing ${summaryPath}; run vitest with --coverage first`,
    );
    return { exitCode: 2, regressions: [], informational: false };
  }
  const current = JSON.parse(readFileSync(summaryPath, "utf8"));
  const baseline = readBaseline(baselinePath);

  const result = diffCoverage({
    current: stripTotal(current),
    baseline: stripTotal(baseline),
    threshold,
  });

  if (result.informational) {
    log(
      "[verify-coverage] no baseline yet — capturing initial baseline (informational, no gate)",
    );
    if (updateBaseline) writeBaseline(baselinePath, current);
    return { exitCode: 0, regressions: [], informational: true };
  }

  if (result.regressions.length === 0) {
    log(`[verify-coverage] ok (threshold=${threshold}%)`);
    if (updateBaseline) writeBaseline(baselinePath, current);
    return { exitCode: 0, regressions: [], informational: false };
  }

  error(
    `[verify-coverage] regression in ${result.regressions.length} file(s):`,
  );
  for (const r of result.regressions) {
    error(
      `  ${r.file}: ${r.metric}.pct ${r.baseline} → ${r.current} (${r.delta.toFixed(2)})`,
    );
  }
  error(
    `[verify-coverage] threshold = ${threshold}%; reset cache with: rm ${baselinePath}`,
  );
  return {
    exitCode: result.exitCode,
    regressions: result.regressions,
    informational: false,
  };
}

export function parseArgs(argv) {
  const out = {};
  for (const a of argv) {
    if (a === "--no-update") out.updateBaseline = false;
    else if (a.startsWith("--baseline="))
      out.baselineOverride = a.slice("--baseline=".length);
    else if (a.startsWith("--tier=")) out.tier = a.slice("--tier=".length);
  }
  return out;
}

const isMain = (() => {
  try {
    const me = fileURLToPath(import.meta.url);
    return Boolean(process.argv[1]) && resolve(process.argv[1]) === me;
  } catch {
    return false;
  }
})();

if (isMain) {
  const here = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(here, "..");
  const args = parseArgs(process.argv.slice(2));

  let pkg;
  try {
    pkg = JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf8"));
  } catch {
    pkg = {};
  }
  const threshold = Number(pkg?.coverage?.threshold ?? 0);

  const summaryPath = resolve(repoRoot, "coverage", "coverage-summary.json");
  const baselineOverride =
    args.baselineOverride ?? process.env.COVERAGE_BASELINE;
  const baselineFile = args.tier
    ? `last-good-coverage.${args.tier}.json`
    : "last-good-coverage.json";
  const baselinePath = baselineOverride
    ? resolve(baselineOverride)
    : resolve(resolveGitDir(repoRoot), baselineFile);

  const noUpdateEnv =
    process.env.COVERAGE_NO_UPDATE &&
    process.env.COVERAGE_NO_UPDATE !== "0" &&
    process.env.COVERAGE_NO_UPDATE !== "false";
  const updateBaseline =
    args.updateBaseline !== false && !noUpdateEnv && !baselineOverride;

  const result = runVerify({
    summaryPath,
    baselinePath,
    threshold,
    updateBaseline,
    log: (...a) => console.log(...a),
    error: (...a) => console.error(...a),
  });
  process.exit(result.exitCode);
}
