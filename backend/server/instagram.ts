import { logger } from "./logger.ts";
import express, { type Router } from "express";
import {
  getInstagramToken,
  invalidateInstagramTokenCache,
} from "./instagram-token.ts";

const INSTAGRAM_USER_ID = "17841429201354204";
const GRAPH_API_BASE_URL = "https://graph.facebook.com/v22.0";
const INSTAGRAM_FIELDS =
  "caption,comments_count,id,like_count,media_url,permalink,thumbnail_url,timestamp,username,media_type,media_product_type,children{media_url,media_type}";
const ALLOWED_MEDIA_HOSTS = [
  /(^|\.)cdninstagram\.com$/i,
  /(^|\.)fbcdn\.net$/i,
];
const USER_AGENT =
  "svthalexweiler-website/1.0 (+https://svthalexweiler.de)";

interface InstagramListResponse {
  data?: { id: string }[];
  error?: { code?: number; message?: string; error_subcode?: number };
}

interface InstagramRouteOptions {
  getToken?: () => string | null | Promise<string | null>;
  invalidateToken?: () => void;
}

function isAuthError(response: InstagramListResponse): boolean {
  return response.error?.code === 190 || response.error?.code === 102;
}

async function fetchMediaList(
  token: string,
): Promise<{ ok: boolean; body: InstagramListResponse }> {
  const listUrl = `${GRAPH_API_BASE_URL}/${INSTAGRAM_USER_ID}/media?access_token=${encodeURIComponent(token)}`;
  const listRes = await fetch(listUrl);
  let body: InstagramListResponse = {};
  try {
    body = (await listRes.json()) as InstagramListResponse;
  } catch {
    body = {};
  }
  return { ok: listRes.ok, body };
}

function isAllowedMediaUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!ALLOWED_MEDIA_HOSTS.some((host) => host.test(url.hostname))) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

function proxiedMediaUrl(value: unknown): unknown {
  if (typeof value !== "string" || value.length === 0) return value;
  return `/api/instagram/media?url=${encodeURIComponent(value)}`;
}

function rewriteMediaItem(item: unknown): unknown {
  if (!item || typeof item !== "object") return item;
  const record = item as Record<string, unknown>;
  const output: Record<string, unknown> = { ...record };
  if ("media_url" in output) {
    output.media_url = proxiedMediaUrl(output.media_url);
  }
  if ("thumbnail_url" in output) {
    output.thumbnail_url = proxiedMediaUrl(output.thumbnail_url);
  }
  const children = record.children;
  if (
    children &&
    typeof children === "object" &&
    Array.isArray((children as { data?: unknown }).data)
  ) {
    const data = (children as { data: unknown[] }).data;
    output.children = {
      ...(children as Record<string, unknown>),
      data: data.map((child) => {
        if (!child || typeof child !== "object") return child;
        const childRecord = child as Record<string, unknown>;
        return {
          ...childRecord,
          media_url: proxiedMediaUrl(childRecord.media_url),
        };
      }),
    };
  }
  return output;
}

async function fetchAllowedMedia(
  url: URL,
  redirects = 0,
): Promise<Response> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "image/*,video/*;q=0.9,*/*;q=0.1",
    },
    redirect: "manual",
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location || redirects >= 2) {
      throw new Error("Instagram media redirect failed");
    }
    const next = isAllowedMediaUrl(new URL(location, url).toString());
    if (!next) throw new Error("Instagram media redirect host not allowed");
    return fetchAllowedMedia(next, redirects + 1);
  }
  return response;
}

export interface InstagramFeedLoader {
  load: () => Promise<unknown[]>;
  peek: () => unknown[] | null;
}

export function createInstagramFeedLoader(
  options: InstagramRouteOptions = {},
  cacheTtlMs = 5 * 60 * 1000,
): InstagramFeedLoader {
  const getToken = options.getToken ?? getInstagramToken;
  const invalidateToken =
    options.invalidateToken ?? invalidateInstagramTokenCache;
  let cached: { items: unknown[]; expiresAt: number } | null = null;
  let inflight: Promise<unknown[]> | null = null;

  async function fetchFeed(): Promise<unknown[]> {
    try {
      let token = await getToken();
      if (!token) return [];

      let list = await fetchMediaList(token);
      if (isAuthError(list.body)) {
        invalidateToken();
        const nextToken = await getToken();
        if (nextToken && nextToken !== token) {
          token = nextToken;
          list = await fetchMediaList(token);
        }
      }

      const listData = list.body;
      if (listData.error) {
        logger.error("Instagram API error: upstream API returned an error");
      }
      if (!listData.data?.length) return [];

      const details = await Promise.all(
        listData.data.map(async (item) => {
          const detailUrl = `${GRAPH_API_BASE_URL}/${item.id}?fields=${INSTAGRAM_FIELDS}&access_token=${encodeURIComponent(token)}`;
          const detailRes = await fetch(detailUrl);
          return detailRes.json();
        }),
      );

      return details.map(rewriteMediaItem);
    } catch (error) {
      logger.error({ err: error }, "Instagram API error");
      return [];
    }
  }

  return {
    peek: () =>
      cached && Date.now() < cached.expiresAt ? cached.items : null,
    load: () => {
      if (cached && Date.now() < cached.expiresAt) {
        return Promise.resolve(cached.items);
      }
      if (inflight) return inflight;
      inflight = fetchFeed()
        .then((items) => {
          cached = { items, expiresAt: Date.now() + cacheTtlMs };
          return items;
        })
        .finally(() => {
          inflight = null;
        });
      return inflight;
    },
  };
}

export default function instagramRoutes(
  options: InstagramRouteOptions = {},
  feed = createInstagramFeedLoader(options),
): Router {
  const router = express.Router();

  router.get("/", async (_req, res) => {
    res.json(await feed.load());
  });

  router.get("/media", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const target = isAllowedMediaUrl(rawUrl);
    if (!target) {
      res.status(400).json({ code: "bad_request", message: "Ungültige Medien-URL." });
      return;
    }
    try {
      const upstream = await fetchAllowedMedia(target);
      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status === 404 ? 404 : 502).end();
        return;
      }
      const contentType = upstream.headers.get("content-type") || "";
      if (!/^(image|video)\//i.test(contentType)) {
        res.status(502).end();
        return;
      }
      const length = Number(upstream.headers.get("content-length") || "0");
      if (Number.isFinite(length) && length > 25 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.send(buffer);
    } catch (error) {
      logger.error({ err: error }, "Instagram media proxy error");
      res.status(502).end();
    }
  });

  return router;
}
