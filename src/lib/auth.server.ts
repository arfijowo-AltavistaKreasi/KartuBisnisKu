import type { D1Database } from "./admin-d1";
import {
  addDaysIso,
  createPasswordRecord,
  getDB,
  hashPassword,
  HttpError,
  nowIso,
  randomHex,
  sha256Hex,
} from "./d1";
import { SITE_URL } from "./brand";
import type { Membership } from "./pricing";
import { FOUNDER_SLOTS, PROMO58_NAME, type PaidTier, type Tier } from "./templates";

export const SESSION_COOKIE = "kb_session";
const SESSION_DAYS = 30;
const MIN_PASSWORD_LENGTH = 8;

function sameHashLocal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

export interface AppUser {
  id: string;
  email: string;
  name: string;
  business: string;
  tier: Tier;
  status: "active" | "pending";
  requestedTier: PaidTier | null;
  requestedFounder: boolean;
  isFounder: boolean;
  expiresAt: string | null;
  isAdmin: boolean;
  cardStatus: "active" | "blocked";
}

interface AppUserRow {
  id: string;
  email: string;
  name: string;
  business: string;
  tier: string;
  status: string;
  requested_tier: string | null;
  requested_founder: number;
  is_founder: number;
  expires_at: string | null;
  is_admin: number;
  card_status: string;
}

const USER_COLUMNS = `id, email, name, business, tier, status, requested_tier,
  requested_founder, is_founder, expires_at, is_admin, card_status`;

const KBK_APP_CODE = "KARTUBISNISKU";

function clientIp(request: Request | null): string {
  if (!request) return "unknown";
  const forwarded = request.headers.get("X-Forwarded-For");
  const fromForwarded = forwarded ? forwarded.split(",")[0]?.trim() : "";
  return request.headers.get("CF-Connecting-IP") || fromForwarded || "unknown";
}

async function enforceRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const now = Date.now();
  const resetAt = new Date(
    Math.ceil(now / (windowSeconds * 1000)) * windowSeconds * 1000,
  ).toISOString();
  const row = await db
    .prepare("SELECT count, reset_at FROM auth_rate_limits WHERE key = ?")
    .bind(key)
    .first<{ count: number; reset_at: string }>();
  if (!row || new Date(row.reset_at).getTime() <= now) {
    await db
      .prepare(
        "INSERT INTO auth_rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = ?",
      )
      .bind(key, resetAt, resetAt)
      .run();
    return;
  }
  if (row.count >= limit) {
    throw new HttpError("Terlalu banyak percobaan. Coba lagi beberapa menit lagi.", 429);
  }
  await db.prepare("UPDATE auth_rate_limits SET count = count + 1 WHERE key = ?").bind(key).run();
}

function mapSubscriptionTier(value: string): Tier {
  const upper = String(value ?? "").toUpperCase();
  if (upper === "SUPER_PRO") return "superpro";
  if (upper === "PRO") return "pro";
  return "free";
}

/** Reads the KBK tier from the shared user_subscriptions table, or null when absent. */
async function readKbkSubscription(
  db: D1Database,
  userId: string,
): Promise<{ tier: Tier; expiresAt: string | null } | null> {
  try {
    const row = await db
      .prepare(
        "SELECT tier, expires_at FROM user_subscriptions WHERE user_id = ? AND app_code = ? LIMIT 1",
      )
      .bind(userId, KBK_APP_CODE)
      .first<{ tier: string; expires_at: string | null }>();
    if (!row) return null;
    return { tier: mapSubscriptionTier(row.tier), expiresAt: row.expires_at };
  } catch (error) {
    console.warn("KBK subscription read skipped:", error);
    return null;
  }
}

/** Prefers the shared subscription tier over users.tier, keeping users.tier as fallback. */
async function enrichUserRow<T extends AppUserRow>(db: D1Database, row: T): Promise<T> {
  const sub = await readKbkSubscription(db, row.id);
  if (!sub) return row;
  return { ...row, tier: sub.tier, expires_at: sub.expiresAt ?? row.expires_at } as T;
}

const TIERS: Tier[] = ["free", "pro", "superpro"];

function toAppUser(row: AppUserRow): AppUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    business: row.business,
    tier: TIERS.includes(row.tier as Tier) ? (row.tier as Tier) : "free",
    status: row.status === "pending" ? "pending" : "active",
    requestedTier:
      row.requested_tier === "pro" || row.requested_tier === "superpro" ? row.requested_tier : null,
    requestedFounder: Boolean(row.requested_founder),
    isFounder: Boolean(row.is_founder),
    expiresAt: row.expires_at,
    isAdmin: Boolean(row.is_admin),
    cardStatus: row.card_status === "blocked" ? "blocked" : "active",
  };
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

export function sessionCookie(token: string): string {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function createSession(db: D1Database, userId: string): Promise<string> {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const now = nowIso();
  const expiresAt = addDaysIso(SESSION_DAYS);
  const result = await db
    .prepare(
      "INSERT INTO user_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    )
    .bind(tokenHash, userId, expiresAt, now)
    .run();
  if (!result.success) throw new HttpError("Sesi belum bisa dibuat. Coba lagi.", 500);
  return token;
}

/** The signed-in user of this request, or null. Expired sessions are left to expire. */
export async function readSessionUser(request: Request): Promise<AppUser | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const db = await getDB();
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.business, u.tier, u.status, u.requested_tier,
        u.requested_founder, u.is_founder, u.expires_at, u.is_admin, u.card_status
       FROM user_sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, nowIso())
    .first<AppUserRow>();
  if (!row) return null;
  const enriched = await enrichUserRow(db, row);
  return toAppUser(enriched);
}

export async function requireSessionUser(request: Request): Promise<AppUser> {
  const user = await readSessionUser(request);
  if (!user) throw new HttpError("Masuk dulu untuk melanjutkan.", 401);
  return user;
}

export async function requireAdminUser(request: Request): Promise<AppUser> {
  const user = await requireSessionUser(request);
  if (!user.isAdmin) throw new HttpError("Halaman ini hanya untuk admin.", 403);
  return user;
}

export function membershipOf(user: AppUser | null): Membership | null {
  if (!user) return null;
  const active = user.tier !== "free" && Boolean(user.expiresAt);
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    tier: user.tier,
    status: user.requestedTier ? "pending" : active ? "active" : "none",
    requestedTier: user.requestedTier,
    requestedFounder: user.requestedFounder,
    requestedAt: null,
    isFounder: user.isFounder,
    expiresAt: user.expiresAt,
    approvalEmail: null,
    reminderEmail: null,
  };
}

export async function founderSlotsUsed(db?: D1Database): Promise<number> {
  const database = db ?? (await getDB());
  const row = await database
    .prepare("SELECT COUNT(*) AS used FROM card_upgrades WHERE status = 'approved' AND founder = 1")
    .first<{ used: number }>();
  let used = Number(row?.used ?? 0);
  try {
    // The admin table may not exist in an older database; that is not an error.
    const adminRow = await database
      .prepare("SELECT COUNT(*) AS used FROM admin_users WHERE is_founder = 1")
      .first<{ used: number }>();
    used += Number(adminRow?.used ?? 0);
  } catch {
    // Ignore: admin_users is optional for the public slot count.
  }
  return used;
}

export interface AccountState {
  user: AppUser | null;
  membership: Membership | null;
  founderUsed: number;
}

export async function accountState(request: Request): Promise<AccountState> {
  const db = await getDB();
  const user = await readSessionUser(request);
  return { user, membership: membershipOf(user), founderUsed: await founderSlotsUsed(db) };
}

function readString(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

function validateEmail(email: string): void {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new HttpError("Alamat email belum benar.", 400);
  }
}

/** The block list is optional: a missing table must not break sign-in. */
async function assertNotBlocked(db: D1Database, email: string): Promise<void> {
  try {
    const blocked = await db
      .prepare("SELECT email FROM admin_blocked_emails WHERE email = ?")
      .bind(email)
      .first<{ email: string }>();
    if (blocked) throw new HttpError("Email ini diblokir. Hubungi admin.", 403);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.warn("Blocked-email check skipped", error);
  }
}

async function findByEmail(db: D1Database, email: string) {
  return db
    .prepare(`SELECT ${USER_COLUMNS}, password_hash, password_salt FROM users WHERE email = ?`)
    .bind(email)
    .first<AppUserRow & { password_hash: string; password_salt: string }>();
}

export async function registerUser(
  requestOrBody: Request | Record<string, unknown>,
  maybeBody?: Record<string, unknown>,
): Promise<Response> {
  const request = requestOrBody instanceof Request ? requestOrBody : null;
  const body = request ? (maybeBody ?? {}) : (requestOrBody as Record<string, unknown>);
  const email = readString(body, "email").toLowerCase();
  const password = readString(body, "password");
  const name = readString(body, "name").slice(0, 120);
  const business = readString(body, "business").slice(0, 160);

  validateEmail(email);
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(`Password minimal ${MIN_PASSWORD_LENGTH} karakter.`, 400);
  }

  const db = await getDB();
  await enforceRateLimit(db, `register:ip:${clientIp(request)}`, 10, 600);
  await assertNotBlocked(db, email);
  if (await findByEmail(db, email)) {
    throw new HttpError("Email sudah terdaftar. Masuk dengan password Anda.", 409);
  }

  const record = await createPasswordRecord(password);
  const id = crypto.randomUUID();
  const now = nowIso();

  await db
    .prepare(
      `INSERT INTO users
        (id, email, name, business, password_hash, password_salt, tier, status,
         requested_tier, requested_founder, is_founder, expires_at, is_admin,
         warnings, card_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'free', 'active', NULL, 0, 0, NULL, 0, 0, 'active', ?, ?)`,
    )
    .bind(id, email, name, business, record.hash, record.salt, now, now)
    .run();

  // Mirror the free plan into the shared subscription table (best effort).
  try {
    await db
      .prepare(
        `INSERT INTO user_subscriptions (id, user_id, app_code, tier, promo_code, expires_at, created_at)
         VALUES (?, ?, 'KARTUBISNISKU', 'FREE', '', NULL, ?)`,
      )
      .bind(crypto.randomUUID(), id, now)
      .run();
  } catch (error) {
    console.warn("KBK subscription insert skipped:", error);
  }

  const user = toAppUser({
    id,
    email,
    name,
    business,
    tier: "free",
    status: "active",
    requested_tier: null,
    requested_founder: 0,
    is_founder: 0,
    expires_at: null,
    is_admin: 0,
    card_status: "active",
  });
  const token = await createSession(db, id);

  // Welcome email is best effort: a mail failure must not block the new account.
  try {
    const { sendWelcomeEmail } = await import("./membership-emails.server");
    const sent = await sendWelcomeEmail({ name, email, createdAt: now });
    if (!sent) console.warn("Welcome email was not sent for", email);
  } catch (error) {
    console.error("Welcome email failed", error);
  }

  return Response.json(
    { user, membership: membershipOf(user) },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": sessionCookie(token) } },
  );
}

export async function loginUser(
  requestOrBody: Request | Record<string, unknown>,
  maybeBody?: Record<string, unknown>,
): Promise<Response> {
  const request = requestOrBody instanceof Request ? requestOrBody : null;
  const body = request ? (maybeBody ?? {}) : (requestOrBody as Record<string, unknown>);
  const email = readString(body, "email").toLowerCase();
  const password = readString(body, "password");
  validateEmail(email);

  const db = await getDB();
  await enforceRateLimit(db, `login:ip:${clientIp(request)}`, 30, 600);
  await enforceRateLimit(db, `login:email:${email}`, 8, 600);
  await assertNotBlocked(db, email);
  const row = await findByEmail(db, email);
  if (!row) {
    throw new HttpError("Email atau password salah.", 401);
  }
  // Verify with the fast native path first; fall back to the pure-JS path for
  // legacy hashes that use more than 100,000 iterations.
  const nativeHash = await hashPassword(password, row.password_salt);
  let passwordOk = sameHashLocal(nativeHash, row.password_hash);
  let legacyMatch = false;
  if (!passwordOk) {
    for (const iterations of [120_000]) {
      const legacyHash = await hashPassword(password, row.password_salt, iterations);
      if (sameHashLocal(legacyHash, row.password_hash)) {
        passwordOk = true;
        legacyMatch = true;
        break;
      }
    }
  }
  if (!passwordOk) {
    throw new HttpError("Email atau password salah.", 401);
  }
  // Re-hash legacy passwords to the supported iteration count on successful login.
  if (legacyMatch) {
    try {
      const record = await createPasswordRecord(password);
      await db
        .prepare(
          "UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?",
        )
        .bind(record.hash, record.salt, nowIso(), row.id)
        .run();
    } catch (error) {
      console.warn("Password re-hash skipped:", error);
    }
  }
  const enriched = await enrichUserRow(db, row);
  if (toAppUser(enriched).cardStatus === "blocked") {
    throw new HttpError("Akun ini diblokir. Hubungi admin.", 403);
  }

  const token = await createSession(db, row.id);
  return Response.json(
    { user: toAppUser(enriched), membership: membershipOf(toAppUser(enriched)) },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": sessionCookie(token) } },
  );
}

export async function logoutUser(request: Request): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) {
    const db = await getDB();
    await db
      .prepare("DELETE FROM user_sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token))
      .run();
  }
  return Response.json(
    { user: null, membership: null },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": clearedSessionCookie() } },
  );
}

/** A paid-plan order as the buyer sees it: the ID goes into the WhatsApp message. */
export interface UpgradeOrder {
  idOrder: string;
  nama: string;
  email: string;
  tier: PaidTier;
  paket: string;
  kodePromo: string;
  nominal: number;
  cardUrl: string;
  createdAt: string;
}

/** KB-20261213-A1B2 */
function newOrderId(now: Date): string {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `KB-${day}-${randomHex(2).toUpperCase()}`;
}

/** Records "Menunggu Verifikasi", the order (orders + admin_orders) and returns its ID. */
export async function requestBundleForUser(
  request: Request,
  body: Record<string, unknown>,
): Promise<{ order: UpgradeOrder }> {
  const user = await requireSessionUser(request);
  const tier = readString(body, "tier");
  if (tier !== "pro" && tier !== "superpro") throw new HttpError("Paket tidak dikenal.", 400);
  const count = Number(body["count"]);
  if (![3, 10].includes(count)) throw new HttpError("Jumlah kartu bundling tidak valid.", 400);
  const name = readString(body, "name") || user.name || user.email;
  const phone = readString(body, "phone");
  const email = (readString(body, "email") || user.email).toLowerCase();
  validateEmail(email);
  if (!phone) throw new HttpError("Nomor WhatsApp wajib diisi.", 400);

  const db = await getDB();
  const founderUsed = await founderSlotsUsed(db);
  const founder = founderUsed < FOUNDER_SLOTS;
  const { offerFor, cardDiscountMultiplier } = await import("./pricing");
  const offer = offerFor(tier as PaidTier, founder);
  const base = offer.amount;
  let total = 0;
  for (let i = 1; i <= count; i++) {
    total += Math.round(base * cardDiscountMultiplier(i));
  }

  const now = nowIso();
  const idOrder = newOrderId(new Date(now));
  const packageName = `Paket ${count} Kartu ${tier === "superpro" ? "SUPER PRO" : "PRO"}`;

  const statements = [
    db
      .prepare(
        `INSERT INTO admin_orders (id, user_email, package, amount, status, email_status, created_at)
         VALUES (?, ?, ?, ?, 'pending', 'belum_kirim', ?)`,
      )
      .bind(crypto.randomUUID(), email, packageName, total, now),
    db
      .prepare(
        `INSERT INTO orders
          (id, id_order, user_id, nama, email, user_email, paket, kode_promo, nominal, status, card_url, card_slug, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, NULL, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        idOrder,
        user.id,
        name,
        email,
        email,
        packageName,
        founder ? PROMO58_NAME : "",
        total,
        `${SITE_URL}/akun`,
        now,
      ),
  ];
  await db.batch(statements);

  return {
    order: {
      idOrder,
      nama: name,
      email,
      tier: tier as PaidTier,
      paket: packageName,
      kodePromo: founder ? PROMO58_NAME : "",
      nominal: total,
      cardUrl: `${SITE_URL}/akun`,
      createdAt: now,
    },
  };
}

export async function requestUpgradeForUser(
  request: Request,
  body: Record<string, unknown>,
): Promise<{ user: AppUser; order: UpgradeOrder }> {
  const user = await requireSessionUser(request);
  const tier = readString(body, "tier");
  if (tier !== "pro" && tier !== "superpro") throw new HttpError("Paket tidak dikenal.", 400);
  const cardSlug = readString(body, "cardSlug");

  const db = await getDB();
  const founderUsed = await founderSlotsUsed(db);
  const founder = founderUsed < FOUNDER_SLOTS;
  const { offerFor, cardDiscountMultiplier } = await import("./pricing");
  const offer = offerFor(tier, founder);
  const now = nowIso();

  // A second click sends the buyer back to the same pending order, not a new one.
  const pending = await db
    .prepare(
      `SELECT id_order, nama, COALESCE(NULLIF(email, ''), user_email) AS email, paket, kode_promo, nominal, card_url, created_at
       FROM orders WHERE (email = ? OR user_email = ?) AND paket = ? AND status = 'PENDING'
       ORDER BY created_at DESC LIMIT 1`,
    )
    .bind(user.email, user.email, offer.name)
    .first<{
      id_order: string;
      nama: string;
      email: string;
      paket: string;
      kode_promo: string;
      nominal: number;
      card_url: string | null;
      created_at: string;
    }>();

  let card: { slug: string; tier: string; expires_at: string | null } | null = null;
  if (cardSlug) {
    card = await db
      .prepare("SELECT slug, tier, expires_at FROM public_cards WHERE slug = ? AND owner_id = ?")
      .bind(cardSlug, user.id)
      .first<{ slug: string; tier: string; expires_at: string | null }>();
    if (!card) throw new HttpError("Kartu tidak ditemukan.", 404);
  } else {
    card = await db
      .prepare(
        "SELECT slug, tier, expires_at FROM public_cards WHERE owner_id = ? ORDER BY created_at ASC LIMIT 1",
      )
      .bind(user.id)
      .first<{ slug: string; tier: string; expires_at: string | null }>();
  }

  const paidCountRow = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM public_cards WHERE owner_id = ? AND tier IN ('pro', 'superpro') AND (expires_at IS NULL OR expires_at > ?)",
    )
    .bind(user.id, now)
    .first<{ n: number }>();
  const paidCount = Number(paidCountRow?.n ?? 0);
  const cardExpires = card?.expires_at ?? null;
  const upgradingPaid =
    (card?.tier === "pro" || card?.tier === "superpro") &&
    (cardExpires === null || new Date(cardExpires).getTime() > new Date(now).getTime());
  const position = upgradingPaid ? 1 : paidCount + 1;
  const amount = Math.round(offer.amount * cardDiscountMultiplier(position));

  const order: UpgradeOrder = pending
    ? {
        idOrder: pending.id_order,
        nama: pending.nama,
        email: pending.email,
        tier,
        paket: pending.paket,
        kodePromo: pending.kode_promo,
        nominal: Number(pending.nominal),
        cardUrl: pending.card_url ?? `${SITE_URL}/akun`,
        createdAt: pending.created_at,
      }
    : {
        idOrder: newOrderId(new Date(now)),
        nama: user.name || user.email,
        email: user.email,
        tier,
        paket: offer.name,
        kodePromo: founder ? PROMO58_NAME : "",
        nominal: amount,
        cardUrl: card ? `${SITE_URL}/${card.slug}` : `${SITE_URL}/akun`,
        createdAt: now,
      };

  const statements = [
    db
      .prepare(
        "UPDATE users SET status = 'pending', requested_tier = ?, requested_founder = ?, updated_at = ? WHERE id = ?",
      )
      .bind(tier, founder ? 1 : 0, now, user.id),
    db.prepare("DELETE FROM card_upgrades WHERE user_id = ? AND status = 'pending'").bind(user.id),
    db
      .prepare(
        `INSERT INTO card_upgrades (id, user_id, email, card_slug, tier, founder, amount, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        user.id,
        user.email,
        card?.slug ?? null,
        tier,
        founder ? 1 : 0,
        amount,
        now,
        now,
      ),
    db
      .prepare(
        `INSERT INTO admin_orders (id, user_email, package, amount, status, email_status, created_at)
         VALUES (?, ?, ?, ?, 'pending', 'belum_kirim', ?)`,
      )
      .bind(crypto.randomUUID(), user.email, offer.name, amount, now),
  ];

  if (!pending) {
    statements.push(
      db
        .prepare(
          `INSERT INTO orders
            (id, id_order, user_id, nama, email, user_email, paket, kode_promo, nominal, status, card_url, card_slug, created_at)

           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          order.idOrder,
          user.id,
          order.nama,
          order.email,
          order.email,
          order.paket,
          order.kodePromo,
          order.nominal,
          order.cardUrl,
          card?.slug ?? null,
          now,
        ),
    );
  }

  await db.batch(statements);

  return { user, order };
}
