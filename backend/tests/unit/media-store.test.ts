import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  deleteMediaObjectDir,
  readMediaObject,
  resetMediaStoreClient,
  usingR2,
  writeMediaObject,
} from "../../server/media-store.ts";

const mediaTmp = fs.mkdtempSync(path.join(os.tmpdir(), "gameday-media-store-"));
const r2Keys = [
  "R2_ENDPOINT",
  "R2_BUCKET",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_MEDIA_PREFIX",
];

let originalEnv: NodeJS.ProcessEnv;

beforeEach(() => {
  originalEnv = { ...process.env };
  process.env.MEDIA_ROOT = mediaTmp;
  for (const key of r2Keys) delete process.env[key];
  resetMediaStoreClient();
});

afterEach(() => {
  process.env = originalEnv;
  resetMediaStoreClient();
});

describe("media store local fallback", () => {
  it("uses the filesystem when R2 is not configured", async () => {
    expect(usingR2()).toBe(false);
    const stored = await writeMediaObject(
      "news/one/400w.webp",
      Buffer.from("image-bytes"),
      "image/webp",
    );
    expect(stored).toBe(path.join(mediaTmp, "news/one/400w.webp"));
    expect(fs.readFileSync(stored, "utf8")).toBe("image-bytes");
    await expect(readMediaObject("news/one/400w.webp")).resolves.toBeNull();
    await deleteMediaObjectDir(stored);
    expect(fs.existsSync(path.dirname(stored))).toBe(false);
  });

  it("deletes absolute paths and relative keys", async () => {
    const absolute = path.join(mediaTmp, "news/two/original.webp");
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, "x");
    await deleteMediaObjectDir(absolute);
    expect(fs.existsSync(path.dirname(absolute))).toBe(false);

    const relative = path.join(mediaTmp, "news/three/original.webp");
    fs.mkdirSync(path.dirname(relative), { recursive: true });
    fs.writeFileSync(relative, "y");
    await deleteMediaObjectDir("news/three/original.webp");
    expect(fs.existsSync(path.dirname(relative))).toBe(false);
  });
});

describe("media store configuration", () => {
  it("reports R2 as configured once all settings exist", () => {
    process.env.R2_ENDPOINT = "https://r2.example.test";
    process.env.R2_BUCKET = "bucket";
    process.env.R2_ACCESS_KEY_ID = "key";
    process.env.R2_SECRET_ACCESS_KEY = "secret";
    expect(usingR2()).toBe(true);
  });
});
