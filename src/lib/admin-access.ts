import type { D1Database } from "./admin-d1";
import { verifyPassword } from "./d1";

export interface AdminAccessEnvironment {
  ADMIN_USERS?: string;
  JWT_SECRET?: string;
  DB?: D1Database;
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

/** Reads the signed admin cookie and accepts secrets-admin or app_users.is_admin accounts. */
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

    const normalizedEmail = data.email.trim().toLowerCase();
    const users = parseAdminUsers(environment.ADMIN_USERS);
    if (Object.prototype.hasOwnProperty.call(users, normalizedEmail)) {
      return { email: normalizedEmail };
    }

    // A registered app_users account with is_admin = 1 may also hold the dashboard.
    if (await isRegisteredAdmin(environment.DB, normalizedEmail)) {
      return { email: normalizedEmail };
    }

    return null;
  } catch {
    return null;
  }
}

/** True when the email belongs to an app_users row with is_admin = 1. */
export async function isRegisteredAdmin(
  database: D1Database | undefined,
  email: string,
): Promise<boolean> {
  if (!database) return false;
  try {
    const row = await database
      .prepare("SELECT is_admin FROM app_users WHERE email = ?")
      .bind(email)
      .first<{ is_admin: number }>();
    return Number(row?.is_admin ?? 0) === 1;
  } catch (error) {
    console.error("Admin D1 check failed", error);
    return false;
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
        Location: "/admin/login?logout=1",
        "Set-Cookie": clearSessionCookie(),
        "Cache-Control": "no-store",
      },
    });
  }

  if (pathname === "/admin/login") {
    const redirectTarget = sanitizeRedirect(url.searchParams.get("redirect"));
    const secret = environment.JWT_SECRET?.trim();

    if (request.method === "POST") {
      const formData = await request.formData();
      const email = String(formData.get("email") ?? "")
        .trim()
        .toLowerCase();
      const password = String(formData.get("password") ?? "");
      const target = sanitizeRedirect(String(formData.get("redirect") ?? redirectTarget));

      if (!secret) {
        return loginPage(
          "Konfigurasi Error (500): secret JWT_SECRET belum diset di Worker. Tambahkan lewat Dashboard Cloudflare > Workers > Settings > Variables and Secrets.",
          target,
          500,
        );
      }

      const result = await authenticateAdmin(email, password, environment);
      if (result.ok) {
        const token = await createSessionToken(result.email, secret);
        return new Response(null, {
          status: 302,
          headers: {
            Location: target,
            "Set-Cookie": sessionCookie(token),
            "Cache-Control": "no-store",
          },
        });
      }

      return loginPage(result.message, target, 401, result.hint);
    }

    const existing = await verifyCloudflareAccess(request, environment);
    if (existing) {
      return new Response(null, {
        status: 302,
        headers: { Location: redirectTarget, "Cache-Control": "no-store" },
      });
    }

    const notice = url.searchParams.get("logout") ? "Kamu sudah keluar dari dashboard admin." : "";
    return loginPage("", redirectTarget, 200, notice);
  }

  return null;
}

interface LoginFailure {
  ok: false;
  message: string;
  hint?: string;
}

interface LoginSuccess {
  ok: true;
  email: string;
}

/** Password check against ADMIN_USERS first, then app_users rows with is_admin = 1. */
async function authenticateAdmin(
  email: string,
  password: string,
  environment: AdminAccessEnvironment,
): Promise<LoginSuccess | LoginFailure> {
  if (!email || !password) {
    return { ok: false, message: "Email dan password wajib diisi." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      message: `Format email belum benar: "${email}".`,
      hint: "Tulis email lengkap, contoh: admin@kartubisnisku.my.id",
    };
  }

  const database = environment.DB;
  if (database) {
    try {
      const row = await database
        .prepare("SELECT password_hash, password_salt, is_admin FROM app_users WHERE email = ?")
        .bind(email)
        .first<{ password_hash: string; password_salt: string; is_admin: number }>();
      if (row) {
        if (Number(row.is_admin) !== 1) {
          return {
            ok: false,
            message: `Akun ${email} terdaftar, tetapi belum berstatus admin.`,
            hint: "Minta admin lain mengaktifkan akun ini (is_admin = 1) melalui tab Pengguna.",
          };
        }
        if (await verifyPassword(password, row.password_hash, row.password_salt)) {
          return { ok: true, email };
        }
        return { ok: false, message: `Password salah untuk akun admin ${email}.` };
      }
    } catch (error) {
      console.error("Admin login D1 check failed", error);
    }
  }

  const users = parseAdminUsers(environment.ADMIN_USERS);
  if (Object.prototype.hasOwnProperty.call(users, email) && users[email] === password) {
    return { ok: true, email };
  }

  if (Object.keys(users).length > 0) {
    return {
      ok: false,
      message: `Email ${email} tidak terdaftar sebagai admin.`,
      hint: "Pakai email yang ada di secret ADMIN_USERS atau akun app_users dengan is_admin = 1.",
    };
  }

  return {
    ok: false,
    message: "Belum ada akun admin yang bisa dipakai.",
    hint: 'Set secret ADMIN_USERS (format JSON: {"email@domain.com":"password"}) atau aktifkan is_admin = 1 pada app_users.',
  };
}

function loginPage(
  errorMessage: string,
  redirectTo: string,
  status: number,
  infoMessage = "",
): Response {
  return new Response(renderLoginHtml({ errorMessage, infoMessage, redirectTo }), {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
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
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  if (value.startsWith("/admin/login") || value.startsWith("/admin/logout")) return "/dashboard";
  return value;
}

function sessionCookie(token: string): string {
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`;
}

function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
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

function renderLoginHtml({
  errorMessage,
  infoMessage,
  redirectTo,
}: {
  errorMessage: string;
  infoMessage: string;
  redirectTo: string;
}): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="manifest" href="/dashboard-manifest.json">
  <meta name="theme-color" content="#0f172a">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Admin KBK">
  <title>Login Admin - KartuBisnisKu</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f3f4f6; margin: 0; padding: 16px; }
    .card { background: #ffffff; padding: 28px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); width: 100%; max-width: 400px; }
    h2 { margin: 0 0 6px; font-size: 1.35rem; color: #111827; }
    p.sub { margin: 0 0 20px; font-size: 0.875rem; color: #6b7280; }
    label { display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 6px; }
    input { width: 100%; padding: 10px 12px; margin-bottom: 16px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.95rem; box-sizing: border-box; }
    input:focus { outline: none; border-color: #f6821f; box-shadow: 0 0 0 3px rgba(246,130,31,0.15); }
    button { width: 100%; padding: 11px; background: #f6821f; color: #ffffff; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; }
    button:hover { background: #e07112; }
    .err { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 12px; }
    .ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 10px 12px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 12px; }
    .hint { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; padding: 10px 12px; border-radius: 8px; font-size: 0.8rem; margin-bottom: 16px; }
    .help { margin-top: 18px; font-size: 0.78rem; color: #4b5563; line-height: 1.5; }
    .help strong { color: #111827; }
    .help code { background: #f3f4f6; padding: 1px 4px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Login Admin</h2>
    <p class="sub">Masuk ke Dashboard KartuBisnisKu</p>
    ${infoMessage ? `<div class="ok">${escapeHtml(infoMessage)}</div>` : ""}
    ${errorMessage ? `<div class="err">${escapeHtml(errorMessage)}</div>` : ""}
    <form method="POST" action="/admin/login">
      <input type="hidden" name="redirect" value="${escapeHtml(redirectTo)}">
      <label for="email">Email Admin</label>
      <input id="email" type="email" name="email" required autocomplete="email" placeholder="nama@domain.com">
      <label for="password">Password</label>
      <input id="password" type="password" name="password" required autocomplete="current-password" placeholder="Password akun admin">
      <button type="submit">Masuk</button>
    </form>
    <div class="help">
      <p><strong>Format:</strong> tulis email lengkap, contoh <code>admin@kartubisnisku.my.id</code>. Password peka huruf besar/kecil.</p>
      <p><strong>Arti pesan error:</strong><br>
        &bull; <em>Email belum benar</em> &rarr; periksa format email.<br>
        &bull; <em>Password salah</em> &rarr; periksa huruf besar/kecil, lalu coba lagi.<br>
        &bull; <em>Belum berstatus admin</em> &rarr; akun ada, tetapi <code>is_admin</code> belum 1.<br>
        &bull; <em>Konfigurasi Error</em> &rarr; secret <code>ADMIN_USERS</code> atau <code>JWT_SECRET</code> belum diset di Worker.</p>
      <p>Sesi berlaku 24 jam. Setelah masuk, tombol <strong>Logout Admin</strong> ada di kanan atas dashboard.</p>
    </div>
  </div>
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw-dashboard.js').catch(function () {});
      });
    }
  </script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
