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
  it("uses IG_ACCESS_TOKEN when configured", () => {
    expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "env-token" } }),
    ).toBe("env-token");
    expect(
      getInstagramToken({ env: { IG_ACCESS_TOKEN: "placeholder" } }),
    ).toBeNull();
    expect(getInstagramToken({ env: {} })).toBeNull();
  });

  it("keeps serving the token after cache invalidation", () => {
    const options = { env: { IG_ACCESS_TOKEN: "env-token" } };
    expect(getInstagramToken(options)).toBe("env-token");
    invalidateInstagramTokenCache();
    expect(getInstagramToken(options)).toBe("env-token");
  });
});
