#!/usr/bin/env node

import { readdirSync, statSync, existsSync, readFileSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { CoverageReport } from "monocart-coverage-reports";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const rawRoot = resolve(repoRoot, "coverage", "raw");
const outputDir = resolve(repoRoot, "coverage", "report");

function classifyRawDir(dir) {
  let files;
  try {
    files = readdirSync(dir).filter((f) => /^coverage-.+\.json$/.test(f));
  } catch {
    return null;
  }
  if (files.length === 0) return null;
  try {
    const sample = JSON.parse(readFileSync(resolve(dir, files[0]), "utf8"));
    if (Array.isArray(sample?.result)) return "node-v8";
    return "monocart-raw";
  } catch {
    return null;
  }
}

function discoverRawSources(root) {
  if (!existsSync(root)) return { monocart: [], nodeV8: [] };
  const monocart = [];
  const nodeV8 = [];
  const walk = (dir, depth) => {
    let st;
    try {
      st = statSync(dir);
    } catch {
      return;
    }
    if (!st.isDirectory()) return;
    const kind = classifyRawDir(dir);
    if (kind === "monocart-raw") {
      monocart.push(dir);
      return;
    }
    if (kind === "node-v8") {
      nodeV8.push(dir);
      return;
    }
    if (depth <= 0) return;
    for (const entry of readdirSync(dir)) {
      walk(resolve(dir, entry), depth - 1);
    }
  };
  for (const entry of readdirSync(root)) {
    walk(resolve(root, entry), 2);
  }
  return { monocart, nodeV8 };
}

const sources = discoverRawSources(rawRoot);
const inputDir = sources.monocart;
const nodeV8Dirs = sources.nodeV8;
if (inputDir.length === 0 && nodeV8Dirs.length === 0) {
  console.error(
    `[merge-coverage] no raw V8 coverage subdirs found under ${rawRoot}`,
  );
  console.error(
    "[merge-coverage] expected coverage/raw/{vitest,playwright,server-e2e}/coverage-*.json",
  );
  process.exit(2);
}

function normaliseSourcePath(filePath) {
  if (!filePath) return filePath;
  let p = filePath;
  if (p.startsWith("file://")) {
    try {
      p = fileURLToPath(p);
    } catch {
    }
  }
  if (p.startsWith(repoRoot + "/")) {
    p = relative(repoRoot, p);
  }
  const worktreeMatch = p.match(/\.claude\/worktrees\/[^/]+\/(.*)$/);
  if (worktreeMatch) p = worktreeMatch[1];
  return p;
}

function normaliseReportPath(filePath) {
  let p = normaliseSourcePath(filePath);
  const local = p.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/(.*)$/);
  if (local) p = local[1].replace(/^\/+/, "");
  return p;
}

const coverageOptions = {
  name: "Clubsoft unified coverage",
  inputDir,
  outputDir,
  baseDir: repoRoot,
  reports: [
    "v8",
    "json-summary",
    "console-summary",
  ],
  entryFilter: (entry) => {
    if (!entry?.url) return false;
    const url = entry.url;
    if (url.includes("/node_modules/")) return false;
    if (url.includes("/dist/")) return false;
    if (url.includes("/coverage/")) return false;
    if (/\.test\.[tj]sx?$|\.test\.mjs$/.test(url)) return false;
    if (/\.css(\?.*)?$/.test(url)) return false;
    return true;
  },
  sourceFilter: (sourcePath) => {
    if (!sourcePath) return false;
    const p = normaliseReportPath(sourcePath);
    if (p.includes("node_modules/")) return false;
    if (p.includes("/dist/")) return false;
    if (p.includes("/coverage/")) return false;
    if (/\.css(\?.*)?$/.test(p)) return false;
    if (
      /\.(svg|png|jpe?g|gif|webp|ico|avif|woff2?|ttf|otf|eot|json)$/.test(p)
    ) {
      return false;
    }
    if (/(^|\/)assets\/[^/]+\.(m?js|css)$/.test(p)) return false;
    if (/\.test\.[tj]sx?$|\.test\.mjs$/.test(p)) return false;
    return /(^|\/)(src|server|scripts|infrastructure)\//.test(p) || p === "server.ts";
  },
  sourcePath: (filePath) => normaliseReportPath(filePath),
  cleanCache: true,
  clean: true,
};

const allDirs = [...inputDir, ...nodeV8Dirs];
console.log(
  `[merge-coverage] merging ${allDirs.length} source(s):\n  - ${allDirs
    .map(
      (p) =>
        `${relative(repoRoot, p)} (${
          inputDir.includes(p) ? "monocart-raw" : "node-v8"
        })`,
    )
    .join("\n  - ")}`,
);

const report = new CoverageReport(coverageOptions);
for (const dir of nodeV8Dirs) {
  await report.addFromDir(dir);
}
const result = await report.generate();

const mergedSummary = resolve(outputDir, "coverage-summary.json");
const topSummary = resolve(repoRoot, "coverage", "coverage-summary.json");
if (existsSync(mergedSummary)) {
  const { copyFileSync } = await import("node:fs");
  copyFileSync(mergedSummary, topSummary);
  console.log(
    `[merge-coverage] merged summary copied to ${relative(repoRoot, topSummary)}`,
  );
}

console.log(
  `[merge-coverage] report at ${relative(repoRoot, result?.reportPath ?? outputDir)}`,
);
