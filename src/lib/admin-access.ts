export interface AdminAccessEnvironment {
  ADMIN_USERS?: string;
  JWT_SECRET?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_ADMIN_AUD?: string;
  CF_ACCESS_ALLOWED_EMAILS?: string;
}

export interface AdminIdentity {
  email: string;
}

const COOKIE_NAME = "admin_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

export async function verifyCloudflareAccess(
  request: Request,
  environment: AdminAccessEnvironment,
): Promise<AdminIdentity | null> {
  const secret = environment.JWT_SECRET?.trim();
  if (!secret) return null;

  const cookieHeader = request.headers.get("Cookie") ?? "";
  const match = cookieHeader.match(/(?:^|;\s*)admin_session=([^;]+)/);
  if (!match || !match[1]) return null;

  const [encodedPayload, signature] = match[1].split(".");
  if (!encodedPayload || !signature) return null;

  try {
    const expectedSig = await signHmac(encodedPayload, secret);
    if (signature !== expectedSig) return null;

    const jsonStr = new TextDecoder().decode(decodeBase64Url(encodedPayload));
    const data = JSON.parse(jsonStr) as { email?: string; exp?: number };
    if (!data.email || typeof data.exp !== "number" || Date.now() > data.exp) {
      return null;
    }

    const users = parseAdminUsers(environment.ADMIN_USERS);
    const normalizedEmail = data.email.trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(users, normalizedEmail)) {
      return null;
    }

    return { email: normalizedEmail };
  } catch {
    return null;
  }
}

export function getCloudflareAccessLoginUrl(
  request: Request,
  _environment: AdminAccessEnvironment,
): string | null {
  const url = new URL(request.url);
  const loginUrl = new URL("/admin/login", url.origin);
  if (url.pathname !== "/admin/login" && url.pathname !== "/admin/logout") {
    loginUrl.searchParams.set("redirect", url.pathname + url.search);
  }
  return loginUrl.toString();
}

export async function handleCustomAdminAuthRoute(
  request: Request,
  environment: AdminAccessEnvironment,
): Promise<Response | null> {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/admin/logout") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/admin/login",
        "Set-Cookie": `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (pathname === "/admin/login") {
    const redirectTarget = sanitizeRedirect(url.searchParams.get("redirect"));

    if (request.method === "POST") {
      const formData = await request.formData();
      const email = String(formData.get("email") ?? "")
        .trim()
        .toLowerCase();
      const password = String(formData.get("password") ?? "").trim();
      const target = sanitizeRedirect(String(formData.get("redirect") ?? redirectTarget));

      const rawUsers = environment.ADMIN_USERS;
      const secret = environment.JWT_SECRET?.trim();

      if (!rawUsers) {
        return new Response(
          renderLoginHtml("Konfigurasi Error: Secret ADMIN_USERS tidak terbaca di Worker.", target),
          {
            status: 500,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          },
        );
      }

      if (!secret) {
        return new Response(
          renderLoginHtml("Konfigurasi Error: Secret JWT_SECRET tidak terbaca di Worker.", target),
          {
            status: 500,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          },
        );
      }

      const users = parseAdminUsers(rawUsers);
      const userCount = Object.keys(users).length;
      if (userCount === 0) {
        return new Response(
          renderLoginHtml("Konfigurasi Error: Format JSON ADMIN_USERS tidak valid.", target),
          {
            status: 500,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          },
        );
      }

      if (
        email &&
        Object.prototype.hasOwnProperty.call(users, email) &&
        users[email] === password
      ) {
        const token = await createSessionToken(email, secret);
        return new Response(null, {
          status: 302,
          headers: {
            Location: target,
            "Set-Cookie": `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`,
            "Cache-Control": "no-store",
          },
        });
      }

      return new Response(renderLoginHtml("Email atau password salah!", target), {
        status: 401,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    const existing = await verifyCloudflareAccess(request, environment);
    if (existing) {
      return new Response(null, {
        status: 302,
        headers: { Location: redirectTarget, "Cache-Control": "no-store" },
      });
    }

    return new Response(renderLoginHtml("", redirectTarget), {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return null;
}

function parseAdminUsers(raw: string | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const cleaned = raw.replace(/[\u201C\u201D]/g, '"').trim();
    const parsed = JSON.parse(cleaned) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    const normalized: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === "string") {
        normalized[key.trim().toLowerCase()] = val.trim();
      }
    }
    return normalized;
  } catch {
    return {};
  }
}

function sanitizeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/admin";
  if (value.startsWith("/admin/login") || value.startsWith("/admin/logout")) return "/admin";
  return value;
}

async function createSessionToken(email: string, secret: string): Promise<string> {
  const payloadObj = { email, exp: Date.now() + SESSION_TTL_MS };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const encodedPayload = encodeBase64Url(payloadBytes);
  const signature = await signHmac(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

async function signHmac(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return encodeBase64Url(new Uint8Array(sigBuffer));
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function renderLoginHtml(errorMessage: string, redirectTo: string): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Login Admin - KartuBisnisKu</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f3f4f6; margin: 0; padding: 16px; }
    .card { background: #ffffff; padding: 28px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); width: 100%; max-width: 360px; }
    h2 { margin: 0 0 6px; font-size: 1.35rem; color: #111827; }
    p.sub { margin: 0 0 20px; font-size: 0.875rem; color: #6b7280; }
    label { display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 6px; }
    input { width: 100%; padding: 10px 12px; margin-bottom: 16px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.95rem; box-sizing: border-box; }
    input:focus { outline: none; border-color: #f6821f; box-shadow: 0 0 0 3px rgba(246,130,31,0.15); }
    button { width: 100%; padding: 11px; background: #f6821f; color: #ffffff; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; }
    button:hover { background: #e07112; }
    .err { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Login Admin</h2>
    <p class="sub">Masuk ke Dashboard KartuBisnisKu</p>
    ${errorMessage ? `<div class="err">${errorMessage}</div>` : ""}
    <form method="POST" action="/admin/login">
      <input type="hidden" name="redirect" value="${redirectTo}">
      <label for="email">Email Admin</label>
      <input id="email" type="email" name="email" required autocomplete="email" placeholder="nama@gmail.com">
      <label for="password">Password</label>
      <input id="password" type="password" name="password" required autocomplete="current-password" placeholder="••••••••">
      <button type="submit">Masuk</button>
    </form>
  </div>
</body>
</html>`;
}
