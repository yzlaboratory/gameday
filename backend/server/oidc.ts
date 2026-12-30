import { logger } from "./logger.ts";
interface YzAuthConfig {
  issuer: URL;
  slug: string;
  internalToken: string;
}

const SLUG_PATTERN = /^[a-z][a-z0-9-]{1,62}$/;
const REQUEST_TIMEOUT_MS = 5000;

function issuerAllowed(issuer: URL): boolean {
  if (issuer.protocol === "https:") return true;
  return (
    process.env.NODE_ENV !== "production" &&
    (issuer.hostname === "localhost" || issuer.hostname === "127.0.0.1")
  );
}

function yzAuthConfig(): YzAuthConfig | null {
  const issuer = process.env.YZ_AUTH_ISSUER?.trim();
  const token = process.env.YZ_AUTH_INTERNAL_TOKEN?.trim();
  if (!issuer || !token) return null;
  let issuerUrl: URL;
  try {
    issuerUrl = new URL(issuer);
  } catch {
    return null;
  }
  if (!issuerAllowed(issuerUrl)) return null;
  const segments = issuerUrl.pathname.split("/").filter(Boolean);
  if (segments.length !== 2 || segments[0] !== "t") return null;
  const slug = segments[1];
  if (!slug || !SLUG_PATTERN.test(slug)) return null;
  return { issuer: issuerUrl, slug, internalToken: token };
}

export function oidcConfigured(): boolean {
  return yzAuthConfig() !== null;
}

function internalUrl(config: YzAuthConfig, path: string): string {
  return `${config.issuer.origin}/internal/t/${encodeURIComponent(config.slug)}/${path}`;
}

async function postInternal(
  config: YzAuthConfig,
  path: string,
  body: Record<string, string>,
  clientIp?: string,
): Promise<Response | null> {
  const headers: Record<string, string> = {
    authorization: `Bearer ${config.internalToken}`,
    "content-type": "application/json",
    accept: "application/json",
  };
  if (clientIp) headers["x-yz-client-ip"] = clientIp;
  try {
    return await fetch(internalUrl(config, path), {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    logger.error({ err: error, path }, "yz-auth request failed");
    return null;
  }
}

export type YzAuthLoginResult = "success" | "invalid" | "unverified" | "error";

export async function authenticateWithYzAuth(
  email: string,
  password: string,
  clientIp?: string,
): Promise<YzAuthLoginResult> {
  const config = yzAuthConfig();
  if (!config) return "error";
  const response = await postInternal(
    config,
    "authenticate",
    { email, password },
    clientIp,
  );
  if (!response) return "error";
  if (response.ok) return "success";
  if (response.status === 401 || response.status === 400) return "invalid";
  if (response.status === 403) return "unverified";
  logger.error({ status: response.status }, "yz-auth authentication failed");
  return "error";
}

export async function inviteYzAuthAccount(
  email: string,
  clientIp?: string,
  resetUrlBase?: string,
): Promise<boolean> {
  const config = yzAuthConfig();
  if (!config) return false;
  const body: Record<string, string> = { email };
  if (resetUrlBase) body.resetUrlBase = resetUrlBase;
  const response = await postInternal(config, "accounts", body, clientIp);
  return Boolean(response?.ok);
}

export async function requestYzPasswordReset(
  email: string,
  resetUrlBase: string,
  clientIp?: string,
): Promise<boolean> {
  const config = yzAuthConfig();
  if (!config) return false;
  const response = await postInternal(
    config,
    "password-reset",
    { email, resetUrlBase },
    clientIp,
  );
  return Boolean(response?.ok);
}

export type YzPasswordResetResult = "success" | "invalid_token" | "policy" | "error";

export async function consumeYzPasswordReset(
  token: string,
  password: string,
  clientIp?: string,
): Promise<YzPasswordResetResult> {
  const config = yzAuthConfig();
  if (!config) return "error";
  const response = await postInternal(
    config,
    "password-reset/consume",
    { token, password },
    clientIp,
  );
  if (!response) return "error";
  if (response.ok) return "success";
  if (response.status === 400) {
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error === "invalid_token") return "invalid_token";
      return "policy";
    } catch {
      return "policy";
    }
  }
  logger.error({ status: response.status }, "yz-auth password reset failed");
  return "error";
}

export async function disableYzAuthAccount(
  email: string,
  clientIp?: string,
): Promise<boolean> {
  const config = yzAuthConfig();
  if (!config) return false;
  const response = await postInternal(
    config,
    "accounts/disable",
    { email },
    clientIp,
  );
  return Boolean(response?.ok);
}
