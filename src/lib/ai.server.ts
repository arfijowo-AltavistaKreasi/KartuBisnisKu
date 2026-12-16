import type { D1Database } from "./admin-d1";
import { readSessionUser } from "./auth.server";
import { getDB, HttpError, nowIso, workerBindings } from "./d1";
import type { WorkerBindings } from "./d1";
import { activeTier } from "./pricing";
import { DESCRIPTION_MAX, readableOn } from "./cards";
import { customThemeSchema } from "./card-schema";
import {
  BUTTON_RADII,
  EMPTY_CUSTOM_THEME,
  FONTS,
  normalizeCustomTheme,
  type CustomTheme,
  type FontId,
} from "./templates";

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

/** True when at least one AI provider (API key or Workers AI binding) is configured. */
export function hasAiConfig(bindings: WorkerBindings): boolean {
  return collectAiKeys(bindings).length > 0 || Boolean(bindings.AI);
}

export const AI_TONES = ["Santai", "Profesional", "Persuasif"] as const;
export type AiTone = (typeof AI_TONES)[number];

/** Daily AI copy limits per plan: FREE 2, PRO 10, SUPER PRO 30. */
const FREE_DAILY_LIMIT = 2;
const PRO_DAILY_LIMIT = 10;
const PAID_DAILY_LIMIT = 30;
const PROMO_MAX = 80;

const SYSTEM_INSTRUCTION = [
  "Anda adalah copywriter landing page untuk bisnis UMKM Indonesia.",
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
    // 2.5 models think before answering by default; the short JSON answer needs no thinking
    // budget, and spending it here can leave the text cut off or empty.
    const payload = model.startsWith("gemini-2.5")
      ? {
          ...body,
          generationConfig: {
            ...(body["generationConfig"] as Record<string, unknown> | undefined),
            thinkingConfig: { thinkingBudget: 0 },
          },
        }
      : body;
    const response = await fetch(`${GEMINI_URL(model)}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) return (await response.json()) as GeminiResponse;
    status = response.status;
    detail = await response.text().catch(() => "");
    // A model may be missing or at its rate limit while another model still works.
    if (status !== 404 && status !== 429 && status < 500) break;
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
    return new HttpError("Layanan AI sedang mencapai batas. Coba lagi beberapa saat lagi.", 429);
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

interface UsageColumn {
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
}

/** A value for an extra legacy NOT NULL column that our INSERT does not know about. */
function defaultValueFor(column: UsageColumn, now: string): string | number {
  const type = String(column.type ?? "").toUpperCase();
  if (type.includes("INT") || type.includes("REAL") || type.includes("NUM")) return 0;
  if (/(_at|date|time)$/i.test(column.name)) return now;
  return "";
}

async function readUsed(db: D1Database, key: string, day: string): Promise<number> {
  try {
    const row = await db
      .prepare("SELECT count FROM ai_copy_usage WHERE key = ? AND day = ?")
      .bind(key, day)
      .first<{ count: number }>();
    return Number(row?.count ?? 0);
  } catch (error) {
    console.error("AI usage read failed", error);
    return 0;
  }
}

/**
 * Adds one use to the daily counter. The insert reads the live table columns and fills any
 * extra NOT NULL column, so an older ai_copy_usage table can never block the AI feature.
 */
async function addUsed(db: D1Database, key: string, day: string): Promise<void> {
  const now = nowIso();
  try {
    // UPDATE then INSERT instead of ON CONFLICT: an older table may have no unique key.
    const updated = await db
      .prepare(
        "UPDATE ai_copy_usage SET count = count + 1, updated_at = ? WHERE key = ? AND day = ?",
      )
      .bind(now, key, day)
      .run();
    if (Number(updated.meta?.changes ?? 0) > 0) return;

    let extras: UsageColumn[] = [];
    try {
      const info = await db.prepare("PRAGMA table_info(ai_copy_usage)").all<UsageColumn>();
      const known = new Set(["key", "day", "count", "updated_at"]);
      extras = (info.results ?? []).filter(
        (column) =>
          /^[A-Za-z_][A-Za-z0-9_]*$/.test(String(column.name)) &&
          !known.has(String(column.name)) &&
          Number(column.notnull) === 1 &&
          column.dflt_value === null,
      );
    } catch {
      extras = [];
    }

    const columns = ["key", "day", "count", "updated_at", ...extras.map((c) => c.name)];
    const values: (string | number)[] = [
      key,
      day,
      1,
      now,
      ...extras.map((column) => defaultValueFor(column, now)),
    ];
    try {
      await db
        .prepare(
          `INSERT INTO ai_copy_usage (${columns.map((name) => `"${name}"`).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
        )
        .bind(...values)
        .run();
    } catch (error) {
      // A concurrent request may have created the row; try the counter update once more.
      console.error("AI usage insert retry", error);
      await db
        .prepare(
          "UPDATE ai_copy_usage SET count = count + 1, updated_at = ? WHERE key = ? AND day = ?",
        )
        .bind(now, key, day)
        .run();
    }
  } catch (error) {
    // Counting must never block an AI answer that was already generated.
    console.error("AI usage update failed", error);
  }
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
    throw new HttpError("Layanan AI sedang mencapai batas. Coba lagi beberapa saat lagi.", 429);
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
  "Anda adalah desainer visual untuk kartu nama digital UMKM Indonesia.",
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

const FONT_ALIASES: Record<string, FontId> = {
  poppins: "poppins",
  playfair: "playfair",
  playfairdisplay: "playfair",
  montserrat: "montserrat",
  greatvibes: "greatvibes",
  "great vibes": "greatvibes",
  oswald: "oswald",
};

/** Coerces the usual model spelling variants into the exact values the theme schema accepts. */
function normalizeThemeInput(parsed: unknown): Record<string, unknown> {
  const raw = (typeof parsed === "object" && parsed !== null ? parsed : {}) as Record<
    string,
    unknown
  >;
  const text = (key: string): string | undefined => {
    const value = raw[key];
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  };
  const rawFont = (text("fontFamily") ?? "").toLowerCase().replace(/[_-]+/g, " ");
  const fontFamily =
    FONT_ALIASES[rawFont] ??
    FONT_ALIASES[rawFont.replace(/\s+/g, "")] ??
    (rawFont in FONTS ? (rawFont as FontId) : EMPTY_CUSTOM_THEME.fontFamily);
  const rawRadius = (text("buttonRadius") ?? "").toLowerCase();
  const buttonRadius =
    BUTTON_RADII.find((value) => value === rawRadius) ??
    (/(full|pill|bulat penuh)/.test(rawRadius)
      ? "rounded-full"
      : /(lg|kotak|square|kecil)/.test(rawRadius)
        ? "rounded-lg"
        : EMPTY_CUSTOM_THEME.buttonRadius);
  return {
    themeName: (text("themeName") ?? EMPTY_CUSTOM_THEME.themeName).slice(0, 30),
    cardBg: text("cardBg") ?? EMPTY_CUSTOM_THEME.cardBg,
    bannerBg: text("bannerBg") ?? text("cardBg") ?? EMPTY_CUSTOM_THEME.bannerBg,
    textPrimary: text("textPrimary") ?? EMPTY_CUSTOM_THEME.textPrimary,
    textSecondary: text("textSecondary") ?? EMPTY_CUSTOM_THEME.textSecondary,
    buttonBg: text("buttonBg") ?? EMPTY_CUSTOM_THEME.buttonBg,
    buttonText: text("buttonText") ?? EMPTY_CUSTOM_THEME.buttonText,
    buttonRadius,
    fontFamily,
  };
}

function parseTheme(raw: string): CustomTheme {
  const text = raw.replace(/```(?:json)?/gi, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI tidak mengembalikan JSON.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("JSON tidak valid.");
  }
  const result = customThemeSchema.safeParse(normalizeThemeInput(parsed));
  if (!result.success) {
    console.error("AI theme failed validation", result.error.issues.slice(0, 3));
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
  if (!hasAiConfig(bindings)) {
    throw new HttpError(
      "Fitur AI sedang dalam konfigurasi. Coba lagi nanti atau pakai template bawaan.",
      503,
    );
  }

  const style = readText(body, "promptGaya").slice(0, 400);
  const business = readText(body, "namaBisnis").slice(0, 120) || "bisnis saya";
  const pekerjaan =
    readText(body, "pekerjaan").slice(0, 120) || readText(body, "bidangUsaha").slice(0, 120);
  const deskripsi = readText(body, "deskripsiSaatIni").slice(0, DESCRIPTION_MAX);
  if (style.length < 3) {
    throw new HttpError(
      "Tuliskan suasana atau warna yang Anda inginkan, contoh: 'Elegan hitam emas untuk bengkel motor' atau 'Pastel cerah untuk toko kue'.",
      400,
    );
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
    pekerjaan ? `Jenis usaha/pekerjaan: ${pekerjaan}` : "Jenis usaha/pekerjaan: tidak disebutkan",
    deskripsi ? `Deskripsi bisnis saat ini: ${deskripsi}` : "",
    `Suasana, warna, dan gaya desain yang diminta pemilik: ${style}`,
    "Buat satu tema kartu yang aman, kontras, dan sesuai gaya tersebut.",
  ]
    .filter(Boolean)
    .join("\n");

  const customTheme = await askGeminiTheme(keys, prompt, bindings.AI);
  await addUsed(db, quotaKey, day);
  return { customTheme, remaining: Math.max(0, PAID_DAILY_LIMIT - used - 1) };
}

/** Reads the first non-empty text field of a list of accepted payload names. */
function readAnyText(body: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = readText(body, key);
    if (value) return value;
  }
  return "";
}

/** Maps the `gayaBahasa`/`tone` value (old or new spelling) to a supported tone. */
function normalizeTone(value: string): AiTone {
  const lower = value.trim().toLowerCase();
  if (!lower) return "Santai";
  if (lower.includes("promo") || lower.includes("persuas")) return "Persuasif";
  if (lower.includes("profesional") || lower.includes("resmi")) return "Profesional";
  return "Santai";
}

/** Writes a bio and a promo for a card, within the daily limit of the caller's plan. */
export async function generateCopy(
  request: Request,
  body: Record<string, unknown>,
): Promise<AiCopyResult> {
  const bindings = await workerBindings();
  const keys = collectAiKeys(bindings);
  if (!hasAiConfig(bindings)) {
    throw new HttpError(
      "Fitur AI sedang dalam konfigurasi. Coba lagi nanti atau isi deskripsi secara manual.",
      503,
    );
  }

  const namaProfil = readAnyText(body, ["namaProfil", "namaPemilik", "fullName"]).slice(0, 120);
  const business = readAnyText(body, ["namaBisnis", "businessName"]).slice(0, 120);
  const field = readAnyText(body, ["pekerjaan", "bidangUsaha", "role"]).slice(0, 120);
  const jamBuka = readAnyText(body, ["jamBuka", "hours"]).slice(0, 120);
  const deskripsiLama = readAnyText(body, ["deskripsiSaatIni", "deskripsi", "description"]).slice(
    0,
    DESCRIPTION_MAX,
  );
  const tone = normalizeTone(readAnyText(body, ["gayaBahasa", "tone"]));
  if (!namaProfil && !business && !field) {
    throw new HttpError(
      "Lengkapi minimal Nama Usaha atau Pekerjaan/Jenis Usaha terlebih dahulu agar AI bisa meracik deskripsi yang pas untuk Anda.",
      400,
    );
  }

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
    `Nama profil/pemilik: ${namaProfil || "tidak disebutkan"}`,
    `Nama bisnis: ${business || "tidak disebutkan"}`,
    `Pekerjaan/jenis usaha: ${field || "tidak disebutkan"}`,
    `Jam buka: ${jamBuka || "tidak disebutkan"}`,
    `Deskripsi saat ini: ${deskripsiLama || "belum ada"}`,
    `Gaya bahasa: ${tone}`,
    "Tulis bio (deskripsi singkat usaha) dan promo untuk kartu nama digital bisnis ini.",
    deskripsiLama
      ? "Rapikan dan tingkatkan deskripsi saat ini, tetap singkat dan maksimal 150 karakter."
      : "Buat deskripsi singkat yang menjual, maksimal 150 karakter.",
  ].join("\n");

  const copy = await askGemini(keys, prompt, bindings.AI);
  await addUsed(db, quotaKey, day);
  return { ...copy, remaining: Math.max(0, limit - used - 1) };
}
