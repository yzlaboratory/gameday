import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from "@aws-sdk/client-secrets-manager";

export const IG_TOKEN_SECRET_ID_ENV = "IG_TOKEN_SECRET_ID";
const IG_ACCESS_TOKEN_ENV = "IG_ACCESS_TOKEN";
const PLACEHOLDER = "placeholder";
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

export interface InstagramTokenOptions {
  env?: Record<string, string | undefined>;
  secretId?: string;
  now?: () => number;
  ttlMs?: number;
  getSecret?: (secretId: string) => Promise<string | null>;
}

let cache: { key: string; token: string; expiresAt: number } | null = null;
let inFlight: Promise<string | null> | null = null;
let cacheVersion = 0;
let secretsClient: SecretsManagerClient | null = null;

function envToken(env: Record<string, string | undefined>): string | null {
  const raw = env[IG_ACCESS_TOKEN_ENV]?.trim();
  if (!raw || raw === PLACEHOLDER) return null;
  return raw;
}

function pickTokenValue(parsed: {
  access_token?: unknown;
  token?: unknown;
}): string | null {
  if (typeof parsed.access_token === "string") return parsed.access_token;
  if (typeof parsed.token === "string") return parsed.token;
  return null;
}

function tokenFromJson(trimmed: string): string | null {
  try {
    const parsed = JSON.parse(trimmed) as {
      access_token?: unknown;
      token?: unknown;
    };
    const value = pickTokenValue(parsed);
    if (!value) return null;
    const token = value.trim();
    return token && token !== PLACEHOLDER ? token : null;
  } catch {
    return null;
  }
}

export function parseInstagramToken(
  secretString: string | null | undefined,
): string | null {
  if (!secretString) return null;
  const trimmed = secretString.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) return tokenFromJson(trimmed);
  return trimmed === PLACEHOLDER ? null : trimmed;
}

async function readSecretString(secretId: string): Promise<string | null> {
  secretsClient ??= new SecretsManagerClient({
    region: process.env.AWS_REGION || "eu-central-1",
  });
  const result = await secretsClient.send(
    new GetSecretValueCommand({ SecretId: secretId }),
  );
  return result.SecretString ?? null;
}

export function invalidateInstagramTokenCache(): void {
  cache = null;
  inFlight = null;
  cacheVersion += 1;
}

export function resetInstagramTokenCache(): void {
  invalidateInstagramTokenCache();
  secretsClient = null;
}

export async function getInstagramToken(
  options: InstagramTokenOptions = {},
): Promise<string | null> {
  const env = options.env ?? process.env;
  const secretId = options.secretId ?? env[IG_TOKEN_SECRET_ID_ENV]?.trim();
  if (!secretId) return envToken(env);

  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS;
  const freshCache = cache?.key === secretId ? cache : null;
  if (freshCache && now() < freshCache.expiresAt) {
    return freshCache.token;
  }
  if (inFlight) return inFlight;

  const getSecret = options.getSecret ?? readSecretString;
  const version = cacheVersion;

  const load = async (): Promise<string | null> => {
    try {
      const raw = await getSecret(secretId);
      const token = parseInstagramToken(raw);
      if (token) {
        if (cacheVersion === version) {
          cache = { key: secretId, token, expiresAt: now() + ttlMs };
        }
        return token;
      }
      console.error("Instagram token secret is missing or invalid");
    } catch (error) {
      console.error("Failed to read Instagram token secret:", error);
    }
    const fallbackCache = cache?.key === secretId ? cache : null;
    if (fallbackCache) return fallbackCache.token;
    return envToken(env);
  };

  inFlight = load();
  try {
    return await inFlight;
  } finally {
    inFlight = null;
  }
}
