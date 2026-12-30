import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  authenticateWithYzAuth,
  consumeYzPasswordReset,
  disableYzAuthAccount,
  inviteYzAuthAccount,
  oidcConfigured,
  requestYzPasswordReset,
} from "../../server/oidc.ts";

const ISSUER = "https://auth.example.test/t/gameday";
const TOKEN = "internal-token";

let originalEnv: NodeJS.ProcessEnv;

beforeEach(() => {
  originalEnv = { ...process.env };
  process.env.YZ_AUTH_ISSUER = ISSUER;
  process.env.YZ_AUTH_INTERNAL_TOKEN = TOKEN;
});

afterEach(() => {
  process.env = originalEnv;
  vi.unstubAllGlobals();
});

describe("yz-auth api configuration", () => {
  it("is configured when issuer and token are present", () => {
    expect(oidcConfigured()).toBe(true);
  });

  it("is disabled when settings are missing or invalid", async () => {
    delete process.env.YZ_AUTH_INTERNAL_TOKEN;
    expect(oidcConfigured()).toBe(false);
    await expect(authenticateWithYzAuth("a@b.test", "pw")).resolves.toBe("error");
    await expect(inviteYzAuthAccount("a@b.test")).resolves.toBe(false);

    process.env.YZ_AUTH_INTERNAL_TOKEN = TOKEN;
    process.env.YZ_AUTH_ISSUER = "not a url";
    expect(oidcConfigured()).toBe(false);

    process.env.YZ_AUTH_ISSUER = "http://auth.example.test/t/gameday";
    expect(oidcConfigured()).toBe(false);

    process.env.YZ_AUTH_ISSUER = "https://auth.example.test/other/gameday";
    expect(oidcConfigured()).toBe(false);
  });
});

describe("authenticateWithYzAuth", () => {
  it("maps responses to login results and forwards the client ip", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(new Response("{}", { status: 401 }))
      .mockResolvedValueOnce(new Response("{}", { status: 403 }))
      .mockResolvedValueOnce(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      authenticateWithYzAuth("a@b.test", "pw", "198.51.100.1"),
    ).resolves.toBe("success");
    await expect(authenticateWithYzAuth("a@b.test", "pw")).resolves.toBe("invalid");
    await expect(authenticateWithYzAuth("a@b.test", "pw")).resolves.toBe("unverified");
    await expect(authenticateWithYzAuth("a@b.test", "pw")).resolves.toBe("error");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://auth.example.test/internal/t/gameday/authenticate",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "x-yz-client-ip": "198.51.100.1" }),
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("returns error when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(authenticateWithYzAuth("a@b.test", "pw")).resolves.toBe("error");
  });
});

describe("inviteYzAuthAccount", () => {
  it("posts an invite and reports success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(inviteYzAuthAccount("a@b.test")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://auth.example.test/internal/t/gameday/accounts",
      expect.objectContaining({ method: "POST" }),
    );

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    await expect(inviteYzAuthAccount("a@b.test")).resolves.toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(inviteYzAuthAccount("a@b.test")).resolves.toBe(false);
  });

  it("disables an account and reports failure", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(disableYzAuthAccount("a@b.test")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://auth.example.test/internal/t/gameday/accounts/disable",
      expect.objectContaining({ method: "POST" }),
    );
  });
});

describe("password reset via yz-auth", () => {
  it("requests a reset link and forwards the gameday reset url", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      requestYzPasswordReset("a@b.test", "https://svthalexweiler.de/admin/reset", "198.51.100.1"),
    ).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://auth.example.test/internal/t/gameday/password-reset",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "a@b.test",
          resetUrlBase: "https://svthalexweiler.de/admin/reset",
        }),
      }),
    );
  });

  it("maps password reset consume responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "invalid_token" }), { status: 400 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "password_policy" }), { status: 400 }),
      )
      .mockResolvedValueOnce(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(consumeYzPasswordReset("token", "new-password")).resolves.toBe("success");
    await expect(consumeYzPasswordReset("token", "new-password")).resolves.toBe("invalid_token");
    await expect(consumeYzPasswordReset("token", "new-password")).resolves.toBe("policy");
    await expect(consumeYzPasswordReset("token", "new-password")).resolves.toBe("error");
    await expect(
      consumeYzPasswordReset("token", "new-password"),
    ).resolves.toBe("error");
  });
});
