import type { D1Database } from "./admin-d1";

/**
 * The tables the app reads on its own routes (sign-in, cards, orders).
 * They are created on first use with CREATE TABLE IF NOT EXISTS so a fresh or
 * half-migrated D1 database never answers an auth request with a 500.
 * The matching files live in cloudflare/migrations.
 */
const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL DEFAULT '',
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
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email)`,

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
    expires_at TEXT,
    is_founder INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL)`,
  `DROP INDEX IF EXISTS public_cards_owner_idx`,

  `CREATE TABLE IF NOT EXISTS card_images (
    slug TEXT NOT NULL,
    slot TEXT NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (slug, slot))`,

  // Uploaded card photos live here as binary data; the public card stores only /api/media/[id].
  `CREATE TABLE IF NOT EXISTS card_media (
    id TEXT PRIMARY KEY,
    card_id TEXT,
    mime_type TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')))`,
  `CREATE INDEX IF NOT EXISTS card_media_card_idx ON card_media(card_id)`,

  `CREATE TABLE IF NOT EXISTS card_analytics (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL,
    kind TEXT NOT NULL,
    button TEXT,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS card_analytics_slug_idx ON card_analytics(slug, created_at)`,

  `CREATE TABLE IF NOT EXISTS card_view_dedup (
    slug TEXT NOT NULL,
    viewer TEXT NOT NULL,
    day TEXT NOT NULL,
    PRIMARY KEY (slug, viewer, day))`,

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

  `CREATE TABLE IF NOT EXISTS auth_rate_limits (
    key TEXT PRIMARY KEY NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    reset_at TEXT NOT NULL)`,

  // One row per paid-plan order, with the ID the buyer sends to WhatsApp.
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY NOT NULL,
    id_order TEXT NOT NULL,
    user_id TEXT,
    nama TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    user_email TEXT NOT NULL DEFAULT '',
    paket TEXT NOT NULL,
    kode_promo TEXT NOT NULL DEFAULT '',
    nominal INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PENDING',
    card_url TEXT,
    card_slug TEXT,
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

  // Shared core for the UMKM SaaS ecosystem (KartuBisnisKu, DokumenKu, AsistenKu, Central).
  `CREATE TABLE IF NOT EXISTS business_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    business_name TEXT NOT NULL DEFAULT '',
    tagline TEXT NOT NULL DEFAULT '',
    phone_wa TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    logo_url TEXT NOT NULL DEFAULT '',
    signature_png_url TEXT NOT NULL DEFAULT '',
    bank_info_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS business_profiles_user_idx ON business_profiles(user_id)`,

  `CREATE TABLE IF NOT EXISTS user_subscriptions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    app_code TEXT NOT NULL CHECK (app_code IN ('ALL_BUNDLE', 'KARTUBISNISKU', 'DOKUMENKU', 'ASISTENKU')),
    tier TEXT NOT NULL DEFAULT 'FREE' CHECK (tier IN ('FREE', 'PRO', 'SUPER_PRO')),
    promo_code TEXT NOT NULL DEFAULT '',
    expires_at TEXT,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS user_subscriptions_user_app_idx ON user_subscriptions(user_id, app_code)`,

  `CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    app_code TEXT NOT NULL,
    feature_name TEXT NOT NULL,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS ai_usage_logs_user_idx ON ai_usage_logs(user_id, created_at)`,

  `CREATE TABLE IF NOT EXISTS kbk_slug_redirects (
    id TEXT PRIMARY KEY NOT NULL,
    card_id TEXT,
    user_id TEXT,
    old_slug TEXT NOT NULL,
    new_slug TEXT NOT NULL,
    changed_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS kbk_slug_redirects_old_idx ON kbk_slug_redirects(old_slug)`,
  `CREATE INDEX IF NOT EXISTS kbk_slug_redirects_user_idx ON kbk_slug_redirects(user_id, changed_at)`,

  `CREATE TABLE IF NOT EXISTS kbk_name_changes (
    id TEXT PRIMARY KEY NOT NULL,
    card_id TEXT,
    user_id TEXT,
    old_slug TEXT NOT NULL,
    new_slug TEXT NOT NULL,
    changed_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS kbk_name_changes_user_idx ON kbk_name_changes(user_id, changed_at)`,

  `CREATE TABLE IF NOT EXISTS card_versions (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL,
    owner_id TEXT,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS card_versions_slug_idx ON card_versions(slug, created_at)`,
];

/**
 * Columns an older database may lack. CREATE TABLE IF NOT EXISTS leaves an old table
 * as it is, so every missing column is added here before the app reads it.
 */
const COLUMN_REPAIRS: Record<string, Record<string, string>> = {
  users: {
    name: "TEXT NOT NULL DEFAULT ''",
    full_name: "TEXT NOT NULL DEFAULT ''",
    business: "TEXT NOT NULL DEFAULT ''",
    password_hash: "TEXT NOT NULL DEFAULT ''",
    password_salt: "TEXT NOT NULL DEFAULT ''",
    tier: "TEXT NOT NULL DEFAULT 'free'",
    status: "TEXT NOT NULL DEFAULT 'active'",
    requested_tier: "TEXT",
    requested_founder: "INTEGER NOT NULL DEFAULT 0",
    is_founder: "INTEGER NOT NULL DEFAULT 0",
    expires_at: "TEXT",
    is_admin: "INTEGER NOT NULL DEFAULT 0",
    warnings: "INTEGER NOT NULL DEFAULT 0",
    card_status: "TEXT NOT NULL DEFAULT 'active'",
    created_at: "TEXT NOT NULL DEFAULT ''",
    updated_at: "TEXT NOT NULL DEFAULT ''",
  },
  user_sessions: {
    token_hash: "TEXT NOT NULL DEFAULT ''",
    user_id: "TEXT NOT NULL DEFAULT ''",
    expires_at: "TEXT NOT NULL DEFAULT ''",
    created_at: "TEXT NOT NULL DEFAULT ''",
  },
  public_cards: {
    owner_id: "TEXT",
    tier: "TEXT NOT NULL DEFAULT 'free'",
    status: "TEXT NOT NULL DEFAULT 'active'",
    expires_at: "TEXT",
    is_founder: "INTEGER NOT NULL DEFAULT 0",
    data: "TEXT NOT NULL DEFAULT '{}'",
    created_at: "TEXT NOT NULL DEFAULT ''",
    updated_at: "TEXT NOT NULL DEFAULT ''",
  },
  card_upgrades: {
    user_id: "TEXT NOT NULL DEFAULT ''",
    email: "TEXT NOT NULL DEFAULT ''",
    card_slug: "TEXT",
    tier: "TEXT NOT NULL DEFAULT 'pro'",
    founder: "INTEGER NOT NULL DEFAULT 0",
    amount: "INTEGER NOT NULL DEFAULT 0",
    status: "TEXT NOT NULL DEFAULT 'pending'",
    created_at: "TEXT NOT NULL DEFAULT ''",
    updated_at: "TEXT NOT NULL DEFAULT ''",
  },
  orders: {
    email: "TEXT NOT NULL DEFAULT ''",
    user_email: "TEXT NOT NULL DEFAULT ''",
    card_slug: "TEXT",
  },
  admin_orders: {
    user_email: "TEXT NOT NULL DEFAULT ''",
    package: "TEXT NOT NULL DEFAULT ''",
    amount: "INTEGER NOT NULL DEFAULT 0",
    status: "TEXT NOT NULL DEFAULT 'pending'",
    email_status: "TEXT NOT NULL DEFAULT 'belum_kirim'",
    created_at: "TEXT NOT NULL DEFAULT ''",
  },
  admin_cards: {
    user_email: "TEXT NOT NULL DEFAULT ''",
    card_link: "TEXT NOT NULL DEFAULT ''",
    card_data: "TEXT NOT NULL DEFAULT '{}'",
    status: "TEXT NOT NULL DEFAULT 'active'",
    created_at: "TEXT NOT NULL DEFAULT ''",
  },
  // An older table without "key" made every AI request fail with "no such column: key".
  ai_copy_usage: {
    key: "TEXT NOT NULL DEFAULT ''",
    day: "TEXT NOT NULL DEFAULT ''",
    count: "INTEGER NOT NULL DEFAULT 0",
    updated_at: "TEXT NOT NULL DEFAULT ''",
  },
};

/** Values of an old column that belong in the newer column name. */
const LEGACY_COPY: Record<string, Record<string, string[]>> = {
  orders: {
    user_email: ["email"],
    email: ["user_email"],
  },
  users: {
    name: ["nama", "full_name"],
    full_name: ["name"],
    business: ["nama_bisnis", "business_name"],
    password_salt: ["salt"],
  },
};

interface ColumnInfo {
  exists: boolean;
  /** NOT NULL without a default: an INSERT that omits this column fails. */
  required: boolean;
}

async function tableColumns(
  db: D1Database,
  table: string,
): Promise<Map<string, ColumnInfo> | null> {
  try {
    const result = await db
      .prepare(`PRAGMA table_info(${table})`)
      .all<{ name: string; notnull: number; dflt_value: string | null }>();
    const columns = new Map<string, ColumnInfo>();
    for (const row of result.results ?? []) {
      columns.set(String(row.name), {
        exists: true,
        required: Number(row.notnull) === 1 && row.dflt_value === null,
      });
    }
    return columns;
  } catch (error) {
    console.warn(`D1 table info for ${table} skipped:`, error);
    return null;
  }
}

/** Adds the columns of an older table in place; an already-complete table is untouched. */
async function repairColumns(db: D1Database): Promise<void> {
  for (const [table, columns] of Object.entries(COLUMN_REPAIRS)) {
    const existing = await tableColumns(db, table);
    const added = new Set<string>();
    for (const [column, definition] of Object.entries(columns)) {
      if (existing?.has(column)) continue;
      try {
        await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
        added.add(column);
      } catch (error) {
        console.warn(`D1 column ${table}.${column} skipped:`, error);
      }
    }

    const legacy = LEGACY_COPY[table];
    if (!legacy || !existing) continue;
    for (const [target, sources] of Object.entries(legacy)) {
      if (!added.has(target)) continue;
      for (const source of sources) {
        if (!existing.has(source)) continue;
        try {
          await db
            .prepare(
              `UPDATE ${table} SET ${target} = ${source} WHERE (${target} IS NULL OR ${target} = '')`,
            )
            .run();
          break;
        } catch (error) {
          console.warn(`D1 copy ${table}.${source} -> ${target} skipped:`, error);
        }
      }
    }

    // A legacy column that is still NOT NULL blocks every new INSERT; the value now
    // lives in the new column, so the old one can go.
    for (const sources of Object.values(legacy)) {
      for (const source of sources) {
        if (!existing.get(source)?.required) continue;
        try {
          await db.prepare(`ALTER TABLE ${table} DROP COLUMN ${source}`).run();
          existing.delete(source);
        } catch (error) {
          console.warn(`D1 drop ${table}.${source} skipped:`, error);
        }
      }
    }
  }
}

let schemaReady: Promise<void> | null = null;
/** At most one retry: a statement that can never succeed must not run on every request. */
let schemaAttempts = 0;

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
  await repairColumns(db);
  return allOk;
}

/**
 * Runs once per Worker isolate; a database that already has the tables is unchanged.
 * A failed run is not cached, so the next request tries again.
 */
export function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReady) {
    schemaReady = createSchema(db).then((allOk) => {
      schemaAttempts += 1;
      if (!allOk && schemaAttempts < 2) schemaReady = null;
    });
  }
  return schemaReady;
}
