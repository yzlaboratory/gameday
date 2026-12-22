import {
  SecretsManagerClient,
  GetSecretValueCommand,
  PutSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const sm = new SecretsManagerClient();
const SECRET_ID = process.env.SECRET_ID;

function parseCurrentToken(secretString) {
  if (!secretString) return null;
  const trimmed = secretString.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed.access_token === "string" && parsed.access_token.trim()) {
        return parsed.access_token.trim();
      }
      if (typeof parsed.token === "string" && parsed.token.trim()) {
        return parsed.token.trim();
      }
      return null;
    } catch {
      return null;
    }
  }
  return trimmed;
}

export async function handler() {
  const { SecretString: currentSecret } = await sm.send(
    new GetSecretValueCommand({ SecretId: SECRET_ID }),
  );

  const currentToken = parseCurrentToken(currentSecret);

  if (!currentToken) {
    throw new Error("No valid token found in Secrets Manager");
  }

  const url = `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(currentToken)}`;
  const res = await fetch(url);
  const data = await res.json();
  const expiresInSeconds = Number(data.expires_in);

  if (
    !res.ok ||
    !data.access_token ||
    !Number.isFinite(expiresInSeconds) ||
    expiresInSeconds <= 0
  ) {
    const error = data?.error;
    const details = error
      ? `${error.code ?? ""}/${error.error_subcode ?? ""} ${error.message ?? ""}`.trim()
      : JSON.stringify(data);
    const hint =
      error?.code === 190
        ? " The token is expired or invalidated; generate a new long-lived token and store it in Secrets Manager."
        : "";
    const msg = `Token refresh failed: ${details}.${hint}`;
    console.error(msg);
    throw new Error(msg);
  }

  const expiresAt = new Date(
    Date.now() + expiresInSeconds * 1000,
  ).toISOString();

  await sm.send(
    new PutSecretValueCommand({
      SecretId: SECRET_ID,
      SecretString: JSON.stringify({
        access_token: data.access_token,
        expires_at: expiresAt,
      }),
    }),
  );

  const expiresInDays = Math.round(expiresInSeconds / 86400);
  console.log(
    `Token refreshed successfully. Expires in ${expiresInDays} days (${expiresAt}).`,
  );

  return {
    statusCode: 200,
    body: `Token refreshed. Expires in ${expiresInDays} days.`,
  };
}
