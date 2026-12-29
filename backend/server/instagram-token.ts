const IG_ACCESS_TOKEN_ENV = "IG_ACCESS_TOKEN";
const PLACEHOLDER = "placeholder";

export interface InstagramTokenOptions {
  env?: Record<string, string | undefined>;
}

function envToken(env: Record<string, string | undefined>): string | null {
  const raw = env[IG_ACCESS_TOKEN_ENV]?.trim();
  if (!raw || raw === PLACEHOLDER) return null;
  return raw;
}

export function parseInstagramToken(
  secretString: string | null | undefined,
): string | null {
  if (!secretString) return null;
  const trimmed = secretString.trim();
  if (!trimmed) return null;
  return trimmed === PLACEHOLDER ? null : trimmed;
}

export function invalidateInstagramTokenCache(): void {
  return undefined;
}

export async function getInstagramToken(
  options: InstagramTokenOptions = {},
): Promise<string | null> {
  return envToken(options.env ?? process.env);
}
