import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  IG_TOKEN_SECRET_ID_ENV,
  getInstagramToken,
  invalidateInstagramTokenCache,
  parseInstagramToken,
  resetInstagramTokenCache,
} from "../../server/instagram-token.ts";

const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  resetInstagramTokenCache();
  consoleError.mockClear();
});

afterEach(() => {
  resetInstagramTokenCache();
});

describe("parseInstagramToken", () => {
  it("parses a raw token string", () => {
    expect(parseInstagramToken("  IGAA-token  ")).toBe("IGAA-token");
  });

  it("parses JSON secrets with access_token or token", () => {
    expect(
      parseInstagramToken(
        JSON.stringify({ access_token: "IGAA-json", expires_at: "x" }),
      ),
    ).toBe("IGAA-json");
    expect(parseInstagramToken(JSON.stringify({ token: "IGAA-alt" }))).toBe(
      "IGAA-alt",
    );
  });

  it("rejects empty, placeholder and malformed values", () => {
    expect(parseInstagramToken("")).toBeNull();
    expect(parseInstagramToken("placeholder")).toBeNull();
    expect(parseInstagramToken("{bad json")).toBeNull();
    expect(parseInstagramToken(JSON.stringify({ other: "value" }))).toBeNull();
    expect(parseInstagramToken(JSON.stringify({ access_token: "placeholder" }))).toBeNull();
  });
});

describe("getInstagramToken", () => {
  it("uses IG_ACCESS_TOKEN when no secret id is configured", async () => {
    await expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "env-token" } }),
    ).resolves.toBe("env-token");
    await expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "placeholder" } }),
    ).resolves.toBeNull();
    await expect(getInstagramToken({ env: {} })).resolves.toBeNull();
  });

  it("reads and caches the token from Secrets Manager", async () => {
    let clock = 1_000;
    const getSecret = vi.fn().mockResolvedValue(
      JSON.stringify({ access_token: "secret-token" }),
    );
    const options = {
      env: { [IG_TOKEN_SECRET_ID_ENV]: "secret-name" },
      getSecret,
      now: () => clock,
      ttlMs: 1_000,
    };

    await expect(getInstagramToken(options)).resolves.toBe("secret-token");
    await expect(getInstagramToken(options)).resolves.toBe("secret-token");
    expect(getSecret).toHaveBeenCalledTimes(1);
    expect(getSecret).toHaveBeenCalledWith("secret-name");

    clock = 2_500;
    await expect(getInstagramToken(options)).resolves.toBe("secret-token");
    expect(getSecret).toHaveBeenCalledTimes(2);
  });

  it("re-reads the secret after cache invalidation", async () => {
    const getSecret = vi
      .fn()
      .mockResolvedValueOnce("old-token")
      .mockResolvedValueOnce("new-token");
    const options = {
      secretId: "secret-name",
      env: {},
      getSecret,
    };

    await expect(getInstagramToken(options)).resolves.toBe("old-token");
    invalidateInstagramTokenCache();
    await expect(getInstagramToken(options)).resolves.toBe("new-token");
    expect(getSecret).toHaveBeenCalledTimes(2);
  });

  it("falls back to the cached token when the secret read fails", async () => {
    let clock = 0;
    const getSecret = vi
      .fn()
      .mockResolvedValueOnce("cached-token")
      .mockRejectedValueOnce(new Error("access denied"));
    const options = {
      secretId: "secret-name",
      env: {},
      getSecret,
      now: () => clock,
      ttlMs: 100,
    };

    await expect(getInstagramToken(options)).resolves.toBe("cached-token");
    clock = 1_000;
    await expect(getInstagramToken(options)).resolves.toBe("cached-token");
    expect(consoleError).toHaveBeenCalled();
  });

  it("falls back to the env token when the secret has no valid token", async () => {
    await expect(
      getInstagramToken({
        secretId: "secret-name",
        env: { IG_ACCESS_TOKEN: "env-fallback" },
        getSecret: vi.fn().mockResolvedValue(null),
      }),
    ).resolves.toBe("env-fallback");
    expect(consoleError).toHaveBeenCalled();
  });
});
