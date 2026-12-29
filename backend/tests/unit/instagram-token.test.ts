import { describe, expect, it } from "vitest";
import {
  getInstagramToken,
  invalidateInstagramTokenCache,
  parseInstagramToken,
} from "../../server/instagram-token.ts";

describe("parseInstagramToken", () => {
  it("parses a raw token string", () => {
    expect(parseInstagramToken("  IGAA-token  ")).toBe("IGAA-token");
  });

  it("rejects empty and placeholder values", () => {
    expect(parseInstagramToken("")).toBeNull();
    expect(parseInstagramToken("placeholder")).toBeNull();
    expect(parseInstagramToken(null)).toBeNull();
  });
});

describe("getInstagramToken", () => {
  it("uses IG_ACCESS_TOKEN when configured", async () => {
    await expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "env-token" } }),
    ).resolves.toBe("env-token");
    await expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "placeholder" } }),
    ).resolves.toBeNull();
    await expect(getInstagramToken({ env: {} })).resolves.toBeNull();
  });

  it("keeps serving the token after cache invalidation", async () => {
    const options = { env: { IG_ACCESS_TOKEN: "env-token" } };
    await expect(getInstagramToken(options)).resolves.toBe("env-token");
    invalidateInstagramTokenCache();
    await expect(getInstagramToken(options)).resolves.toBe("env-token");
  });
});
