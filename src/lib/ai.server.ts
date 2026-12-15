import type { D1Database } from "./admin-d1";
import { readSessionUser } from "./auth.server";
import { getDB, HttpError, nowIso, workerBindings } from "./d1";
import type { WorkerBindings } from "./d1";
import { activeTier } from "./pricing";
import { DESCRIPTION_MAX, readableOn } from "./cards";
import { customThemeSchema } from "./card-schema";
import { BUTTON_RADII, normalizeCustomTheme, type CustomTheme } from "./templates";

/** Model used first for the AI helpers. */
const GEMINI_MODEL = "gemini-2.5-flash";
/** Keys differ in which models they may open, so a 404 moves to the next name instead of failing. */
const GEMINI_MODELS = [GEMINI_MODEL, "gemini-2.0-flash", "gemini-2.5-flash-lite"];
const GEMINI_URL = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

/** Collects every Gemini key the Worker has, in priority order (newest first). */
function collectAiKeys(bindings: WorkerBindings): string[] {
  const providerPriority: Record<string, number> = {
    gemini: 0,
    groq: 1,
    openrouter: 2,
    nvidia: 3,
  };
  return [
    bindings.Gemini_API_Key_New,
    bindings.GEMINI_API_KEY,
    bindings.KartuBisnisKu_2,
    bindings.KartuBisnisKu_3,
    bindings.KartuBisnisKu_4,
    bindings.GROQ_API_KEY,
    bindings.Groq_API_Key,
    bindings.OPENROUTER_API_KEY,
    bindings.NVIDIA_API_KEY,
  ]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean)
    .sort((a, b) => {
      const pa = providerPriority[detectProvider(a) ?? ""] ?? 9;
      const pb = providerPriority[detectProvider(b) ?? ""] ?? 9;
      return pa - pb;
    });
}

export const AI_TONES = ["Santai", "Profesional", "Persuasif"] as const;
export type AiTone = (typeof AI_TONES)[number];

/** Daily AI copy limits per plan: FREE 2, PRO 10, SUPER PRO 30. */
const FREE_DAILY_LIMIT = 2;
const PRO_DAILY_LIMIT = 10;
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

/** POSTs to Gemini, trying the next model name only when the current one is not found. */
async function geminiRequest(
  apiKey: string,
  body: Record<string, unknown>,
): Promise<GeminiResponse> {
  let status = 0;
  let detail = "";
  for (const model of GEMINI_MODELS) {
    const response = await fetch(`${GEMINI_URL(model)}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return (await response.json()) as GeminiResponse;
    status = response.status;
    detail = await response.text().catch(() => "");
    if (status !== 404) break;
  }
  console.error("Gemini request failed", status, detail.slice(0, 300));
  throw geminiFailure(status);
}

/** A specific error for each Gemini status, so a bad key is not hidden behind "sibuk". */
function geminiFailure(status: number): HttpError {
  if (status === 400 || status === 401 || status === 403) {
    return new HttpError(
      `Kunci AI ditolak (kode ${status}). Minta admin memeriksa secret GEMINI_API_KEY.`,
      503,
    );
  }
  if (status === 404) {
    return new HttpError(
      "Model AI belum tersedia untuk kunci ini. Minta admin memeriksa secret GEMINI_API_KEY di Worker.",
      503,
    );
  }
  if (status === 429) {
    return new HttpError("Kuota AI hari ini habis. Coba lagi besok.", 429);
  }
  return new HttpError(`Fitur AI sedang sibuk (kode ${status}). Coba lagi sebentar lagi.`, 502);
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
  // UPDATE then INSERT instead of ON CONFLICT: an older table may have no unique key.
  const updated = await db
    .prepare("UPDATE ai_copy_usage SET count = count + 1, updated_at = ? WHERE key = ? AND day = ?")
    .bind(nowIso(), key, day)
    .run();
  if (Number(updated.meta?.changes ?? 0) > 0) return;
  await db
    .prepare("INSERT INTO ai_copy_usage (key, day, count, updated_at) VALUES (?, ?, 1, ?)")
    .bind(key, day, nowIso())
    .run();
}

function clean(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

function parseCopy(raw: string): { bio: string; promo: string } {
  const text = raw.replace(/```(?:json)?/gi, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const parsed: unknown = JSON.parse(text.slice(start, end + 1));
      if (typeof parsed === "object" && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        const bio = typeof record["bio"] === "string" ? clean(record["bio"], DESCRIPTION_MAX) : "";
        const promo = typeof record["promo"] === "string" ? clean(record["promo"], PROMO_MAX) : "";
        if (bio) return { bio, promo };
      }
    } catch {
      // Fall through to the plain-text fallback below.
    }
  }
  // The model sometimes answers with plain text instead of JSON; use that text as the bio.
  const plain = clean(text.replace(/^[\s"'{}]+|[\s"'{}]+$/g, ""), DESCRIPTION_MAX);
  if (!plain) throw new Error("Teks kosong.");
  return { bio: plain, promo: "" };
}

/** Detects which provider a key belongs to by its prefix. */
function detectProvider(key: string): "gemini" | "groq" | "openrouter" | "nvidia" | null {
  const trimmed = key.trim();
  if (trimmed.startsWith("AIza")) return "gemini";
  if (trimmed.startsWith("gsk_")) return "groq";
  if (trimmed.startsWith("nvapi-")) return "nvidia";
  if (trimmed.startsWith("sk-or-")) return "openrouter";
  return null;
}

/** OpenAI-compatible endpoints for the supporting providers. */
const OPENAI_COMPATIBLE: Record<
  "groq" | "openrouter" | "nvidia",
  { url: string; models: string[] }
> = {
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    models: [
      "openai/gpt-4o-mini",
      "meta-llama/llama-3.3-70b-instruct",
      "google/gemini-2.0-flash-001",
    ],
  },
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.3-70b-versatile"],
  },
  nvidia: {
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    models: [
      "meta/llama-3.3-70b-instruct",
      "meta/llama-3.1-70b-instruct",
      "meta/llama-3.1-8b-instruct",
    ],
  },
};

/** Calls an OpenAI-compatible chat endpoint, trying the next model on 404. */
async function openAiCompatibleText(
  provider: "groq" | "openrouter" | "nvidia",
  apiKey: string,
  system: string,
  prompt: string,
  temperature: number,
  maxTokens: number,
): Promise<string> {
  const config = OPENAI_COMPATIBLE[provider];
  let status = 0;
  let detail = "";
  for (const model of config.models) {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(provider === "openrouter"
          ? { "HTTP-Referer": "https://kartubisnisku.my.id", "X-Title": "KartuBisnisKu" }
          : {}),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        temperature,
        max_tokens: maxTokens,
      }),
    });
    if (response.ok) {
      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      return data.choices?.[0]?.message?.content ?? "";
    }
    status = response.status;
    detail = await response.text().catch(() => "");
    if (status !== 404 && !/model/i.test(detail)) break;
  }
  console.error("OpenAI-compatible request failed", provider, status, detail.slice(0, 300));
  if (status === 401 || status === 403) {
    throw new HttpError(`Kunci AI ditolak (kode ${status}). Minta admin memeriksa secret.`, 503);
  }
  if (status === 429) {
    throw new HttpError("Kuota AI hari ini habis. Coba lagi besok.", 429);
  }
  throw new HttpError(`Fitur AI sedang sibuk (kode ${status}). Coba lagi sebentar lagi.`, 502);
}

/** Cloudflare Workers AI binding (env.AI), used when every API key fails. */
async function workersAiText(
  ai: unknown,
  system: string,
  prompt: string,
  maxTokens: number,
): Promise<string> {
  const binding = ai as { run?: (model: string, input: unknown) => Promise<unknown> } | undefined;
  if (!binding || typeof binding.run !== "function") return "";
  for (const model of [
    "@cf/meta/llama-3.1-8b-instruct",
    "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  ]) {
    try {
      const result = await binding.run(model, {
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        max_tokens: maxTokens,
        temperature: 0.8,
      });
      const record = (result ?? {}) as { response?: unknown; result?: { response?: unknown } };
      const text = record.response ?? record.result?.response;
      if (typeof text === "string" && text.trim()) return text;
    } catch (error) {
      console.error("Workers AI request failed", model, error);
    }
  }
  return "";
}

/** Generates raw text from the first working key/provider, then Workers AI. */
async function generateText(
  apiKeys: string[],
  system: string,
  prompt: string,
  temperature: number,
  maxTokens: number,
  aiBinding?: unknown,
): Promise<string> {
  let lastError: unknown;
  for (const key of apiKeys) {
    const provider = detectProvider(key);
    if (!provider) {
      lastError = new HttpError("Kunci AI tidak dikenali. Minta admin memeriksa secret.", 503);
      continue;
    }
    try {
      if (provider === "gemini") {
        const payload = await geminiRequest(key, {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
            responseMimeType: "application/json",
          },
        });
        const text =
          payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
        if (text.trim()) return text;
        lastError = new HttpError("AI mengembalikan jawaban kosong.", 502);
        continue;
      }
      const text = await openAiCompatibleText(
        provider,
        key,
        system,
        prompt,
        temperature,
        maxTokens,
      );
      if (text.trim()) return text;
      lastError = new HttpError("AI mengembalikan jawaban kosong.", 502);
    } catch (error) {
      lastError = error;
    }
  }
  const fallback = await workersAiText(aiBinding, system, prompt, maxTokens);
  if (fallback.trim()) return fallback;
  throw lastError instanceof Error
    ? lastError
    : new HttpError("Fitur AI sedang sibuk. Coba lagi sebentar lagi.", 502);
}

/** Tries each available key until one returns usable copy. */
async function askGemini(
  apiKeys: string[],
  prompt: string,
  aiBinding?: unknown,
): Promise<{ bio: string; promo: string }> {
  const text = await generateText(apiKeys, SYSTEM_INSTRUCTION, prompt, 0.9, 500, aiBinding);
  try {
    return parseCopy(text);
  } catch (error) {
    console.error("AI returned unusable copy", error, text.slice(0, 300));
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

const THEME_SYSTEM_INSTRUCTION = [
  "Kamu adalah desainer visual untuk kartu nama digital UMKM Indonesia.",
  "Gaya acuan: Bento.me yang hangat, minimalis, bersih, dan mudah dibaca.",
  "Balas HANYA dengan JSON valid, tanpa markdown dan tanpa penjelasan tambahan.",
  'Bentuk JSON: {"themeName": "...", "cardBg": "...", "bannerBg": "...", "textPrimary": "...", "textSecondary": "...", "buttonBg": "...", "buttonText": "...", "buttonRadius": "...", "fontFamily": "..."}',
  "themeName: nama tema singkat, maksimal 30 karakter.",
  "cardBg: warna hex (#RRGGBB) atau linear-gradient CSS sederhana untuk latar kartu.",
  "bannerBg: warna hex atau linear-gradient CSS sederhana untuk pita gradien di atas kartu.",
  "textPrimary: warna hex teks nama dan judul, harus kontras jelas terhadap cardBg.",
  "textSecondary: warna hex teks jabatan dan deskripsi, tetap terbaca terhadap cardBg.",
  "buttonBg: warna hex latar tombol tautan.",
  "buttonText: warna hex teks tombol tautan, kontras tinggi terhadap buttonBg.",
  `buttonRadius: salah satu dari ${BUTTON_RADII.join(", ")}.`,
  "fontFamily: salah satu dari poppins, playfair, montserrat, greatvibes, oswald.",
  "Gradien hanya boleh memakai linear-gradient dengan warna hex, derajat, dan persen. Jangan pakai url(), gambar, atau tanda kutip.",
].join("\n");

function parseTheme(raw: string): CustomTheme {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Gemini tidak mengembalikan JSON.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new Error("JSON tidak valid.");
  }
  const result = customThemeSchema.safeParse(parsed);
  if (!result.success) {
    console.error("Gemini theme failed validation", result.error.issues.slice(0, 3));
    throw new Error("Tema tidak lolos validasi.");
  }
  const theme = normalizeCustomTheme(result.data);
  // Contrast guard: a hex background gets the readable ink, whatever the model picked.
  return {
    ...theme,
    textPrimary: result.data.cardBg.startsWith("#")
      ? readableOn(result.data.cardBg)
      : theme.textPrimary,
    buttonText: result.data.buttonBg.startsWith("#")
      ? readableOn(result.data.buttonBg)
      : theme.buttonText,
  };
}

/** Tries each available key until one returns a usable theme. */
async function askGeminiTheme(
  apiKeys: string[],
  prompt: string,
  aiBinding?: unknown,
): Promise<CustomTheme> {
  const text = await generateText(apiKeys, THEME_SYSTEM_INSTRUCTION, prompt, 0.85, 600, aiBinding);
  try {
    return parseTheme(text);
  } catch (error) {
    console.error("AI returned an unusable theme", error, text.slice(0, 300));
    throw new HttpError("AI belum bisa membuat desain yang aman. Coba ubah gayanya.", 502);
  }
}

export interface AiThemeResult {
  customTheme: CustomTheme;
  remaining: number;
}

/** SUPER PRO only: turns a style prompt into the one AI theme slot of the caller's card. */
export async function generateCustomTemplate(
  request: Request,
  body: Record<string, unknown>,
): Promise<AiThemeResult> {
  const user = await readSessionUser(request);
  if (!user) throw new HttpError("Masuk dulu untuk membuat template dengan AI.", 401);
  const plan = activeTier({ tier: user.tier, expiresAt: user.expiresAt });
  if (plan !== "superpro") {
    throw new HttpError(
      "Template Kreasiku dengan AI khusus paket SUPER PRO. Upgrade dulu ya, lalu coba lagi.",
      403,
    );
  }

  const bindings = await workerBindings();
  const keys = collectAiKeys(bindings);
  if (keys.length === 0 && !bindings.AI) {
    throw new HttpError(
      "Fitur AI sedang dalam konfigurasi. Coba lagi nanti atau pakai template bawaan.",
      503,
    );
  }

  const style = readText(body, "promptGaya").slice(0, 400);
  const business = readText(body, "namaBisnis").slice(0, 120) || "bisnis saya";
  if (style.length < 3) {
    throw new HttpError("Tulis dulu gaya desain yang kamu inginkan.", 400);
  }

  const db = await getDB();
  const day = jakartaDay();
  const quotaKey = countKeyOf(user.id, request);
  const used = await readUsed(db, quotaKey, day);
  if (used >= PAID_DAILY_LIMIT) {
    throw new HttpError("Batas AI hari ini sudah habis. Coba lagi besok.", 429);
  }

  const prompt = [
    `Nama bisnis: ${business}`,
    `Gaya desain yang diminta pemilik: ${style}`,
    "Buat satu tema kartu yang aman, kontras, dan sesuai gaya tersebut.",
  ].join("\n");

  const customTheme = await askGeminiTheme(keys, prompt, bindings.AI);
  await addUsed(db, quotaKey, day);
  return { customTheme, remaining: Math.max(0, PAID_DAILY_LIMIT - used - 1) };
}

/** Writes a bio and a promo for a card, within the daily limit of the caller's plan. */
export async function generateCopy(
  request: Request,
  body: Record<string, unknown>,
): Promise<AiCopyResult> {
  const bindings = await workerBindings();
  const keys = collectAiKeys(bindings);
  if (keys.length === 0 && !bindings.AI) {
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
  const limit =
    plan === "free" ? FREE_DAILY_LIMIT : plan === "pro" ? PRO_DAILY_LIMIT : PAID_DAILY_LIMIT;

  const db = await getDB();
  const day = jakartaDay();
  const quotaKey = countKeyOf(user?.id ?? null, request);
  const used = await readUsed(db, quotaKey, day);
  if (used >= limit) {
    throw new HttpError(
      plan === "free"
        ? `Batas ${FREE_DAILY_LIMIT} kali racik AI untuk paket FREE sudah habis hari ini. Upgrade ke PRO atau SUPER PRO untuk akses penuh.`
        : `Batas ${limit} kali racik AI untuk paket ${plan === "pro" ? "PRO" : "SUPER PRO"} sudah habis hari ini. Coba lagi besok.`,
      429,
    );
  }

  const prompt = [
    `Nama bisnis: ${business}`,
    field ? `Bidang usaha: ${field}` : "Bidang usaha: tidak disebutkan",
    `Gaya bahasa: ${tone}`,
    "Tulis bio dan promo untuk kartu nama digital bisnis ini.",
  ].join("\n");

  const copy = await askGemini(keys, prompt, bindings.AI);
  await addUsed(db, quotaKey, day);
  return { ...copy, remaining: Math.max(0, limit - used - 1) };
}
