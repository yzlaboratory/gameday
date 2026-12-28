import { describe, it, expect, afterEach, vi } from "vitest";
import express from "express";
import request from "supertest";
import instagramRoutes, {
  createInstagramFeedLoader,
} from "../../server/instagram.ts";
import { resetInstagramTokenCache } from "../../server/instagram-token.ts";

const originalToken = process.env.IG_ACCESS_TOKEN;

function testApp(options: Parameters<typeof instagramRoutes>[0] = {}) {
  const app = express();
  app.use("/api/instagram", instagramRoutes(options));
  return app;
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetInstagramTokenCache();
  if (originalToken === undefined) {
    delete process.env.IG_ACCESS_TOKEN;
  } else {
    process.env.IG_ACCESS_TOKEN = originalToken;
  }
});

describe("GET /api/instagram", () => {
  it("returns an empty list when the token is missing", async () => {
    delete process.env.IG_ACCESS_TOKEN;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get("/api/instagram");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rewrites media and child media URLs to the local proxy endpoint", async () => {
    process.env.IG_ACCESS_TOKEN = "test-token";
    const mediaUrl = "https://scontent-fra1-1.cdninstagram.com/a.jpg";
    const thumbUrl = "https://scontent-fra1-1.cdninstagram.com/t.jpg";
    const childUrl = "https://scontent-fra1-1.cdninstagram.com/c.mp4";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [{ id: "1" }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "1",
            media_url: mediaUrl,
            thumbnail_url: thumbUrl,
            children: {
              data: [{ media_url: childUrl, media_type: "VIDEO" }],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(testApp()).get("/api/instagram");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].media_url).toBe(
      `/api/instagram/media?url=${encodeURIComponent(mediaUrl)}`,
    );
    expect(res.body[0].thumbnail_url).toBe(
      `/api/instagram/media?url=${encodeURIComponent(thumbUrl)}`,
    );
    expect(res.body[0].children.data[0].media_url).toBe(
      `/api/instagram/media?url=${encodeURIComponent(childUrl)}`,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `https://graph.facebook.com/v22.0/17841429201354204/media?access_token=test-token`,
    );
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      "https://graph.facebook.com/v22.0/1?fields=",
    );
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).includes("graph.instagram.com"),
      ),
    ).toBe(false);
  });

  it("invalidates the token and retries once after an auth error", async () => {
    const getToken = vi
      .fn()
      .mockResolvedValueOnce("old-token")
      .mockResolvedValueOnce("new-token");
    const invalidateToken = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: 190, message: "expired" } }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [{ id: "1" }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "1", permalink: "https://ig/p" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(
      testApp({ getToken, invalidateToken }),
    ).get("/api/instagram");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "1", permalink: "https://ig/p" }]);
    expect(invalidateToken).toHaveBeenCalledTimes(1);
    expect(getToken).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("old-token");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("new-token");
  });
});

describe("createInstagramFeedLoader", () => {
  it("dedupes concurrent loads, serves cached items, and refreshes after the TTL", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-26T12:00:00Z"));
    try {
      let round = 0;
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/media?")) {
          round += 1;
          return new Response(
            JSON.stringify({ data: [{ id: `item-${round}` }] }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({ id: `item-${round}`, permalink: "https://ig/p" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      });
      vi.stubGlobal("fetch", fetchMock);
      const feed = createInstagramFeedLoader(
        { getToken: async () => "token", invalidateToken: vi.fn() },
        60_000,
      );

      expect(feed.peek()).toBeNull();
      const [first, second] = await Promise.all([feed.load(), feed.load()]);
      expect(first).toEqual(second);
      expect(feed.peek()).toEqual(first);
      expect(fetchMock).toHaveBeenCalledTimes(2);

      await feed.load();
      expect(fetchMock).toHaveBeenCalledTimes(2);

      vi.advanceTimersByTime(60_001);
      expect(feed.peek()).toBeNull();
      await feed.load();
      expect(fetchMock).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("GET /api/instagram/media", () => {
  it("rejects URLs on hosts other than the Instagram CDN", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/instagram/media?url=${encodeURIComponent("https://evil.example/a.jpg")}`,
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects non-https URLs", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/instagram/media?url=${encodeURIComponent("http://scontent.cdninstagram.com/a.jpg")}`,
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies an allowed image with cache and nosniff headers", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": "3",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp())
      .get(
        `/api/instagram/media?url=${encodeURIComponent("https://scontent-fra1-1.cdninstagram.com/a.jpg")}`,
      )
      .buffer(true);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("image/jpeg");
    expect(res.headers["cache-control"]).toContain("public, max-age=3600");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.body).toEqual(Buffer.from([1, 2, 3]));
  });

  it("rejects redirects to a non-allowed host", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { Location: "https://evil.example/a.jpg" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/instagram/media?url=${encodeURIComponent("https://scontent-fra1-1.cdninstagram.com/a.jpg")}`,
    );
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
