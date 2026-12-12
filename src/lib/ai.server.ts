import type { D1Database } from "./admin-d1";
import { readSessionUser } from "./auth.server";
import { getDB, HttpError, nowIso, workerBindings } from "./d1";
import { activeTier } from "./pricing";
import { DESCRIPTION_MAX } from "./cards";

/** Model used for the copywriting helper. */
const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export const AI_TONES = ["Santai", "Profesional", "Persuasif"] as const;
export type AiTone = (typeof AI_TONES)[number];

/** FREE cards get a small daily taste; paid plans get a fair anti-spam limit. */
const FREE_DAILY_LIMIT = 2;
const PAID_DAILY_LIMIT = 30;
const PROMO_MAX = 80;

const SYSTEM_INSTRUCTION = [
  "Kamu adalah copywriter landing page untuk bisnis UMKM Indonesia.",
  "Tulis dalam bahasa Indonesia yang natural dan mudah dibaca, tanpa kata asing yang tidak perlu.",
  "Balas HANYA dengan JSON valid, tanpa markdown dan tanpa penjelasan tambahan.",
  'Bentuk JSON: {"bio": "...", "promo": "..."}',
  `bio: deskripsi bisnis yang menarik dan menjual, maksimal ${DESCRIPTION_MAX} karakter, tanpa tanda kutip ganda.`,
  `promo: teks banner promo singkat dengan ajakan bertindak (CTA), maksimal ${PROMO_MAX} karakter.`,
  "Jangan mengarang nomor telepon, alamat, atau harga yang tidak diberikan.",
].join("\n");

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

function jakartaDay(): string {
  const offset = 7 * 60 * 60 * 1000;
  return new Date(Date.now() + offset).toISOString().slice(0, 10);
}

function countKeyOf(userId: string | null, request: Request): string {
  if (userId) return `user:${userId}`;
  const ip =
    request.headers.get("CF-Connecting-IP") ?? request.headers.get("X-Forwarded-For") ?? "unknown";
  return `ip:${ip.split(",")[0]?.trim() || "unknown"}`;
}

async function readUsed(db: D1Database, key: string, day: string): Promise<number> {
  const row = await db
    .prepare("SELECT count FROM ai_copy_usage WHERE key = ? AND day = ?")
    .bind(key, day)
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

async function addUsed(db: D1Database, key: string, day: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO ai_copy_usage (key, day, count, updated_at) VALUES (?, ?, 1, ?)
       ON CONFLICT(key, day) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at`,
    )
    .bind(key, day, nowIso())
    .run();
}

function clean(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

function parseCopy(raw: string): { bio: string; promo: string } {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Gemini tidak mengembalikan JSON.");
  const parsed: unknown = JSON.parse(raw.slice(start, end + 1));
  if (typeof parsed !== "object" || parsed === null) throw new Error("JSON tidak valid.");
  const record = parsed as Record<string, unknown>;
  const bio = typeof record["bio"] === "string" ? clean(record["bio"], DESCRIPTION_MAX) : "";
  const promo = typeof record["promo"] === "string" ? clean(record["promo"], PROMO_MAX) : "";
  if (!bio) throw new Error("Bio kosong.");
  return { bio, promo };
}

async function askGemini(apiKey: string, prompt: string): Promise<{ bio: string; promo: string }> {
  const response = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 500,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Gemini request failed", response.status, detail.slice(0, 300));
    throw new HttpError("Fitur AI sedang sibuk. Coba lagi sebentar lagi.", 502);
  }

  const payload = (await response.json()) as GeminiResponse;
  const text =
    payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  try {
    return parseCopy(text);
  } catch (error) {
    console.error("Gemini returned unusable copy", error, text.slice(0, 300));
    throw new HttpError("AI belum bisa meracik teks. Coba lagi.", 502);
  }
}

export interface AiCopyResult {
  bio: string;
  promo: string;
  remaining: number;
}

function readText(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

/** Writes a bio and a promo for a card, within the daily limit of the caller's plan. */
export async function generateCopy(
  request: Request,
  body: Record<string, unknown>,
): Promise<AiCopyResult> {
  const key = (await workerBindings()).GEMINI_API_KEY;
  if (!key) {
    throw new HttpError(
      "Fitur AI sedang dalam konfigurasi. Coba lagi nanti atau isi deskripsi secara manual.",
      503,
    );
  }

  const business = readText(body, "namaBisnis").slice(0, 120);
  const field = readText(body, "bidangUsaha").slice(0, 120);
  const toneInput = readText(body, "tone");
  const tone = (AI_TONES as readonly string[]).includes(toneInput)
    ? (toneInput as AiTone)
    : "Santai";
  if (!business) throw new HttpError("Isi Nama Bisnis dulu supaya AI bisa meracik.", 400);

  const user = await readSessionUser(request);
  const plan = activeTier(user ? { tier: user.tier, expiresAt: user.expiresAt } : null);
  const limit = plan === "free" ? FREE_DAILY_LIMIT : PAID_DAILY_LIMIT;

  const db = await getDB();
  const day = jakartaDay();
  const quotaKey = countKeyOf(user?.id ?? null, request);
  const used = await readUsed(db, quotaKey, day);
  if (used >= limit) {
    throw new HttpError(
      plan === "free"
        ? `Batas ${FREE_DAILY_LIMIT} kali racik AI untuk paket FREE sudah habis hari ini. Upgrade ke PRO atau SUPER PRO untuk akses penuh.`
        : "Batas racik AI hari ini sudah habis. Coba lagi besok.",
      429,
    );
  }

  const prompt = [
    `Nama bisnis: ${business}`,
    field ? `Bidang usaha: ${field}` : "Bidang usaha: tidak disebutkan",
    `Gaya bahasa: ${tone}`,
    "Tulis bio dan promo untuk kartu nama digital bisnis ini.",
  ].join("\n");

  const copy = await askGemini(key, prompt);
  await addUsed(db, quotaKey, day);
  return { ...copy, remaining: Math.max(0, limit - used - 1) };
}
