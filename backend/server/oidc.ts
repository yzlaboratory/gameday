import crypto from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

interface OidcConfig {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
  jwks_uri: string;
  issuer: string;
  end_session_endpoint?: string;
}

interface PendingLogin {
  verifier: string;
  nonce: string;
  expiresAt: number;
}

const pending = new Map<string, PendingLogin>();
const PENDING_TTL_MS = 10 * 60 * 1000;

function oidcConfig(): OidcConfig | null {
  const issuer = process.env.YZ_AUTH_ISSUER?.trim();
  const clientId = process.env.YZ_AUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.YZ_AUTH_CLIENT_SECRET?.trim();
  const redirectUri = process.env.YZ_AUTH_REDIRECT_URI?.trim();
  if (!issuer || !clientId || !clientSecret || !redirectUri) return null;
  let normalizedIssuer = issuer;
  while (normalizedIssuer.endsWith("/")) {
    normalizedIssuer = normalizedIssuer.slice(0, -1);
  }
  return {
    issuer: normalizedIssuer,
    clientId,
    clientSecret,
    redirectUri,
  };
}

export function oidcConfigured(): boolean {
  return oidcConfig() !== null;
}

export function oidcSignupUrl(): string | null {
  const config = oidcConfig();
  return config ? `${config.issuer}/signup` : null;
}

let discoveryCache: { issuer: string; value: Promise<Discovery> } | null = null;

async function discovery(config: OidcConfig): Promise<Discovery> {
  if (discoveryCache?.issuer === config.issuer) return discoveryCache.value;
  const url = `${config.issuer}/.well-known/openid-configuration`;
  const value = (async () => {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`OIDC discovery failed with status ${response.status}`);
    }
    return (await response.json()) as Discovery;
  })();
  discoveryCache = { issuer: config.issuer, value };
  value.catch(() => {
    if (discoveryCache?.value === value) discoveryCache = null;
  });
  return value;
}

export function resetOidcCache(): void {
  discoveryCache = null;
  pending.clear();
}

function base64Url(input: Buffer): string {
  return input.toString("base64url");
}

export async function authorizationUrl(): Promise<string | null> {
  const config = oidcConfig();
  if (!config) return null;
  const meta = await discovery(config);
  const verifier = base64Url(crypto.randomBytes(48));
  const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
  const state = base64Url(crypto.randomBytes(32));
  const nonce = base64Url(crypto.randomBytes(32));
  const now = Date.now();
  for (const [key, entry] of pending) {
    if (entry.expiresAt <= now) pending.delete(key);
  }
  pending.set(state, { verifier, nonce, expiresAt: now + PENDING_TTL_MS });
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `${meta.authorization_endpoint}?${params.toString()}`;
}

export async function endSessionUrl(): Promise<string | null> {
  const config = oidcConfig();
  if (!config) return null;
  try {
    const meta = await discovery(config);
    if (!meta.end_session_endpoint) return null;
    const endSession = new URL(meta.end_session_endpoint);
    if (
      endSession.protocol !== "https:" ||
      endSession.origin !== new URL(config.issuer).origin
    ) {
      return null;
    }
    const origin = new URL(config.redirectUri).origin;
    const postLogoutPath =
      process.env.YZ_AUTH_POST_LOGOUT_PATH?.trim() || "/admin/login";
    endSession.searchParams.set("client_id", config.clientId);
    endSession.searchParams.set(
      "post_logout_redirect_uri",
      `${origin}${postLogoutPath}`,
    );
    return endSession.toString();
  } catch {
    return null;
  }
}

export interface OidcIdentity {
  email: string;
  subject: string;
}

export async function completeLogin(
  code: string,
  state: string,
): Promise<OidcIdentity | null> {
  const config = oidcConfig();
  if (!config) return null;
  const entry = pending.get(state);
  if (!entry || entry.expiresAt <= Date.now()) {
    pending.delete(state);
    return null;
  }
  pending.delete(state);
  const meta = await discovery(config);
  const issuerUrl = new URL(config.issuer);
  const tokenUrl = new URL(meta.token_endpoint);
  if (
    tokenUrl.protocol !== "https:" ||
    tokenUrl.origin !== issuerUrl.origin
  ) {
    return null;
  }
  const basic = Buffer.from(
    `${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`,
  ).toString("base64");
  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      code_verifier: entry.verifier,
    }),
  });
  if (!response.ok) return null;
  const tokens = (await response.json()) as {
    id_token?: string;
    access_token?: string;
  };
  if (!tokens.id_token) return null;
  const jwks = createRemoteJWKSet(new URL(meta.jwks_uri));
  const { payload } = await jwtVerify(tokens.id_token, jwks, {
    issuer: meta.issuer,
    audience: config.clientId,
  });
  if (payload.nonce !== entry.nonce) return null;
  if (typeof payload.sub !== "string") return null;

  if (typeof payload.email === "string") {
    if (payload.email_verified !== true) return null;
    return { email: payload.email.toLowerCase(), subject: payload.sub };
  }

  if (!tokens.access_token) return null;
  const userInfoUrl = new URL(meta.userinfo_endpoint);
  if (
    userInfoUrl.protocol !== "https:" ||
    userInfoUrl.origin !== issuerUrl.origin
  ) {
    return null;
  }
  const infoResponse = await fetch(userInfoUrl, {
    headers: {
      authorization: `Bearer ${tokens.access_token}`,
      accept: "application/json",
    },
  });
  if (!infoResponse.ok) return null;
  const info = (await infoResponse.json()) as {
    sub?: string;
    email?: unknown;
    email_verified?: unknown;
  };
  if (info.sub !== payload.sub || info.email_verified !== true) return null;
  if (typeof info.email !== "string") return null;
  return { email: info.email.toLowerCase(), subject: payload.sub };
}
