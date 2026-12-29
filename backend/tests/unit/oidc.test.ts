import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import {
  authorizationUrl,
  completeLogin,
  endSessionUrl,
  oidcConfigured,
  oidcSignupUrl,
  resetOidcCache,
} from "../../server/oidc.ts";

const ISSUER = "https://auth.example.test/t/gameday";
const CLIENT_ID = "client-id";
const CLIENT_SECRET = "client-secret";
const REDIRECT_URI = "https://svthalexweiler.de/api/auth/callback";

const env = {
  YZ_AUTH_ISSUER: ISSUER,
  YZ_AUTH_CLIENT_ID: CLIENT_ID,
  YZ_AUTH_CLIENT_SECRET: CLIENT_SECRET,
  YZ_AUTH_REDIRECT_URI: REDIRECT_URI,
};

let originalEnv: NodeJS.ProcessEnv;

beforeEach(() => {
  originalEnv = { ...process.env };
  Object.assign(process.env, env);
  resetOidcCache();
});

afterEach(() => {
  process.env = originalEnv;
  resetOidcCache();
  vi.unstubAllGlobals();
});

function discoveryResponse() {
  return new Response(
    JSON.stringify({
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/auth`,
      token_endpoint: `${ISSUER}/token`,
      userinfo_endpoint: `${ISSUER}/me`,
      end_session_endpoint: `${ISSUER}/session/end`,
      jwks_uri: `${ISSUER}/jwks`,
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("oidc configuration", () => {
  it("reports configured state and signup url", () => {
    expect(oidcConfigured()).toBe(true);
    expect(oidcSignupUrl()).toBe(`${ISSUER}/signup`);
  });

  it("is disabled when any setting is missing", async () => {
    delete process.env.YZ_AUTH_CLIENT_SECRET;
    expect(oidcConfigured()).toBe(false);
    expect(oidcSignupUrl()).toBeNull();
    await expect(authorizationUrl()).resolves.toBeNull();
    await expect(completeLogin("code", "state")).resolves.toBeNull();
    await expect(endSessionUrl()).resolves.toBeNull();
  });

  it("builds an RP-initiated logout url", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => discoveryResponse()),
    );
    const url = new URL((await endSessionUrl())!);
    expect(url.origin).toBe("https://auth.example.test");
    expect(url.pathname).toBe("/t/gameday/session/end");
    expect(url.searchParams.get("client_id")).toBe(CLIENT_ID);
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe(
      "https://svthalexweiler.de/admin/login",
    );
  });
});

describe("oidc authorization + callback", () => {
  it("builds an authorization URL and completes login", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const jwk = { ...(await exportJWK(publicKey)), kid: "test-key" };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/.well-known/openid-configuration")) {
        return discoveryResponse();
      }
      if (url.endsWith("/jwks")) {
        return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
      }
      if (url.endsWith("/token")) {
        const body = init?.body as URLSearchParams;
        const nonce = body.get("code_verifier");
        expect(nonce).toBeTruthy();
        const token = await new SignJWT({
          nonce: (globalThis as { __lastNonce?: string }).__lastNonce,
        })
          .setProtectedHeader({ alg: "RS256", kid: "test-key" })
          .setSubject("subject-1")
          .setIssuer(ISSUER)
          .setAudience(CLIENT_ID)
          .setExpirationTime("5m")
          .sign(privateKey);
        return new Response(
          JSON.stringify({ id_token: token, access_token: "access-token" }),
          { status: 200 },
        );
      }
      if (url.endsWith("/me")) {
        expect(init?.headers).toMatchObject({
          authorization: "Bearer access-token",
        });
        return new Response(
          JSON.stringify({
            sub: "subject-1",
            email: "Admin@Example.org",
            email_verified: true,
          }),
          { status: 200 },
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const url = await authorizationUrl();
    expect(url).toBeTruthy();
    const authorize = new URL(url!);
    expect(authorize.origin).toBe("https://auth.example.test");
    expect(authorize.pathname).toBe("/t/gameday/auth");
    expect(authorize.searchParams.get("code_challenge_method")).toBe("S256");
    const state = authorize.searchParams.get("state")!;
    (globalThis as { __lastNonce?: string }).__lastNonce =
      authorize.searchParams.get("nonce") ?? undefined;

    const identity = await completeLogin("the-code", state);
    expect(identity).toEqual({
      email: "admin@example.org",
      subject: "subject-1",
    });

    expect(await completeLogin("the-code", state)).toBeNull();
  });

  it("rejects a token endpoint on another origin", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            issuer: ISSUER,
            authorization_endpoint: `${ISSUER}/auth`,
            token_endpoint: "https://evil.example/token",
            jwks_uri: `${ISSUER}/jwks`,
          }),
          { status: 200 },
        ),
      ),
    );
    const url = await authorizationUrl();
    const state = new URL(url!).searchParams.get("state")!;
    await expect(completeLogin("code", state)).resolves.toBeNull();
  });

  it("rejects a failed token response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith("/.well-known/openid-configuration")) {
          return discoveryResponse();
        }
        return new Response("invalid_grant", { status: 400 });
      }),
    );
    const url = await authorizationUrl();
    const state = new URL(url!).searchParams.get("state")!;
    await expect(completeLogin("code", state)).resolves.toBeNull();
  });
});
