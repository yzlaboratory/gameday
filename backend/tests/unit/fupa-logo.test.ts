import { describe, it, expect, afterEach, vi } from "vitest";
import express from "express";
import request from "supertest";
import fupaLogoRoutes from "../../server/fupa-logo.ts";

function testApp() {
  const app = express();
  app.use("/api/fupa/logo", fupaLogoRoutes());
  return app;
}

const allowedLogo = "https://image.fupa.net/club/abc/100x100.png";
const logoPath = `/api/fupa/logo?url=${encodeURIComponent(allowedLogo)}`;

function imageResponse(
  bytes = [1, 2, 3],
  headers: Record<string, string> = {},
) {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: { "Content-Type": "image/png", ...headers },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GET /api/fupa/logo", () => {
  it("rejects hosts other than image.fupa.net", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/fupa/logo?url=${encodeURIComponent("https://evil.example/a.png")}`,
    );
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("bad_request");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects non-https URLs", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/fupa/logo?url=${encodeURIComponent("http://image.fupa.net/a.png")}`,
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects URLs with credentials", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(
      `/api/fupa/logo?url=${encodeURIComponent("https://u:p@image.fupa.net/a.png")}`,
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed and missing URLs", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const invalid = await request(testApp()).get(
      `/api/fupa/logo?url=${encodeURIComponent("not a url")}`,
    );
    const missing = await request(testApp()).get("/api/fupa/logo");
    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies an allowed logo with cache, nosniff, and sandbox headers", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(imageResponse());
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(logoPath).buffer(true);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("image/png");
    expect(res.headers["cache-control"]).toContain("public, max-age=86400");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-security-policy"]).toContain("sandbox");
    expect(res.body).toEqual(Buffer.from([1, 2, 3]));
    expect(fetchMock).toHaveBeenCalledWith(
      new URL(allowedLogo),
      expect.objectContaining({ redirect: "manual" }),
    );
  });

  it("follows redirects to allowed hosts", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { Location: "/club/def/100x100.png" },
        }),
      )
      .mockResolvedValueOnce(imageResponse());
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(logoPath).buffer(true);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(Buffer.from([1, 2, 3]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects redirects to a non-allowed host", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { Location: "https://evil.example/a.png" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await request(testApp()).get(logoPath);
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fails when a redirect has no location or chains too deeply", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const noLocation = vi.fn().mockResolvedValueOnce(
      new Response(null, { status: 302 }),
    );
    vi.stubGlobal("fetch", noLocation);
    expect((await request(testApp()).get(logoPath)).status).toBe(502);

    const redirect = () =>
      new Response(null, {
        status: 302,
        headers: { Location: "https://image.fupa.net/next.png" },
      });
    const tooMany = vi
      .fn()
      .mockResolvedValueOnce(redirect())
      .mockResolvedValueOnce(redirect())
      .mockResolvedValueOnce(redirect());
    vi.stubGlobal("fetch", tooMany);
    expect((await request(testApp()).get(logoPath)).status).toBe(502);
    expect(tooMany).toHaveBeenCalledTimes(3);
  });

  it("maps upstream failures to 404 and 502", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 })),
    );
    expect((await request(testApp()).get(logoPath)).status).toBe(404);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response(null, { status: 500 })),
    );
    expect((await request(testApp()).get(logoPath)).status).toBe(502);
  });

  it("rejects non-image upstream responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response("<html></html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );
    expect((await request(testApp()).get(logoPath)).status).toBe(502);
  });

  it("rejects logos that exceed the size limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        imageResponse([1], { "Content-Length": String(6 * 1024 * 1024) }),
      ),
    );
    expect((await request(testApp()).get(logoPath)).status).toBe(413);

    const oversized = new Uint8Array(5 * 1024 * 1024 + 1);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(oversized, {
          status: 200,
          headers: { "Content-Type": "image/png" },
        }),
      ),
    );
    expect((await request(testApp()).get(logoPath)).status).toBe(413);
  });

  it("returns 502 when the upstream fetch throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("network down")),
    );
    const res = await request(testApp()).get(logoPath);
    expect(res.status).toBe(502);
  });
});
