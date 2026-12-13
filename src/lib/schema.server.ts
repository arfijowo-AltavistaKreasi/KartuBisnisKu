import type { D1Database } from "./admin-d1";

/**
 * The tables the app reads on its own routes (sign-in, cards, orders).
 * They are created on first use with CREATE TABLE IF NOT EXISTS so a fresh or
 * half-migrated D1 database never answers an auth request with a 500.
 * The matching files live in cloudflare/migrations.
 */
const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS app_users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    business TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'active',
    requested_tier TEXT,
    requested_founder INTEGER NOT NULL DEFAULT 0,
    is_founder INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT,
    is_admin INTEGER NOT NULL DEFAULT 0,
    warnings INTEGER NOT NULL DEFAULT 0,
    card_status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS app_users_email_idx ON app_users(email)`,

  `CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS user_sessions_user_idx ON user_sessions(user_id)`,

  `CREATE TABLE IF NOT EXISTS public_cards (
    slug TEXT PRIMARY KEY NOT NULL,
    owner_id TEXT,
    tier TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'active',
    data TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS public_cards_owner_idx
    ON public_cards(owner_id) WHERE owner_id IS NOT NULL`,

  `CREATE TABLE IF NOT EXISTS card_images (
    slug TEXT NOT NULL,
    slot TEXT NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (slug, slot))`,

  `CREATE TABLE IF NOT EXISTS card_analytics (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL,
    kind TEXT NOT NULL,
    button TEXT,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS card_analytics_slug_idx ON card_analytics(slug, created_at)`,

  `CREATE TABLE IF NOT EXISTS card_upgrades (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    tier TEXT NOT NULL,
    founder INTEGER NOT NULL DEFAULT 0,
    amount INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS card_upgrades_status_idx ON card_upgrades(status, created_at)`,

  `CREATE TABLE IF NOT EXISTS ai_copy_usage (
    key TEXT NOT NULL,
    day TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (key, day))`,

  // One row per paid-plan order, with the ID the buyer sends to WhatsApp.
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY NOT NULL,
    id_order TEXT NOT NULL,
    user_id TEXT,
    nama TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    paket TEXT NOT NULL,
    kode_promo TEXT NOT NULL DEFAULT '',
    nominal INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PENDING',
    card_url TEXT,
    created_at TEXT NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_id_order_idx ON orders(id_order)`,
  `CREATE INDEX IF NOT EXISTS orders_email_idx ON orders(email, status)`,

  // The admin dashboard reads these too; admin-d1.ts creates the rest.
  `CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    business TEXT NOT NULL,
    card_link TEXT NOT NULL DEFAULT '',
    tier TEXT NOT NULL DEFAULT 'free',
    joined_month TEXT NOT NULL DEFAULT '01',
    joined_year INTEGER NOT NULL DEFAULT 2026,
    expires_at TEXT,
    warnings INTEGER NOT NULL DEFAULT 0,
    card_status TEXT NOT NULL DEFAULT 'active',
    is_founder INTEGER NOT NULL DEFAULT 0,
    last_updated_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_orders (
    id TEXT PRIMARY KEY NOT NULL,
    user_email TEXT NOT NULL,
    package TEXT NOT NULL,
    amount INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    email_status TEXT NOT NULL DEFAULT 'belum_kirim',
    created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_cards (
    id TEXT PRIMARY KEY NOT NULL,
    user_email TEXT NOT NULL,
    card_link TEXT NOT NULL DEFAULT '',
    card_data TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_blocked_emails (
    email TEXT PRIMARY KEY NOT NULL,
    reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL)`,
];

let schemaReady: Promise<void> | null = null;

/** Small batches keep one failing statement from hiding the rest of the schema. */
async function createSchema(db: D1Database): Promise<boolean> {
  let allOk = true;
  for (let index = 0; index < SCHEMA_STATEMENTS.length; index += 4) {
    const chunk = SCHEMA_STATEMENTS.slice(index, index + 4);
    try {
      await db.batch(chunk.map((sql) => db.prepare(sql)));
    } catch (error) {
      allOk = false;
      console.warn("D1 schema statement skipped:", error);
    }
  }
  return allOk;
}

/**
 * Runs once per Worker isolate; a database that already has the tables is unchanged.
 * A failed run is not cached, so the next request tries again.
 */
export function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReady) {
    schemaReady = createSchema(db).then((allOk) => {
      if (!allOk) schemaReady = null;
    });
  }
  return schemaReady;
}
