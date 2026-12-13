import type { D1Database } from "./admin-d1";
import { ensureSchema } from "./schema.server";

/** Bindings and secrets this Worker reads at runtime. */
export interface WorkerBindings {
  DB?: D1Database;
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

export async function hashPassword(
  password: string,
  saltHex: string,
  iterations: number = PASSWORD_ITERATIONS,
): Promise<string> {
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
