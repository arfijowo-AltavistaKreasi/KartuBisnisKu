export interface AdminAccessEnvironment {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_ADMIN_AUD?: string;
  CF_ACCESS_ALLOWED_EMAILS?: string;
}

export interface AdminIdentity {
  email: string;
}

interface AccessJwk extends JsonWebKey {
  kid?: string;
}

interface CachedKeys {
  issuer: string;
  expiresAt: number;
  keys: AccessJwk[];
}

let cachedKeys: CachedKeys | undefined;

export async function verifyCloudflareAccess(
  request: Request,
  environment: AdminAccessEnvironment,
): Promise<AdminIdentity | null> {
  const teamDomain = normalizeTeamDomain(environment.CF_ACCESS_TEAM_DOMAIN);
  const expectedAudiences = (environment.CF_ACCESS_AUD ?? "")
    .split(",")
    .map((audience) => audience.trim())
    .filter(Boolean);
  const allowedEmails = new Set(
    (environment.CF_ACCESS_ALLOWED_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
  const token = request.headers.get("cf-access-jwt-assertion");
  const headerEmail = request.headers.get("cf-access-authenticated-user-email");

  if (
    !teamDomain ||
    expectedAudiences.length === 0 ||
    allowedEmails.size === 0 ||
    !token ||
    !headerEmail
  ) {
    return null;
  }

  try {
    const segments = token.split(".");
    if (segments.length !== 3) return null;
    const [encodedHeader, encodedClaims, encodedSignature] = segments;
    if (!encodedHeader || !encodedClaims || !encodedSignature) return null;

    const header = decodeJsonSegment(encodedHeader);
    const claims = decodeJsonSegment(encodedClaims);
    const signature = decodeBase64Url(encodedSignature);
    if (!header || !claims || !signature || header["alg"] !== "RS256") return null;

    const kid = header["kid"];
    if (typeof kid !== "string") return null;

    const issuer = `https://${teamDomain}`;
    if (!isValidClaims(claims, issuer, expectedAudiences)) return null;

    const email = claims["email"];
    if (typeof email !== "string") return null;
    const normalizedEmail = email.trim().toLowerCase();
    if (
      normalizedEmail !== headerEmail.trim().toLowerCase() ||
      !allowedEmails.has(normalizedEmail)
    ) {
      return null;
    }

    const jwk = await findAccessKey(issuer, kid);
    if (!jwk) return null;

    const publicKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const signedContent = new TextEncoder().encode(`${encodedHeader}.${encodedClaims}`);
    const signatureBuffer = new ArrayBuffer(signature.byteLength);
    new Uint8Array(signatureBuffer).set(signature);
    const validSignature = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      signatureBuffer,
      signedContent,
    );
    return validSignature ? { email: normalizedEmail } : null;
  } catch {
    return null;
  }
}

function isValidClaims(
  claims: Record<string, unknown>,
  issuer: string,
  expectedAudiences: string[],
): boolean {
  const now = Math.floor(Date.now() / 1000);
  const expiration = claims["exp"];
  const notBefore = claims["nbf"];
  const audience = claims["aud"];

  const tokenAudiences = typeof audience === "string" ? [audience] : audience;
  const hasAudience =
    Array.isArray(tokenAudiences) &&
    expectedAudiences.some((expected) => tokenAudiences.includes(expected));

  return (
    claims["iss"] === issuer &&
    hasAudience &&
    typeof expiration === "number" &&
    expiration > now &&
    (typeof notBefore !== "number" || notBefore <= now)
  );
}

function normalizeTeamDomain(value: string | undefined): string | null {
  if (!value) return null;
  const domain = value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .toLowerCase();

  if (!/^[a-z0-9.-]+$/.test(domain) || !domain.endsWith(".cloudflareaccess.com")) {
    return null;
  }
  return domain;
}

export function getCloudflareAccessLoginUrl(
  request: Request,
  environment: AdminAccessEnvironment,
): string | null {
  const teamDomain = normalizeTeamDomain(environment.CF_ACCESS_TEAM_DOMAIN);
  const audience = environment.CF_ACCESS_ADMIN_AUD?.trim();
  if (!teamDomain || !audience) return null;

  const loginUrl = new URL(
    `/cdn-cgi/access/login/${encodeURIComponent(audience)}`,
    `https://${teamDomain}`,
  );
  loginUrl.searchParams.set("redirect_url", request.url);
  return loginUrl.toString();
}

function decodeJsonSegment(segment: string): Record<string, unknown> | null {
  try {
    const decoded = new TextDecoder().decode(decodeBase64Url(segment));
    const value: unknown = JSON.parse(decoded);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function findAccessKey(issuer: string, kid: string): Promise<AccessJwk | null> {
  const now = Date.now();
  if (!cachedKeys || cachedKeys.issuer !== issuer || cachedKeys.expiresAt <= now) {
    const response = await fetch(`${issuer}/cdn-cgi/access/certs`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload["keys"])) return null;
    const keys = payload["keys"].filter(isAccessJwk);
    cachedKeys = {
      issuer,
      expiresAt: now + 5 * 60 * 1000,
      keys,
    };
  }

  return cachedKeys.keys.find((key) => key.kid === kid) ?? null;
}

function isAccessJwk(value: unknown): value is AccessJwk {
  return (
    isRecord(value) &&
    value["kty"] === "RSA" &&
    typeof value["kid"] === "string" &&
    typeof value["n"] === "string" &&
    typeof value["e"] === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
