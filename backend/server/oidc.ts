interface YzAuthConfig {
  issuer: URL;
  slug: string;
  internalToken: string;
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
  const segments = issuerUrl.pathname.split("/").filter(Boolean);
  const slug = segments[segments.length - 1];
  if (!slug) return null;
  return { issuer: issuerUrl, slug, internalToken: token };
}

export function oidcConfigured(): boolean {
  return yzAuthConfig() !== null;
}

function internalUrl(config: YzAuthConfig, path: string): string {
  return `${config.issuer.origin}/internal/t/${encodeURIComponent(config.slug)}/${path}`;
}

export type YzAuthLoginResult = "success" | "invalid" | "unverified" | "error";

export async function authenticateWithYzAuth(
  email: string,
  password: string,
): Promise<YzAuthLoginResult> {
  const config = yzAuthConfig();
  if (!config) return "error";
  try {
    const response = await fetch(internalUrl(config, "authenticate"), {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.internalToken}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    if (response.ok) return "success";
    if (response.status === 401) return "invalid";
    if (response.status === 403) return "unverified";
    console.error("yz-auth authentication failed:", response.status);
    return "error";
  } catch (error) {
    console.error("yz-auth authentication request failed:", error);
    return "error";
  }
}

export async function inviteYzAuthAccount(email: string): Promise<boolean> {
  const config = yzAuthConfig();
  if (!config) return false;
  try {
    const response = await fetch(internalUrl(config, "accounts"), {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.internalToken}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ email }),
    });
    return response.ok;
  } catch (error) {
    console.error("yz-auth account invite failed:", error);
    return false;
  }
}
