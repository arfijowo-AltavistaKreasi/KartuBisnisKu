import type { D1Database } from "./admin-d1";
import type { CardData } from "./cards";
import { getDB, nowIso, randomHex } from "./d1";

/** Public path of an image stored in the card_media table. */
export const MEDIA_PATH_PREFIX = "/api/media/";

const MEDIA_PATH_RE = /^\/api\/media\/([A-Za-z0-9_-]{8,64})$/;
const MEDIA_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DATA_IMAGE_RE = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/png",
  "image/gif",
  "image/avif",
]);

/** True for an uploaded image still carried inline as a data URL. */
export function isDataImage(value: string): boolean {
  return /^data:image\/[a-z0-9.+-]+;base64,/i.test(String(value ?? "").trim());
}

/** True when a data URL uses a supported MIME type and has a valid base64 payload. */
export function isSupportedDataImage(value: string): boolean {
  return parseDataImage(String(value ?? "").trim()) !== null;
}

export function mediaIdFromPath(value: string): string | null {
  const match = MEDIA_PATH_RE.exec(String(value ?? "").trim());
  return match?.[1] ?? null;
}

function parseDataImage(value: string): { mimeType: string; base64: string } | null {
  const match = DATA_IMAGE_RE.exec(String(value ?? "").trim());
  if (!match) return null;
  const rawMime = match[1]!.toLowerCase();
  if (!ALLOWED_MIME.has(rawMime)) return null;
  const mimeType = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
  const base64 = match[2]!.replace(/\s+/g, "");
  if (!base64) return null;
  return { mimeType, base64 };
}

/**
 * Moves one image reference to card_media. A data URL becomes a stored row and
 * returns its /api/media/[id] path; any other value (path or external URL) is kept.
 */
export async function storeMediaSrc(
  db: D1Database,
  cardId: string | null,
  src: string,
): Promise<{ src: string; id: string | null }> {
  const value = String(src ?? "").trim();
  if (!isDataImage(value)) {
    const existingId = mediaIdFromPath(value);
    if (existingId) return { src: `${MEDIA_PATH_PREFIX}${existingId}`, id: existingId };
    return { src: value, id: null };
  }
  const parsed = parseDataImage(value);
  if (!parsed) return { src: "", id: null };
  const id = randomHex(16);
  await db
    .prepare(
      `INSERT INTO card_media (id, card_id, mime_type, data_base64, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(id, cardId, parsed.mimeType, parsed.base64, nowIso())
    .run();
  return { src: `${MEDIA_PATH_PREFIX}${id}`, id };
}

/** Stores every data URL photo of a card and returns the card with URL paths only. */
export async function storeCardMedia(
  db: D1Database,
  card: CardData,
  cardId: string | null,
): Promise<{ card: CardData; mediaIds: string[]; keptIds: Set<string> }> {
  const mediaIds: string[] = [];
  const keptIds = new Set<string>();
  const convert = async (src: string): Promise<string> => {
    const result = await storeMediaSrc(db, cardId, src);
    if (result.id) {
      mediaIds.push(result.id);
      keptIds.add(result.id);
    }
    return result.src;
  };
  const photo = card.photo ? await convert(card.photo) : "";
  const gallery: string[] = [];
  for (const src of card.gallery) {
    gallery.push(src ? await convert(src) : src);
  }
  return { card: { ...card, photo, gallery }, mediaIds, keptIds };
}

/** Links newly stored media rows to the card address they were saved with. */
export async function attachMediaToCard(
  db: D1Database,
  cardId: string,
  mediaIds: string[],
): Promise<void> {
  if (mediaIds.length === 0) return;
  await db.batch(
    mediaIds.map((id) =>
      db.prepare("UPDATE card_media SET card_id = ? WHERE id = ?").bind(cardId, id),
    ),
  );
}

/** Deletes media rows of this card that the new save no longer references. */
export async function pruneCardMedia(
  db: D1Database,
  cardId: string,
  keepIds: Set<string>,
): Promise<void> {
  const preserved = new Set(keepIds);
  // Keep media still referenced by saved card versions so rollback stays intact.
  try {
    const versionRows = await db
      .prepare("SELECT data FROM card_versions WHERE slug = ?")
      .bind(cardId)
      .all<{ data: string }>();
    for (const row of versionRows.results ?? []) {
      try {
        const parsed = JSON.parse(row.data) as { photo?: string; gallery?: string[] };
        const paths = [parsed.photo, ...(Array.isArray(parsed.gallery) ? parsed.gallery : [])];
        for (const path of paths) {
          const id = mediaIdFromPath(String(path ?? ""));
          if (id) preserved.add(id);
        }
      } catch {
        // Ignore unreadable version rows.
      }
    }
  } catch {
    // card_versions may not exist yet; keep the normal behaviour.
  }
  const rows = await db
    .prepare("SELECT id FROM card_media WHERE card_id = ?")
    .bind(cardId)
    .all<{ id: string }>();
  const stale = (rows.results ?? []).map((row) => row.id).filter((id) => !preserved.has(id));
  if (stale.length === 0) return;
  await db.batch(stale.map((id) => db.prepare("DELETE FROM card_media WHERE id = ?").bind(id)));
}

/**
 * Auto-migration for old cards: a photo/gallery entry in the card JSON that is still
 * an inline data URL moves to card_media and the saved JSON is rewritten with its path.
 */
export async function migrateLegacyCardData(
  db: D1Database,
  slug: string,
  raw: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  let changed = false;
  const photo = typeof raw["photo"] === "string" ? (raw["photo"] as string) : "";
  if (isDataImage(photo)) {
    const stored = await storeMediaSrc(db, slug, photo);
    raw["photo"] = stored.src;
    changed = true;
  }
  const gallery = raw["gallery"];
  if (Array.isArray(gallery)) {
    const next: unknown[] = [];
    for (const entry of gallery) {
      if (typeof entry === "string" && isDataImage(entry)) {
        const stored = await storeMediaSrc(db, slug, entry);
        next.push(stored.src);
        changed = true;
      } else {
        next.push(entry);
      }
    }
    raw["gallery"] = next;
  }
  if (changed) {
    try {
      await db
        .prepare("UPDATE public_cards SET data = ? WHERE slug = ?")
        .bind(JSON.stringify(raw), slug)
        .run();
    } catch (error) {
      console.warn("Legacy card media migration update skipped:", error);
    }
  }
  return raw;
}

function base64ToBytes(base64: string): Uint8Array | null {
  try {
    const binary = atob(base64.replace(/\s+/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

function textResponse(message: string, status: number): Response {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** GET /api/media/[id]: serves the stored binary image with a one-year immutable cache. */
export async function serveMedia(id: string): Promise<Response> {
  if (!MEDIA_ID_RE.test(id)) return textResponse("Gambar tidak ditemukan.", 404);
  const db = await getDB();
  const row = await db
    .prepare("SELECT mime_type, data_base64 FROM card_media WHERE id = ?")
    .bind(id)
    .first<{ mime_type: string; data_base64: string }>();
  if (!row) return textResponse("Gambar tidak ditemukan.", 404);

  const mimeType = String(row.mime_type ?? "").toLowerCase();
  if (!ALLOWED_MIME.has(mimeType)) return textResponse("Format gambar tidak dikenal.", 415);
  const bytes = base64ToBytes(row.data_base64);
  if (!bytes) return textResponse("Gambar rusak.", 500);

  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": mimeType === "image/jpg" ? "image/jpeg" : mimeType,
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
