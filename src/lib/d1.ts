import type { D1Database } from "./admin-d1";
import { ensureSchema } from "./schema.server";

/** Bindings and secrets this Worker reads at runtime. */
export interface WorkerBindings {
  DB?: D1Database;
  /** Resend API key for automatic emails (Cloudflare secret name: API_KEY_RESEND). */
  API_KEY_RESEND?: string;
  /** Older secret name, kept as a fallback. */
  RESEND_API_KEY?: string;
  CRON_SECRET?: string;
  ADMIN_USERS?: string;
  JWT_SECRET?: string;
  /** Server-side key for the Gemini API; never sent to the browser. */
  GEMINI_API_KEY?: string;
  /** Newer Gemini key used as the main AI key. */
  Gemini_API_Key_New?: string;
  /** Supporting Gemini keys, tried when the main key fails. */
  KartuBisnisKu_2?: string;
  KartuBisnisKu_3?: string;
  KartuBisnisKu_4?: string;
  /** Backup AI providers, used when Gemini fails or is rate limited. */
  GROQ_API_KEY?: string;
  Groq_API_Key?: string;
  OPENROUTER_API_KEY?: string;
  NVIDIA_API_KEY?: string;
  /** Cloudflare Workers AI binding (env.AI), the last fallback. */
  AI?: unknown;
}

let capturedEnv: WorkerBindings = {};

/** The Worker entry gets its bindings as an argument; keep them for later requests. */
export function captureWorkerEnv(env: unknown): void {
  if (typeof env === "object" && env !== null) {
    capturedEnv = { ...capturedEnv, ...(env as WorkerBindings) };
  }
}

function processBindings(): WorkerBindings {
  if (typeof process === "undefined" || typeof process.env !== "object" || !process.env) return {};
  return process.env as unknown as WorkerBindings;
}

async function runtimeBindings(): Promise<WorkerBindings> {
  try {
    const moduleName = "cloudflare:workers";
    const cfWorkers = (await import(/* @vite-ignore */ moduleName)) as { env?: unknown };
    if (cfWorkers && typeof cfWorkers.env === "object" && cfWorkers.env !== null) {
      return cfWorkers.env as WorkerBindings;
    }
  } catch {
    // Not running on Cloudflare Workers (local dev, tests).
  }
  return {};
}

export async function workerBindings(): Promise<WorkerBindings> {
  return { ...processBindings(), ...capturedEnv, ...(await runtimeBindings()) };
}

/** The D1 database behind the DB binding in wrangler.jsonc. */
export async function getDB(): Promise<D1Database> {
  const bindings = await workerBindings();
  if (!bindings.DB) {
    throw new HttpError("Database Cloudflare D1 belum terhubung (binding DB).", 503);
  }
  // A fresh D1 database gets its tables here, so auth never fails on a missing table.
  await ensureSchema(bindings.DB);
  return bindings.DB;
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function jsonResponse(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/** A D1/driver failure as a readable hint instead of one generic sentence. */
function systemErrorDetail(error: unknown): { message: string; status: number } {
  const detail = error instanceof Error ? error.message : String(error);
  const missingTable = /no such table:\s*([\w.]+)/i.exec(detail);
  if (missingTable) {
    return {
      message: `Database belum siap: tabel ${missingTable[1]} belum ada. Coba lagi sebentar lagi.`,
      status: 503,
    };
  }
  const missingColumn = /no such column:\s*([\w.]+)/i.exec(detail);
  if (missingColumn) {
    return {
      message: `Database belum siap: kolom ${missingColumn[1]} belum ada. Hubungi admin.`,
      status: 503,
    };
  }
  const notNull = /NOT NULL constraint failed:\s*([\w.]+)/i.exec(detail);
  if (notNull) {
    return {
      message: `Data belum lengkap: kolom ${notNull[1]} wajib diisi. Coba lagi ya.`,
      status: 400,
    };
  }
  if (/SQLITE_CONSTRAINT/i.test(detail)) {
    return {
      message: "Data pesanan belum lengkap. Coba lagi ya.",
      status: 400,
    };
  }
  if (/pbkdf2/i.test(detail)) {
    return {
      message: "Verifikasi password gagal. Coba lagi.",
      status: 401,
    };
  }
  return {
    message: `Permintaan belum bisa diproses: ${detail.slice(0, 180) || "gangguan sistem"}. Coba lagi.`,
    status: 500,
  };
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return jsonResponse({ error: error.message }, error.status);
  console.error("D1 request failed", error);
  const { message, status } = systemErrorDetail(error);
  const detail = error instanceof Error ? error.message : String(error);
  return jsonResponse({ error: message, detail: detail.slice(0, 500) }, status);
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      throw new HttpError("Isi permintaan harus berupa objek JSON.", 400);
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError("Isi permintaan harus berupa JSON yang valid.", 400);
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addDaysIso(days: number, from: Date = new Date()): string {
  const date = new Date(from.getTime());
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  const values = hex.match(/.{2}/g) ?? [];
  return Uint8Array.from(values, (value) => Number.parseInt(value, 16));
}

export function randomHex(byteLength: number): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(byteLength)));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
}

/** Cloudflare Workers WebCrypto refuses more than 100,000 PBKDF2 iterations. */
const PASSWORD_ITERATIONS = 100_000;
/** Hashes made before this limit was found; verifyPassword still accepts them. */
const LEGACY_ITERATIONS = [120_000];

/**
 * Pure-JavaScript PBKDF2-HMAC-SHA256. Used for legacy hashes whose iteration
 * count exceeds the Cloudflare Workers limit, where crypto.subtle.deriveBits
 * would throw. HMAC itself is not subject to that limit.
 */
async function pbkdf2HmacSha256(
  password: string,
  salt: Uint8Array,
  iterations: number,
  keyLength: number,
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hLen = 32;
  const numBlocks = Math.ceil(keyLength / hLen);
  const output = new Uint8Array(numBlocks * hLen);
  for (let block = 1; block <= numBlocks; block++) {
    const saltBlock = new Uint8Array(salt.length + 4);
    saltBlock.set(salt);
    saltBlock[salt.length] = (block >>> 24) & 0xff;
    saltBlock[salt.length + 1] = (block >>> 16) & 0xff;
    saltBlock[salt.length + 2] = (block >>> 8) & 0xff;
    saltBlock[salt.length + 3] = block & 0xff;
    let u = new Uint8Array(await crypto.subtle.sign("HMAC", passwordKey, saltBlock));
    const t = new Uint8Array(u);
    for (let i = 2; i <= iterations; i++) {
      u = new Uint8Array(await crypto.subtle.sign("HMAC", passwordKey, u));
      for (let j = 0; j < hLen; j++) t[j] = (t[j] ?? 0) ^ (u[j] ?? 0);
    }
    output.set(t, (block - 1) * hLen);
  }
  return output.slice(0, keyLength);
}

export async function hashPassword(
  password: string,
  saltHex: string,
  iterations: number = PASSWORD_ITERATIONS,
): Promise<string> {
  // Fast path: native WebCrypto PBKDF2 (works in Node/tests and in Workers up to 100,000).
  if (iterations <= 100_000) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: hexToBytes(saltHex) as unknown as BufferSource,
        iterations,
        hash: "SHA-256",
      },
      key,
      256,
    );
    return bytesToHex(new Uint8Array(bits));
  }
  // Legacy high-iteration hashes: try native first (Node supports them), then
  // fall back to pure JS when the runtime rejects the iteration count.
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: hexToBytes(saltHex) as unknown as BufferSource,
        iterations,
        hash: "SHA-256",
      },
      key,
      256,
    );
    return bytesToHex(new Uint8Array(bits));
  } catch {
    const bytes = await pbkdf2HmacSha256(password, hexToBytes(saltHex), iterations, 32);
    return bytesToHex(bytes);
  }
}

export async function createPasswordRecord(
  password: string,
): Promise<{ hash: string; salt: string }> {
  const salt = randomHex(16);
  return { hash: await hashPassword(password, salt), salt };
}

function sameHash(candidate: string, hash: string): boolean {
  if (candidate.length !== hash.length) return false;
  let difference = 0;
  for (let i = 0; i < candidate.length; i++) {
    difference |= candidate.charCodeAt(i) ^ hash.charCodeAt(i);
  }
  return difference === 0;
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
): Promise<boolean> {
  if (sameHash(await hashPassword(password, salt), hash)) return true;
  for (const iterations of LEGACY_ITERATIONS) {
    if (sameHash(await hashPassword(password, salt, iterations), hash)) return true;
  }
  return false;
}
