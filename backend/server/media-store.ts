import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import fs from "node:fs";
import path from "node:path";
import { mediaRoot } from "./db.ts";

interface R2Config {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  prefix: string;
}

function r2Config(): R2Config | null {
  const endpoint = process.env.R2_ENDPOINT?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  let prefix = process.env.R2_MEDIA_PREFIX ?? "gameday/media";
  while (prefix.startsWith("/")) prefix = prefix.slice(1);
  while (prefix.endsWith("/")) prefix = prefix.slice(0, -1);
  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    prefix: prefix ? `${prefix}/` : "",
  };
}

let client: S3Client | null = null;

function s3(config: R2Config): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return client;
}

export function usingR2(): boolean {
  return r2Config() !== null;
}

export function resetMediaStoreClient(): void {
  client = null;
}

export async function writeMediaObject(
  relativeKey: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  const config = r2Config();
  if (!config) {
    const target = path.join(mediaRoot(), relativeKey);
    await fs.promises.mkdir(path.dirname(target), { recursive: true });
    await fs.promises.writeFile(target, body);
    return target;
  }
  await s3(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: `${config.prefix}${relativeKey}`,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return relativeKey;
}

function relativeMediaKey(originalPath: string): string {
  const normalized = originalPath.split("\\").join("/");
  const marker = "/media/";
  if (normalized.includes(marker)) {
    return normalized.slice(normalized.indexOf(marker) + marker.length);
  }
  let root = mediaRoot().split("\\").join("/");
  while (root.endsWith("/")) root = root.slice(0, -1);
  if (normalized.startsWith(`${root}/`)) {
    return normalized.slice(root.length + 1);
  }
  let key = normalized;
  while (key.startsWith("/")) key = key.slice(1);
  return key;
}

export async function deleteMediaObjectDir(
  originalPath: string,
): Promise<void> {
  const key = relativeMediaKey(originalPath);
  const dirKey = path.posix.dirname(key);
  const config = r2Config();
  if (!config) {
    await fs.promises.rm(path.join(mediaRoot(), dirKey), {
      recursive: true,
      force: true,
    });
    return;
  }
  const prefix = `${config.prefix}${dirKey}/`;
  let continuationToken: string | undefined;
  do {
    const listed = await s3(config).send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        Prefix: prefix,
        ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
      }),
    );
    const keys = (listed.Contents ?? [])
      .map((item) => item.Key)
      .filter((k): k is string => Boolean(k));
    if (keys.length) {
      await s3(config).send(
        new DeleteObjectsCommand({
          Bucket: config.bucket,
          Delete: { Objects: keys.map((k) => ({ Key: k })), Quiet: true },
        }),
      );
    }
    continuationToken = listed.IsTruncated
      ? listed.NextContinuationToken
      : undefined;
  } while (continuationToken);
}

const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

export async function readMediaObject(
  relativeKey: string,
): Promise<{ body: Buffer; contentType: string } | null> {
  const config = r2Config();
  if (!config) return null;
  try {
    const result = await s3(config).send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: `${config.prefix}${relativeKey}`,
      }),
    );
    if (!result.Body) return null;
    const bytes = await result.Body.transformToByteArray();
    return {
      body: Buffer.from(bytes),
      contentType:
        result.ContentType ??
        CONTENT_TYPES[path.extname(relativeKey).toLowerCase()] ??
        "application/octet-stream",
    };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })
      ?.$metadata?.httpStatusCode;
    const name = (error as { name?: string }).name;
    if (status === 404 || name === "NoSuchKey") return null;
    throw error;
  }
}
