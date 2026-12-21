import { cpSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(repoRoot, "dist-server", "server", "schema");
mkdirSync(dirname(target), { recursive: true });
cpSync(resolve(repoRoot, "backend", "server", "schema"), target, { recursive: true });
