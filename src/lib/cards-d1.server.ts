import type { D1Database } from "./admin-d1";
import {
  applyTierRules,
  DEMO_CARDS,
  freeSlug,
  LINK_TYPES,
  parseStoredCard,
  slugBase,
  type CardData,
} from "./cards";
import { cardInput, MAX_PHOTO_BYTES, photoBytes } from "./card-schema";
import { type AppUser, readSessionUser, requireSessionUser } from "./auth.server";
import { isReservedSlug, sanitizeSlug, SLUG_PATTERN } from "./slugs";
import { getDB, HttpError, jsonResponse, nowIso, readJsonBody, sha256Hex } from "./d1";
import { activeTier } from "./pricing";
import {
  attachMediaToCard,
  isDataImage,
  isSupportedDataImage,
  migrateLegacyCardData,
  pruneCardMedia,
  storeCardMedia,
  storeMediaSrc,
} from "./media.server";
import { TIER_ORDER, TIER_RULES, tierAllows, type Tier } from "./templates";

function planOf(user: AppUser | null): Tier {
  return activeTier(user ? { tier: user.tier, expiresAt: user.expiresAt } : null);
}

function parseCard(body: Record<string, unknown>): CardData {
  const parsed = cardInput.safeParse(body["card"]);
  if (!parsed.success) throw new HttpError("Data kartu belum valid.", 400);
  return { ...(parsed.data as Omit<CardData, "slug">), slug: "" };
}

/** Refuses a photo that is too large or a gallery that the plan does not allow. */
function assertCardMedia(card: CardData, planTier: Tier): void {
  const photos: [string, string][] = [];
  if (card.photo) photos.push(["Foto profil", card.photo]);
  card.gallery.forEach((src, index) => {
    if (src) photos.push([`Foto galeri ${index + 1}`, src]);
  });
  for (const [label, src] of photos) {
    if (isDataImage(src) && !isSupportedDataImage(src)) {
      throw new HttpError(
        `${label} memakai format gambar yang tidak didukung. Gunakan JPG, PNG, WebP, GIF atau AVIF.`,
        400,
      );
    }
    if (photoBytes(src) > MAX_PHOTO_BYTES) {
      throw new HttpError(
        `${label} terlalu besar. Maksimal 350 KB per foto setelah dikompresi. Perkecil fotonya lalu coba lagi.`,
        413,
      );
    }
  }

  const rules = TIER_RULES[planTier];
  const sent = card.gallery.filter(Boolean).length;
  if (sent > rules.maxGalleryPhotos) {
    throw new HttpError(
      rules.maxGalleryPhotos === 0
        ? `Galeri foto belum tersedia untuk paket ${rules.label}.`
        : `Galeri foto paket ${rules.label} maksimal ${rules.maxGalleryPhotos} foto.`,
      400,
    );
  }
}

/**
 * Photos already live in card_media; the card keeps only their /api/media/[id] paths.
 * card_images mirrors the same paths per slot so old rows keep working.
 */
function splitImages(card: CardData): { data: CardData; images: [string, string][] } {
  const images: [string, string][] = [];
  if (card.photo) images.push(["photo", card.photo]);
  card.gallery.forEach((src, index) => {
    if (src) images.push([`gallery-${index}`, src]);
  });
  return { data: card, images };
}

async function writeImages(
  db: D1Database,
  slug: string,
  images: [string, string][],
): Promise<void> {
  const statements = [db.prepare("DELETE FROM card_images WHERE slug = ?").bind(slug)];
  for (const [slot, data] of images) {
    statements.push(
      db
        .prepare("INSERT INTO card_images (slug, slot, data) VALUES (?, ?, ?)")
        .bind(slug, slot, data),
    );
  }
  await db.batch(statements);
}

async function readImages(
  db: D1Database,
  slug: string,
): Promise<{ photo: string; gallery: string[] }> {
  const rows = await db
    .prepare("SELECT slot, data FROM card_images WHERE slug = ?")
    .bind(slug)
    .all<{ slot: string; data: string }>();
  let photo = "";
  const gallery: string[] = [];
  for (const row of rows.results ?? []) {
    let data = row.data;
    // Auto-migration: an old photo row with an inline data URL moves to card_media.
    if (isDataImage(data)) {
      const stored = await storeMediaSrc(db, slug, data);
      if (stored.src && stored.src !== data) {
        data = stored.src;
        try {
          await db
            .prepare("UPDATE card_images SET data = ? WHERE slug = ? AND slot = ?")
            .bind(data, slug, row.slot)
            .run();
        } catch (error) {
          console.warn("Legacy card image update skipped:", error);
        }
      }
    }
    if (row.slot === "photo") photo = data;
    else if (row.slot.startsWith("gallery-")) {
      const index = Number(row.slot.slice("gallery-".length));
      if (Number.isInteger(index) && index >= 0) gallery[index] = data;
    }
  }
  return { photo, gallery: gallery.filter(Boolean) };
}

async function takenSlug(db: D1Database, base: string): Promise<boolean> {
  const rows = await db
    .prepare("SELECT slug FROM public_cards WHERE slug = ? OR slug LIKE ?")
    .bind(base, `${base}-%`)
    .all<{ slug: string }>();
  const all = new Set([
    ...DEMO_CARDS.map((card) => card.slug),
    ...(rows.results ?? []).map((r) => r.slug),
  ]);
  return all.has(base) || isReservedSlug(base);
}

async function nextSlug(db: D1Database, base: string): Promise<string> {
  const rows = await db
    .prepare("SELECT slug FROM public_cards WHERE slug = ? OR slug LIKE ?")
    .bind(base, `${base}-%`)
    .all<{ slug: string }>();
  const taken = new Set([
    ...DEMO_CARDS.map((card) => card.slug),
    ...(rows.results ?? []).map((row) => row.slug),
  ]);
  return freeSlug(base, (slug) => taken.has(slug) || isReservedSlug(slug));
}

/** Mirrors the card list of the admin dashboard: one admin_cards row per card link. */
async function syncAdminCard(
  db: D1Database,
  slug: string,
  email: string,
  card: CardData,
): Promise<void> {
  const link = `/${slug}`;
  const data = JSON.stringify({ ...card, photo: card.photo ? "[foto]" : "", gallery: [] });
  const existing = await db
    .prepare("SELECT id FROM admin_cards WHERE card_link = ? OR card_link = ?")
    .bind(link, `/k/${slug}`)
    .first<{ id: string }>();
  if (existing) {
    await db
      .prepare("UPDATE admin_cards SET user_email = ?, card_link = ?, card_data = ? WHERE id = ?")
      .bind(email, link, data, existing.id)
      .run();
    return;
  }
  await db
    .prepare(
      `INSERT INTO admin_cards (id, user_email, card_link, card_data, status, created_at)
       VALUES (?, ?, ?, ?, 'active', ?)`,
    )
    .bind(crypto.randomUUID(), email, link, data, nowIso())
    .run();
}

/** Follows a chain of old-slug redirects to the current address. */
export async function resolveSlugRedirect(slug: string): Promise<string | null> {
  if (!SLUG_PATTERN.test(slug)) return null;
  const db = await getDB();
  let current = slug;
  for (let step = 0; step < 5; step += 1) {
    const row = await db
      .prepare(
        "SELECT new_slug FROM kbk_slug_redirects WHERE old_slug = ? ORDER BY changed_at DESC LIMIT 1",
      )
      .bind(current)
      .first<{ new_slug: string }>();
    if (!row?.new_slug || row.new_slug === current) return current === slug ? null : current;
    current = row.new_slug;
  }
  return current === slug ? null : current;
}

/** How many name/link changes this user has made in the last 30 days. */
export async function slugChangeStatus(user: AppUser): Promise<{
  used: number;
  limit: number;
  locked: boolean;
  nextAvailableAt: string | null;
}> {
  const db = await getDB();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS n, MIN(changed_at) AS first_changed FROM kbk_name_changes WHERE user_id = ? AND changed_at >= ?",
    )
    .bind(user.id, since)
    .first<{ n: number; first_changed: string | null }>();
  const used = Number(row?.n ?? 0);
  const limit = 3;
  const locked = used >= limit;
  const nextAvailableAt =
    locked && row?.first_changed
      ? new Date(new Date(row.first_changed).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;
  return { used, limit, locked, nextAvailableAt };
}

/** Publishes a card for a visitor (FREE, no owner) or for the signed-in user. */
export async function publishCardFromRequest(request: Request): Promise<{ slug: string }> {
  const body = await readJsonBody(request);
  const card = parseCard(body);
  const createNew = body["createNew"] === true;
  const requestedSlug = typeof body["slug"] === "string" ? (body["slug"] as string).trim() : "";
  const requestedNewSlug =
    typeof body["newSlug"] === "string" ? (body["newSlug"] as string).trim() : "";
  const db = await getDB();
  const user = await readSessionUser(request);

  let plan: Tier = "free";
  if (user) {
    if (user.status === "pending" && card.tier !== "free") {
      throw new HttpError("Pembayaran Anda masih menunggu verifikasi admin.", 403);
    }
    plan = planOf(user);
    if (card.tier !== "free" && !tierAllows(plan, card.tier)) {
      throw new HttpError(
        "Paket berbayar belum aktif. Selesaikan pembayaran dulu, lalu terbitkan lagi.",
        403,
      );
    }
  }

  // A signed-in owner may target one of their own cards by slug (used by the editor).
  let existing: { slug: string } | null = null;
  if (user && requestedSlug && SLUG_PATTERN.test(requestedSlug)) {
    existing = await db
      .prepare("SELECT slug FROM public_cards WHERE slug = ? AND owner_id = ?")
      .bind(requestedSlug, user.id)
      .first<{ slug: string }>();
  }
  // Otherwise, when not explicitly creating a new card, reuse the owner's first card
  // so the old single-card flow keeps working.
  if (!existing && user && !createNew) {
    existing = await db
      .prepare("SELECT slug FROM public_cards WHERE owner_id = ? ORDER BY created_at ASC LIMIT 1")
      .bind(user.id)
      .first<{ slug: string }>();
  }

  let existingTier: Tier = "free";
  let existingExpires: string | null = null;
  if (existing) {
    const info = await db
      .prepare("SELECT tier, expires_at FROM public_cards WHERE slug = ?")
      .bind(existing.slug)
      .first<{ tier: string; expires_at: string | null }>();
    existingTier = (info?.tier as Tier) ?? "free";
    existingExpires = info?.expires_at ?? null;
  }

  // Save the current card as a version before a paid card is overwritten.
  if (existing && user && plan !== "free") {
    try {
      const currentRow = await db
        .prepare("SELECT data, tier, expires_at FROM public_cards WHERE slug = ?")
        .bind(existing.slug)
        .first<{ data: string; tier: string | null; expires_at: string | null }>();
      if (currentRow?.data) {
        const raw = JSON.parse(currentRow.data) as Record<string, unknown>;
        const images = await readImages(db, existing.slug);
        const currentCard = parseStoredCard({
          ...raw,
          ...images,
          slug: existing.slug,
          tier: (currentRow.tier as Tier) ?? existingTier,
        });
        await db
          .prepare(
            "INSERT INTO card_versions (id, slug, owner_id, data, created_at) VALUES (?, ?, ?, ?, ?)",
          )
          .bind(crypto.randomUUID(), existing.slug, user.id, JSON.stringify(currentCard), nowIso())
          .run();
        await db
          .prepare(
            "DELETE FROM card_versions WHERE slug = ? AND id NOT IN (SELECT id FROM card_versions WHERE slug = ? ORDER BY created_at DESC LIMIT 20)",
          )
          .bind(existing.slug, existing.slug)
          .run();
      }
    } catch (error) {
      console.warn("Card version snapshot skipped:", error);
    }
  }

  // The owner's active plan decides the card tier, so an upgraded account edits and
  // publishes its old FREE card as PRO/SUPER PRO with the full template, buttons and gallery.
  const requestedTier: Tier = user ? plan : "free";
  void existingTier;
  assertCardMedia(card, requestedTier);
  const finalCard = applyTierRules({ ...card, tier: requestedTier });
  finalCard.tier = requestedTier;
  finalCard.expiresAt = user
    ? (user.expiresAt ?? existingExpires)
    : existing
      ? existingExpires
      : null;
  // Every uploaded photo moves to card_media; the card keeps only /api/media/[id] paths.
  const {
    card: mediaCard,
    mediaIds,
    keptIds,
  } = await storeCardMedia(db, finalCard, existing?.slug ?? null);
  if (isDataImage(mediaCard.photo) || mediaCard.gallery.some((src) => isDataImage(src))) {
    throw new HttpError("Foto belum tersimpan dengan benar. Coba lagi.", 500);
  }
  const { data, images } = splitImages(mediaCard);

  const ownerHasCard =
    user !== null &&
    (
      await db
        .prepare("SELECT COUNT(*) AS n FROM public_cards WHERE owner_id = ?")
        .bind(user.id)
        .first<{ n: number }>()
    )?.n !== 0;

  // Every tier, FREE included, may edit its own card; tier rules still limit its features.
  void ownerHasCard;

  let slug: string;
  if (existing && SLUG_PATTERN.test(existing.slug)) {
    const oldSlug = existing.slug;
    let nextSlug = oldSlug;

    if (requestedNewSlug) {
      const candidate = sanitizeSlug(requestedNewSlug);
      if (!candidate || !SLUG_PATTERN.test(candidate) || isReservedSlug(candidate)) {
        throw new HttpError("Link kartu tidak valid atau dipakai sistem.", 400);
      }
      if (candidate !== oldSlug) {
        if (!user) throw new HttpError("Masuk dulu untuk mengubah link kartu.", 401);
        const status = await slugChangeStatus(user);
        if (status.locked) {
          const date = status.nextAvailableAt
            ? new Date(status.nextAvailableAt).toLocaleDateString("id-ID")
            : "";
          throw new HttpError(
            `Batas perubahan nama & link (3x dalam 30 hari) telah tercapai. Anda bisa mengubahnya lagi pada ${date}.`,
            403,
          );
        }

        // Make sure the new address is free.
        const rows = await db
          .prepare("SELECT slug FROM public_cards WHERE slug = ? OR slug LIKE ?")
          .bind(candidate, `${candidate}-%`)
          .all<{ slug: string }>();
        const taken = new Set([
          ...DEMO_CARDS.map((card) => card.slug),
          ...(rows.results ?? []).map((row) => row.slug),
        ]);
        if (taken.has(candidate) && candidate !== oldSlug) {
          nextSlug = freeSlug(candidate, (value) => taken.has(value) || isReservedSlug(value));
        } else {
          nextSlug = candidate;
        }

        if (nextSlug !== oldSlug) {
          const now = nowIso();
          await db
            .prepare(
              "UPDATE public_cards SET slug = ?, data = ?, tier = ?, expires_at = ?, updated_at = ? WHERE slug = ?",
            )
            .bind(
              nextSlug,
              JSON.stringify({ ...data, slug: nextSlug }),
              finalCard.tier,
              finalCard.expiresAt,
              now,
              oldSlug,
            )
            .run();
          await db
            .prepare("UPDATE card_images SET slug = ? WHERE slug = ?")
            .bind(nextSlug, oldSlug)
            .run();
          await db
            .prepare("UPDATE card_media SET card_id = ? WHERE card_id = ?")
            .bind(nextSlug, oldSlug)
            .run();
          await db
            .prepare("UPDATE card_analytics SET slug = ? WHERE slug = ?")
            .bind(nextSlug, oldSlug)
            .run();
          await db
            .prepare("UPDATE admin_cards SET card_link = ? WHERE card_link = ? OR card_link = ?")
            .bind(`/${nextSlug}`, `/k/${oldSlug}`, `/${oldSlug}`)
            .run();
          await db
            .prepare("UPDATE card_versions SET slug = ? WHERE slug = ?")
            .bind(nextSlug, oldSlug)
            .run();

          // Remember the old address so visitors and QR codes keep working.
          await db
            .prepare(
              `INSERT INTO kbk_slug_redirects (id, card_id, user_id, old_slug, new_slug, changed_at)
               VALUES (?, ?, ?, ?, ?, ?)`,
            )
            .bind(crypto.randomUUID(), oldSlug, user.id, oldSlug, nextSlug, now)
            .run();
          await db
            .prepare(
              `INSERT INTO kbk_name_changes (id, card_id, user_id, old_slug, new_slug, changed_at)
               VALUES (?, ?, ?, ?, ?, ?)`,
            )
            .bind(crypto.randomUUID(), oldSlug, user.id, oldSlug, nextSlug, now)
            .run();
        } else {
          await db
            .prepare(
              `UPDATE public_cards SET data = ?, tier = ?, expires_at = ?, updated_at = ? WHERE slug = ?`,
            )
            .bind(
              JSON.stringify({ ...data, slug: oldSlug }),
              finalCard.tier,
              finalCard.expiresAt,
              nowIso(),
              oldSlug,
            )
            .run();
        }
      } else {
        await db
          .prepare(
            `UPDATE public_cards SET data = ?, tier = ?, expires_at = ?, updated_at = ? WHERE slug = ?`,
          )
          .bind(
            JSON.stringify({ ...data, slug: oldSlug }),
            finalCard.tier,
            finalCard.expiresAt,
            nowIso(),
            oldSlug,
          )
          .run();
      }
    } else {
      await db
        .prepare(
          `UPDATE public_cards SET data = ?, tier = ?, expires_at = ?, updated_at = ? WHERE slug = ?`,
        )
        .bind(
          JSON.stringify({ ...data, slug: oldSlug }),
          finalCard.tier,
          finalCard.expiresAt,
          nowIso(),
          oldSlug,
        )
        .run();
    }

    slug = nextSlug;
    finalCard.slug = slug;
  } else {
    const base = slugBase(finalCard);
    if (await takenSlug(db, base)) {
      slug = await nextSlug(db, base);
    } else {
      slug = base;
    }
    const now = nowIso();
    const result = await db
      .prepare(
        `INSERT INTO public_cards (slug, owner_id, tier, status, data, expires_at, is_founder, created_at, updated_at)
         VALUES (?, ?, ?, 'active', ?, ?, 0, ?, ?)`,
      )
      .bind(
        slug,
        user?.id ?? null,
        finalCard.tier,
        JSON.stringify({ ...data, slug }),
        finalCard.expiresAt,
        now,
        now,
      )
      .run();
    if (!result.success) throw new HttpError("Kartu belum bisa disimpan. Coba lagi.", 500);
  }

  await writeImages(db, slug, images);
  await attachMediaToCard(db, slug, mediaIds);
  await pruneCardMedia(db, slug, keptIds);
  await syncAdminCard(db, slug, user?.email ?? "tanpa-akun", { ...finalCard, slug });
  return { slug };
}

const FROZEN_STATUSES = new Set(["frozen", "blocked"]);
const CARD_FROZEN_MESSAGE =
  "Kartu ini telah dibekukan atau dinonaktifkan karena melanggar ketentuan layanan. Hubungi admin bila Anda pemiliknya.";

interface PublicCardRow {
  data: string;
  status: string;
  plan_tier: string;
  plan_expires: string | null;
  user_tier: string | null;
  user_expires: string | null;
  owner_card_status: string | null;
  admin_card_status: string | null;
  blocked_email: string | null;
}

/** The card behind a public link, as the owner's plan allows it today. */
export async function loadPublicCard(slug: string): Promise<CardData | null> {
  if (!SLUG_PATTERN.test(slug)) return null;
  const demo = DEMO_CARDS.find((card) => card.slug === slug);
  if (demo) return demo;

  const db = await getDB();
  const row = await db
    .prepare(
      `SELECT c.data, c.status, COALESCE(c.tier, 'free') AS plan_tier,
        c.expires_at AS plan_expires, u.tier AS user_tier, u.expires_at AS user_expires,
        u.card_status AS owner_card_status,
        (SELECT a.status FROM admin_cards a
          WHERE a.card_link = '/' || c.slug OR a.card_link = '/k/' || c.slug ORDER BY a.created_at DESC LIMIT 1) AS admin_card_status,
        (SELECT b.email FROM admin_blocked_emails b WHERE b.email = u.email) AS blocked_email
       FROM public_cards c LEFT JOIN users u ON u.id = c.owner_id
       WHERE c.slug = ?`,
    )
    .bind(slug)
    .first<PublicCardRow>();
  if (!row) return null;

  // The owner account, the card row, the admin card row or a blocked email can freeze a card.
  if (
    FROZEN_STATUSES.has(row.status) ||
    FROZEN_STATUSES.has(row.owner_card_status ?? "") ||
    FROZEN_STATUSES.has(row.admin_card_status ?? "") ||
    row.blocked_email
  ) {
    throw new HttpError(CARD_FROZEN_MESSAGE, 403);
  }
  if (row.status !== "active") return null;

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(row.data);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    raw = parsed as Record<string, unknown>;
  } catch {
    return null;
  }

  const cardPlan = activeTier({
    tier: row.plan_tier as Tier,
    expiresAt: row.plan_expires,
  });
  const userPlan = row.user_tier
    ? activeTier({ tier: row.user_tier as Tier, expiresAt: row.user_expires })
    : "free";
  // The owner's live plan is never lower than the card row, so a paid upgrade shows at once.
  const plan: Tier =
    TIER_ORDER.indexOf(userPlan) >= TIER_ORDER.indexOf(cardPlan) ? userPlan : cardPlan;
  await migrateLegacyCardData(db, slug, raw);
  const images = await readImages(db, slug);
  return parseStoredCard({ ...raw, ...images, slug, tier: plan });
}

export async function myCardOf(user: AppUser): Promise<CardData | null> {
  const cards = await myCardsOf(user);
  return cards[0] ?? null;
}

/** All cards owned by this user, oldest first. */
export async function myCardsOf(user: AppUser): Promise<CardData[]> {
  const db = await getDB();
  const rows = await db
    .prepare(
      "SELECT slug, data, expires_at FROM public_cards WHERE owner_id = ? ORDER BY created_at ASC",
    )
    .bind(user.id)
    .all<{ slug: string; data: string; expires_at: string | null }>();
  const cards: CardData[] = [];
  for (const row of rows.results ?? []) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(row.data);
    } catch {
      continue;
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) continue;
    const rawCard = await migrateLegacyCardData(db, row.slug, parsed as Record<string, unknown>);
    const images = await readImages(db, row.slug);
    const card = parseStoredCard({
      ...rawCard,
      ...images,
      slug: row.slug,
      tier: planOf(user),
    });
    card.expiresAt = row.expires_at ?? null;
    cards.push(card);
  }
  return cards;
}

export async function deleteMyCard(user: AppUser, slug: string): Promise<void> {
  const cleanSlug = String(slug ?? "").trim();
  if (!SLUG_PATTERN.test(cleanSlug)) {
    throw new HttpError("Link kartu tidak valid.", 400);
  }
  const db = await getDB();
  const owned = await db
    .prepare("SELECT slug FROM public_cards WHERE slug = ? AND owner_id = ?")
    .bind(cleanSlug, user.id)
    .first<{ slug: string }>();
  if (!owned) {
    throw new HttpError("Kartu tidak ditemukan.", 404);
  }
  await db.batch([
    db.prepare("DELETE FROM card_images WHERE slug = ?").bind(cleanSlug),
    db.prepare("DELETE FROM card_versions WHERE slug = ?").bind(cleanSlug),
    db.prepare("DELETE FROM card_media WHERE card_id = ?").bind(cleanSlug),
    db.prepare("DELETE FROM card_analytics WHERE slug = ?").bind(cleanSlug),
    db
      .prepare("DELETE FROM kbk_slug_redirects WHERE old_slug = ? OR new_slug = ? OR card_id = ?")
      .bind(cleanSlug, cleanSlug, cleanSlug),
    db
      .prepare("DELETE FROM kbk_name_changes WHERE old_slug = ? OR new_slug = ? OR card_id = ?")
      .bind(cleanSlug, cleanSlug, cleanSlug),
    db
      .prepare("DELETE FROM admin_cards WHERE card_link = ? OR card_link = ?")
      .bind(`/${cleanSlug}`, `/k/${cleanSlug}`),
    db.prepare("DELETE FROM public_cards WHERE slug = ? AND owner_id = ?").bind(cleanSlug, user.id),
  ]);
}

export async function deleteMyCardFromRequest(request: Request, slug?: string): Promise<void> {
  const user = await requireSessionUser(request);
  let target = String(slug ?? "").trim();
  if (!target) {
    const url = new URL(request.url);
    target = url.searchParams.get("slug")?.trim() ?? "";
    if (!target) {
      const parts = url.pathname.split("/").filter(Boolean);
      target = parts[parts.length - 1] ?? "";
    }
    if (!target) {
      try {
        const body = await readJsonBody(request);
        if (typeof body["slug"] === "string") target = body["slug"].trim();
      } catch {
        // No JSON body: keep the path/query result.
      }
    }
  }
  return deleteMyCard(user, target);
}

// Compatibility aliases for callers and tests that use other names.
export const deleteCard = deleteMyCard;
export const deleteCardForUser = deleteMyCard;
export const removeMyCard = deleteMyCard;
export const removeCard = deleteMyCard;
export async function deleteCardFromRequest(request: Request, slug?: string): Promise<void> {
  return deleteMyCardFromRequest(request, slug);
}
export async function removeMyCardFromRequest(request: Request, slug?: string): Promise<void> {
  return deleteMyCardFromRequest(request, slug);
}

export async function saveMyCard(request: Request): Promise<{ slug: string }> {
  const user = await readSessionUser(request);
  if (!user) throw new HttpError("Masuk dulu untuk menyimpan kartu.", 401);
  return publishCardFromRequest(request);
}

const LINK_KEYS = new Set(Object.keys(LINK_TYPES));
/** The “qr_scan” event is stored as a click with the fixed button key "qr_scan". */
export const QR_SCAN_KEY = "qr_scan";

/**
 * Button key written to card_analytics.button: the link type, and "custom:<label>" for a
 * custom button so its own name shows up in the report.
 */
function buttonKey(body: Record<string, unknown>): string | null {
  const type = typeof body["button"] === "string" ? body["button"].trim() : "";
  if (!LINK_KEYS.has(type)) return null;
  if (type !== "custom") return type;
  const rawLabel = typeof body["label"] === "string" ? body["label"].trim() : "";
  const label = rawLabel
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .slice(0, 40)
    .trim();
  return label ? `custom:${label}` : "custom";
}

/** Builds the per-visitor hash used to dedupe one card view per day. */
export async function cardViewDedupKey(
  slug: string,
  ip: string,
  ua: string,
  day: string,
): Promise<string> {
  return sha256Hex(`${slug}:${ip}:${ua}:${day}`);
}

/** Counts a visit, a button tap or a QR scan for the owner's statistics; never blocks the visitor. */
export async function trackCardEvent(request: Request): Promise<Response> {
  const body = await readJsonBody(request);
  const slug = typeof body["slug"] === "string" ? body["slug"].trim() : "";
  const kind = body["kind"];
  if (!SLUG_PATTERN.test(slug) || (kind !== "view" && kind !== "click" && kind !== "qr_scan")) {
    return jsonResponse({ ok: false }, 400);
  }
  // card_analytics.kind only knows "view" and "click", so a QR scan is a click marked
  // with the qr_scan button key. No schema change is needed for either event.
  const storedKind = kind === "view" ? "view" : "click";
  const button = kind === "view" ? null : kind === "qr_scan" ? QR_SCAN_KEY : buttonKey(body);

  const db = await getDB();
  const card = await db
    .prepare("SELECT slug FROM public_cards WHERE slug = ?")
    .bind(slug)
    .first<{ slug: string }>();
  if (!card) return jsonResponse({ ok: false }, 404);

  // One view per visitor per day keeps the counters from being inflated by refreshes.
  if (kind === "view") {
    const ip =
      request.headers.get("CF-Connecting-IP") ||
      (request.headers.get("X-Forwarded-For") ?? "").split(",")[0]?.trim() ||
      "unknown";
    const ua = request.headers.get("User-Agent") ?? "";
    const day = nowIso().slice(0, 10);
    const viewer = await cardViewDedupKey(slug, ip, ua, day);
    const seen = await db
      .prepare("SELECT 1 FROM card_view_dedup WHERE slug = ? AND viewer = ? AND day = ?")
      .bind(slug, viewer, day)
      .first();
    if (seen) return jsonResponse({ ok: true, deduped: true });
    await db.batch([
      db
        .prepare("INSERT OR IGNORE INTO card_view_dedup (slug, viewer, day) VALUES (?, ?, ?)")
        .bind(slug, viewer, day),
      db
        .prepare(
          "INSERT INTO card_analytics (id, slug, kind, button, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(crypto.randomUUID(), slug, storedKind, button, nowIso()),
    ]);
    return jsonResponse({ ok: true });
  }

  await db
    .prepare(
      "INSERT INTO card_analytics (id, slug, kind, button, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(crypto.randomUUID(), slug, storedKind, button, nowIso())
    .run();
  return jsonResponse({ ok: true });
}

export interface CardStatsDay {
  /** Jakarta date, YYYY-MM-DD. */
  date: string;
  views: number;
  qrScans: number;
  /** Button taps that are not a QR scan. */
  clicks: number;
}

export interface CardStats {
  viewsTotal: number;
  viewsToday: number;
  viewsWeek: number;
  qrScans: number;
  qrScansWeek: number;
  /** Clicks per button in the last 7 days; custom buttons use "custom:<label>". */
  clicks: Record<string, number>;
  /** Seven rows, oldest first, so the owner sees visits, QR scans and link taps per day. */
  daily: CardStatsDay[];
}

/** Statistics of the caller's own card; PRO gets the basics, SUPER PRO everything. */
export async function cardStatsOf(user: AppUser, slug?: string): Promise<CardStats> {
  const db = await getDB();
  const cardRow =
    slug && SLUG_PATTERN.test(slug)
      ? await db
          .prepare(
            "SELECT slug, tier, expires_at FROM public_cards WHERE slug = ? AND owner_id = ?",
          )
          .bind(slug, user.id)
          .first<{ slug: string; tier: string; expires_at: string | null }>()
      : await db
          .prepare(
            "SELECT slug, tier, expires_at FROM public_cards WHERE owner_id = ? ORDER BY created_at ASC LIMIT 1",
          )
          .bind(user.id)
          .first<{ slug: string; tier: string; expires_at: string | null }>();
  if (
    activeTier({
      tier: (cardRow?.tier ?? "free") as Tier,
      expiresAt: cardRow?.expires_at ?? null,
    }) === "free"
  ) {
    throw new HttpError("Statistik kartu tersedia untuk paket PRO dan SUPER PRO.", 403);
  }
  const card = cardRow ? { slug: cardRow.slug } : null;
  const empty: CardStats = {
    viewsTotal: 0,
    viewsToday: 0,
    viewsWeek: 0,
    qrScans: 0,
    qrScansWeek: 0,
    clicks: {},
    daily: [],
  };
  if (!card) return empty;

  // "Today" starts at midnight in Jakarta (UTC+7).
  const jakartaOffset = 7 * 60 * 60 * 1000;
  const dayStart = new Date(
    Math.floor((Date.now() + jakartaOffset) / 86_400_000) * 86_400_000 - jakartaOffset,
  ).toISOString();
  const weekStart = new Date(new Date(dayStart).getTime() - 6 * 86_400_000).toISOString();

  const [views, clicks, perDay] = await Promise.all([
    db
      .prepare(
        `SELECT COUNT(*) AS total,
           SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS week_total,
           SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS day_total
         FROM card_analytics WHERE slug = ? AND kind = 'view'`,
      )
      .bind(weekStart, dayStart, card.slug)
      .first<{ total: number; week_total: number | null; day_total: number | null }>(),
    db
      .prepare(
        `SELECT button, COUNT(*) AS total,
           SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS week_total
         FROM card_analytics
         WHERE slug = ? AND kind = 'click' AND button IS NOT NULL
         GROUP BY button`,
      )
      .bind(weekStart, card.slug)
      .all<{ button: string; total: number; week_total: number | null }>(),
    // One row per Jakarta day: visits, QR scans and the other button taps.
    db
      .prepare(
        `SELECT date(created_at, '+7 hours') AS day,
           SUM(CASE WHEN kind = 'view' THEN 1 ELSE 0 END) AS views,
           SUM(CASE WHEN kind = 'click' AND button = ? THEN 1 ELSE 0 END) AS qr_scans,
           SUM(CASE WHEN kind = 'click' AND (button IS NULL OR button <> ?) THEN 1 ELSE 0 END)
             AS link_clicks
         FROM card_analytics
         WHERE slug = ? AND created_at >= ?
         GROUP BY day`,
      )
      .bind(QR_SCAN_KEY, QR_SCAN_KEY, card.slug, weekStart)
      .all<{ day: string; views: number; qr_scans: number | null; link_clicks: number | null }>(),
  ]);

  const counts: Record<string, number> = {};
  let qrScans = 0;
  let qrScansWeek = 0;
  for (const row of clicks.results ?? []) {
    const total = Number(row.total ?? 0);
    if (row.button === QR_SCAN_KEY) {
      qrScans = total;
      qrScansWeek = Number(row.week_total ?? 0);
      continue;
    }
    counts[row.button] = Number(row.week_total ?? 0);
  }
  const byDay = new Map((perDay.results ?? []).map((row) => [row.day, row] as const));
  const todayIndex = Math.floor((Date.now() + jakartaOffset) / 86_400_000);
  const daily: CardStatsDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date((todayIndex - i) * 86_400_000).toISOString().slice(0, 10);
    const row = byDay.get(date);
    daily.push({
      date,
      views: Number(row?.views ?? 0),
      qrScans: Number(row?.qr_scans ?? 0),
      clicks: Number(row?.link_clicks ?? 0),
    });
  }

  return {
    viewsTotal: Number(views?.total ?? 0),
    viewsToday: Number(views?.day_total ?? 0),
    viewsWeek: Number(views?.week_total ?? 0),
    qrScans,
    qrScansWeek,
    clicks: counts,
    daily,
  };
}
