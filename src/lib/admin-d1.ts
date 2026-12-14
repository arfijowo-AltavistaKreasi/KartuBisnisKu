import { z } from "zod";
import { createPasswordRecord, verifyPassword } from "./d1";

export interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta?: {
    changes?: number;
  };
}

export interface D1PreparedStatement {
  bind(...values: Array<string | number | null>): D1PreparedStatement;
  all<T = unknown>(): Promise<D1Result<T>>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

export interface AdminD1Environment {
  DB?: D1Database;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_ADMIN_AUD?: string;
  CF_ACCESS_ALLOWED_EMAILS?: string;
}

export type AdminTier = "free" | "pro" | "superpro" | "founder";
export type AdminCardStatus = "active" | "warning" | "frozen" | "blocked";
export type AdminOrderStatus = "pending" | "paid" | "refunded" | "free";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  business: string;
  cardLink: string;
  tier: AdminTier;
  joinedMonth: string;
  joinedYear: number;
  expiresAt: string | null;
  warnings: number;
  cardStatus: AdminCardStatus;
  isFounder: boolean;
  isAdmin: boolean;
  /** true when the row comes from users (a real login account). */
  isRegistered: boolean;
  slug: string;
  lastUpdatedBy: string | null;
  createdAt: string;
}

/** A paid-plan request written by the user (card_upgrades) or a manual admin order. */
export interface AdminUpgrade {
  id: string;
  email: string;
  tier: "pro" | "superpro";
  founder: boolean;
  amount: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

/** A live card in public_cards with its traffic numbers. */
export interface AdminPublicCard {
  slug: string;
  email: string | null;
  tier: string;
  status: "active" | "frozen" | "blocked";
  updatedAt: string;
}

export interface AdminOrder {
  id: string;
  id_order: string | null;
  user_id: string | null;
  nama: string;
  email: string;
  paket: string;
  kode_promo: string;
  nominal: number;
  status: AdminOrderStatus;
  card_url: string | null;
  created_at: string;
}

export interface AdminCard {
  id: string;
  userEmail: string;
  cardLink: string;
  cardData: string;
  status: "active" | "frozen" | "blocked";
  createdAt: string;
}

export interface AdminVoucher {
  id: string;
  code: string;
  discountAmount: number;
  usedCount: number;
  maxUse: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminReport {
  id: string;
  reporter: string;
  reportedCard: string;
  reason: string;
  status: "pending" | "acted" | "rejected";
  createdAt: string;
}

export interface AdminTicket {
  id: string;
  userEmail: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "closed";
  createdAt: string;
}

export interface AdminBroadcast {
  id: string;
  title: string;
  body: string;
  createdBy: string;
  createdAt: string;
}

export interface AdminBlockedEmail {
  email: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface AdminLog {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string | null;
  reason: string | null;
  createdAt: string;
}

export interface AdminAnalytics {
  slug: string;
  views: number;
  clicks: number;
  lastSeen: string | null;
}

export interface AdminDatabase {
  users: AdminUser[];
  orders: AdminOrder[];
  cards: AdminCard[];
  analytics: AdminAnalytics[];
  upgrades: AdminUpgrade[];
  publicCards: AdminPublicCard[];
  vouchers: AdminVoucher[];
  reports: AdminReport[];
  tickets: AdminTicket[];
  broadcasts: AdminBroadcast[];
  blockedEmails: AdminBlockedEmail[];
  logs: AdminLog[];
  founderSlotsUsed: number;
  founderSlotsTotal: number;
}

export interface AdminDatabasePage {
  data: AdminDatabase;
  nextOffset: number | null;
}

const ADMIN_DATA_PAGE_SIZE = 250;
/** PROMO58 quota: one founder slot per user while this many slots are free. */
const FOUNDER_SLOT_TOTAL = 58;

const userCreateSchema = z.object({
  type: z.literal("user.create"),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  business: z.string().trim().min(1).max(160),
  cardLink: z.string().trim().max(500).default(""),
  tier: z.enum(["free", "pro", "superpro", "founder"]),
  joinedMonth: z.string().regex(/^(0[1-9]|1[0-2])$/),
  joinedYear: z.number().int().min(2020).max(2100),
  expiresAt: z.string().nullable().default(null),
});

const orderCreateSchema = z.object({
  type: z.literal("order.create"),
  userEmail: z.string().trim().email().max(254),
  packageName: z.string().trim().min(1).max(80),
  amount: z.number().int().min(0).max(1_000_000_000),
  status: z.enum(["pending", "paid", "refunded", "free"]),
});

const voucherCreateSchema = z.object({
  type: z.literal("voucher.create"),
  code: z.string().trim().min(3).max(40),
  discountAmount: z.number().int().min(1).max(1_000_000_000),
  maxUse: z.number().int().min(1).max(1_000_000),
});

const reportCreateSchema = z.object({
  type: z.literal("report.create"),
  reporter: z.string().trim().min(1).max(254),
  reportedCard: z.string().trim().min(1).max(500),
  reason: z.string().trim().min(1).max(2000),
});

const ticketCreateSchema = z.object({
  type: z.literal("ticket.create"),
  userEmail: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(4000),
});

const broadcastCreateSchema = z.object({
  type: z.literal("broadcast.create"),
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(5000),
});

const adminActionSchema = z.discriminatedUnion("type", [
  userCreateSchema,
  orderCreateSchema,
  voucherCreateSchema,
  reportCreateSchema,
  ticketCreateSchema,
  broadcastCreateSchema,
  z.object({
    type: z.literal("user.action"),
    id: z.string().uuid(),
    action: z.enum(["warning", "extend", "freeze", "unfreeze", "block"]),
  }),
  z.object({
    type: z.literal("user.set-tier"),
    id: z.string().uuid(),
    tier: z.enum(["free", "pro", "superpro", "founder"]),
  }),
  z.object({
    type: z.literal("user.set-admin"),
    id: z.string().uuid(),
    isAdmin: z.boolean(),
  }),
  z.object({
    type: z.literal("upgrade.approve"),
    id: z.string().uuid(),
  }),
  z.object({
    type: z.literal("upgrade.reject"),
    id: z.string().uuid(),
  }),
  z.object({
    type: z.literal("card.status"),
    slug: z.string().trim().min(1).max(120),
    status: z.enum(["active", "frozen", "blocked"]),
  }),
  z.object({
    type: z.literal("order.action"),
    id: z.string().uuid(),
    action: z.enum(["paid", "refunded", "email-sent"]),
  }),
  z.object({
    type: z.literal("order.delete"),
    id: z.string().uuid(),
  }),
  z.object({
    type: z.literal("voucher.toggle"),
    id: z.string().uuid(),
  }),
  z.object({
    type: z.literal("report.action"),
    id: z.string().uuid(),
    action: z.enum(["acted", "rejected"]),
  }),
  z.object({
    type: z.literal("ticket.action"),
    id: z.string().uuid(),
    status: z.enum(["open", "in_progress", "closed"]),
  }),
  z.object({
    type: z.literal("email.block"),
    email: z.string().trim().email().max(254),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({
    type: z.literal("master.open"),
    id: z.string().uuid(),
    reason: z.string().trim().min(1).max(1000),
  }),
  z.object({
    type: z.literal("master.close"),
    id: z.string().uuid(),
    reason: z.string().trim().min(1).max(1000),
  }),
  z.object({
    type: z.literal("database.reset"),
    confirmation: z.literal("RESET"),
  }),
]);

export type AdminAction = z.infer<typeof adminActionSchema>;

type BlockEmailAction = Extract<AdminAction, { type: "email.block" }>;

class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function getDB(environment: AdminD1Environment): D1Database {
  if (!environment.DB) {
    throw new Error("Cloudflare D1 binding DB is not configured.");
  }
  return environment.DB;
}

export async function saveDB(
  database: D1Database,
  statements: D1PreparedStatement[],
): Promise<D1Result[]> {
  const results = await database.batch(statements);
  if (results.some((result) => !result.success)) {
    throw new Error("D1 batch write failed.");
  }
  return results;
}

/** Reads a table that may not exist yet; a failed query returns no rows instead of a 500. */
async function safeAll<T>(
  database: D1Database,
  sql: string,
  values: Array<string | number | null> = [],
): Promise<T[]> {
  try {
    const statement = values.length ? database.prepare(sql).bind(...values) : database.prepare(sql);
    const result = await statement.all<T>();
    return result.results ?? [];
  } catch (error) {
    console.warn("Optional D1 query skipped:", error);
    return [];
  }
}

/** Same as safeAll but keeps a single row. */
async function safeFirst<T>(
  database: D1Database,
  sql: string,
  values: Array<string | number | null> = [],
): Promise<T | null> {
  try {
    const statement = values.length ? database.prepare(sql).bind(...values) : database.prepare(sql);
    return await statement.first<T>();
  } catch (error) {
    console.warn("Optional D1 row skipped:", error);
    return null;
  }
}

/** Optional admin tables self-create on first use, so an old database never throws. */
const OPTIONAL_TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS admin_vouchers (
     id TEXT PRIMARY KEY NOT NULL, code TEXT NOT NULL UNIQUE,
     discount_amount INTEGER NOT NULL, used_count INTEGER NOT NULL DEFAULT 0,
     max_use INTEGER NOT NULL, is_active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_reports (
     id TEXT PRIMARY KEY NOT NULL, reporter TEXT NOT NULL, reported_card TEXT NOT NULL,
     reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_tickets (
     id TEXT PRIMARY KEY NOT NULL, user_email TEXT NOT NULL, subject TEXT NOT NULL,
     message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_broadcasts (
     id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
     created_by TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_blocked_emails (
     email TEXT PRIMARY KEY NOT NULL, reason TEXT NOT NULL,
     created_by TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_logs (
     id TEXT PRIMARY KEY NOT NULL, actor_email TEXT NOT NULL, action TEXT NOT NULL,
     target_type TEXT NOT NULL, target_id TEXT, reason TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_orders (
     id TEXT PRIMARY KEY NOT NULL, user_email TEXT NOT NULL, package TEXT NOT NULL,
     amount INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending',
     email_status TEXT NOT NULL DEFAULT 'belum_kirim', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_cards (
     id TEXT PRIMARY KEY NOT NULL, user_email TEXT NOT NULL, card_link TEXT NOT NULL DEFAULT '',
     card_data TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'active',
     created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_users (
     id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, business TEXT NOT NULL,
     card_link TEXT NOT NULL DEFAULT '', tier TEXT NOT NULL DEFAULT 'free',
     joined_month TEXT NOT NULL DEFAULT '01', joined_year INTEGER NOT NULL DEFAULT 2026,
     expires_at TEXT, warnings INTEGER NOT NULL DEFAULT 0, card_status TEXT NOT NULL DEFAULT 'active',
     is_founder INTEGER NOT NULL DEFAULT 0, last_updated_by TEXT,
     created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (
     id TEXT PRIMARY KEY NOT NULL, id_order TEXT NOT NULL, user_id TEXT,
     nama TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', user_email TEXT NOT NULL DEFAULT '',
     paket TEXT NOT NULL, kode_promo TEXT NOT NULL DEFAULT '', nominal INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'PENDING', card_url TEXT, created_at TEXT NOT NULL)`,
];

let optionalTablesReady = false;

/** Creates the optional admin tables once per isolate. Never throws. */
export async function ensureAdminTables(database: D1Database): Promise<void> {
  if (optionalTablesReady) return;
  for (const sql of OPTIONAL_TABLE_STATEMENTS) {
    try {
      await database.prepare(sql).run();
    } catch (error) {
      console.warn("Optional admin table skipped:", error);
    }
  }
  // Auto-migrate old "orders" tables that predate the id_order column.
  const orderColumns = [
    "id_order TEXT",
    "user_id TEXT",
    "nama TEXT NOT NULL DEFAULT ''",
    "email TEXT NOT NULL DEFAULT ''",
    "user_email TEXT NOT NULL DEFAULT ''",
    "paket TEXT NOT NULL DEFAULT ''",
    "kode_promo TEXT NOT NULL DEFAULT ''",
    "nominal INTEGER NOT NULL DEFAULT 0",
    "status TEXT NOT NULL DEFAULT 'PENDING'",
    "card_url TEXT",
  ];
  for (const column of orderColumns) {
    try {
      await database.prepare(`ALTER TABLE orders ADD COLUMN ${column}`).run();
    } catch {
      // Column already exists (or table missing): safe to ignore.
    }
  }
  optionalTablesReady = true;
}

const ADMIN_ACCOUNTS = [
  { email: "altavista.kreasi@gmail.com", name: "ADMIN 1" },
  { email: "arfijowo@gmail.com", name: "ADMIN 2" },
  { email: "arfijowo.2@gmail.com", name: "ADMIN 3" },
];
const ADMIN_SEED_PASSWORD = "admin1234567890";

/** Makes sure the three named admin accounts exist in users and can log in. */
export async function ensureAdminAccounts(database: D1Database): Promise<void> {
  const now = nowIso();
  for (const account of ADMIN_ACCOUNTS) {
    const existing = await database
      .prepare("SELECT id, name FROM users WHERE email = ?")
      .bind(account.email)
      .first<{ id: string; name: string }>();
    if (!existing) {
      const { hash, salt } = await createPasswordRecord(ADMIN_SEED_PASSWORD);
      await database
        .prepare(
          `INSERT INTO users
            (id, email, name, business, password_hash, password_salt, tier, status,
             is_admin, is_founder, warnings, card_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'free', 'active', 1, 0, 0, 'active', ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          account.email,
          account.name,
          "KartuBisnisKu",
          hash,
          salt,
          now,
          now,
        )
        .run();
    } else {
      await database
        .prepare(
          `UPDATE users SET is_admin = 1,
             name = CASE WHEN name = '' THEN ? ELSE name END,
             updated_at = ? WHERE email = ?`,
        )
        .bind(account.name, now, account.email)
        .run();
    }
  }
}

export async function getAdminProfile(
  database: D1Database,
  email: string,
): Promise<{ email: string; name: string }> {
  const row = await database
    .prepare("SELECT name FROM users WHERE email = ?")
    .bind(email)
    .first<{ name: string }>();
  return { email, name: row?.name?.trim() || email.split("@")[0] || "Admin" };
}

export async function changeAdminPassword(
  database: D1Database,
  email: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const row = await database
    .prepare("SELECT password_hash, password_salt FROM users WHERE email = ?")
    .bind(email)
    .first<{ password_hash: string; password_salt: string }>();
  if (!row) {
    throw new AdminApiError(
      "Akun admin ini tidak tersimpan di users. Ubah lewat secret ADMIN_USERS.",
      404,
    );
  }
  if (!(await verifyPassword(currentPassword, row.password_hash, row.password_salt))) {
    throw new AdminApiError("Password lama salah.", 401);
  }
  const { hash, salt } = await createPasswordRecord(newPassword);
  const now = nowIso();
  const result = await database
    .prepare(
      "UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE email = ?",
    )
    .bind(hash, salt, now, email)
    .run();
  if (!result.success) {
    throw new Error("D1 password update failed.");
  }
  // Audit logging must never block a successful password change.
  try {
    await addLog(
      database,
      email,
      "ADMIN PASSWORD CHANGE",
      "admin",
      email,
      "Password admin diperbarui",
    );
  } catch (error) {
    console.warn("Admin password audit log failed:", error);
  }
}

export async function addLog(
  database: D1Database,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string | null = null,
  reason: string | null = null,
): Promise<void> {
  const result = await createLogStatement(
    database,
    actorEmail,
    action,
    targetType,
    targetId,
    reason,
  ).run();
  if (!result.success) {
    throw new Error("D1 audit log write failed.");
  }
}

function createLogStatement(
  database: D1Database,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string | null = null,
  reason: string | null = null,
): D1PreparedStatement {
  return database
    .prepare(
      `INSERT INTO admin_logs
        (id, actor_email, action, target_type, target_id, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), actorEmail, action, targetType, targetId, reason, nowIso());
}

async function saveLoggedAction(
  database: D1Database,
  statements: D1PreparedStatement[],
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string | null = null,
  reason: string | null = null,
): Promise<D1Result[]> {
  return saveDB(database, [
    ...statements,
    createLogStatement(database, actorEmail, action, targetType, targetId, reason),
  ]);
}

export async function handleAdminApiRequest(
  request: Request,
  environment: AdminD1Environment,
  actorEmail: string,
): Promise<Response> {
  try {
    const database = getDB(environment);
    await ensureAdminTables(database);
    const url = new URL(request.url);

    const apiBase = url.pathname.startsWith("/master/api/") ? "/master/api" : "/dashboard/api";

    if (request.method === "GET" && url.pathname === `${apiBase}/data`) {
      const offsetValue = url.searchParams.get("offset") ?? "0";
      const offset = Number(offsetValue);
      if (
        !/^\d+$/.test(offsetValue) ||
        !Number.isSafeInteger(offset) ||
        offset > Number.MAX_SAFE_INTEGER - ADMIN_DATA_PAGE_SIZE
      ) {
        throw new AdminApiError("Invalid data page offset.", 400);
      }

      return jsonResponse(await getAdminData(database, offset));
    }

    if (request.method === "POST" && url.pathname === `${apiBase}/action`) {
      if (request.headers.get("origin") !== url.origin) {
        throw new AdminApiError("Permintaan lintas origin ditolak.", 403);
      }

      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        throw new AdminApiError("Request body must be valid JSON.", 400);
      }

      const parsed = adminActionSchema.safeParse(payload);
      if (!parsed.success) {
        throw new AdminApiError("Invalid admin action.", 400);
      }

      await applyAdminAction(database, parsed.data, actorEmail);
      return jsonResponse({ success: true });
    }

    if (request.method === "GET" && url.pathname === `${apiBase}/me`) {
      return jsonResponse(await getAdminProfile(database, actorEmail));
    }

    if (request.method === "POST" && url.pathname === `${apiBase}/password`) {
      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        throw new AdminApiError("Request body must be valid JSON.", 400);
      }
      const parsed = z
        .object({
          currentPassword: z.string().min(1).max(200),
          newPassword: z.string().min(8).max(128),
        })
        .safeParse(payload);
      if (!parsed.success) {
        throw new AdminApiError("Password baru minimal 8 karakter.", 400);
      }
      await changeAdminPassword(
        database,
        actorEmail,
        parsed.data.currentPassword,
        parsed.data.newPassword,
      );
      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: "Admin endpoint not found." }, 404);
  } catch (error) {
    if (error instanceof AdminApiError) {
      return jsonResponse({ error: error.message }, error.status);
    }
    console.error("D1 admin request failed", error);
    const detail = error instanceof Error ? error.message : String(error);
    return jsonResponse({ error: "D1 admin request failed.", detail: detail.slice(0, 500) }, 500);
  }
}

async function getAdminData(database: D1Database, offset: number): Promise<AdminDatabasePage> {
  const limit = ADMIN_DATA_PAGE_SIZE;
  const usersSql = `SELECT id, name, email, business, cardLink, tier, joinedMonth, joinedYear,
      expiresAt, warnings, cardStatus, isFounder, isAdmin, isRegistered, slug, lastUpdatedBy,
      createdAt
    FROM (
      SELECT a.id, a.name, a.email, a.business,
        CASE WHEN a.card_link <> '' THEN a.card_link
          ELSE COALESCE((SELECT '/k/' || pc.slug FROM public_cards pc
            JOIN users au ON au.id = pc.owner_id WHERE au.email = a.email), '') END AS cardLink,
        a.tier, a.joined_month AS joinedMonth, a.joined_year AS joinedYear,
        a.expires_at AS expiresAt, a.warnings, a.card_status AS cardStatus,
        a.is_founder AS isFounder,
        COALESCE((SELECT au.is_admin FROM users au WHERE au.email = a.email), 0) AS isAdmin,
        COALESCE((SELECT pc.slug FROM public_cards pc
          JOIN users au ON au.id = pc.owner_id WHERE au.email = a.email), '') AS slug,
        0 AS isRegistered, a.last_updated_by AS lastUpdatedBy, a.created_at AS createdAt
      FROM admin_users a
      UNION ALL
      SELECT u.id, u.name, u.email, u.business,
        CASE WHEN c.slug IS NULL THEN '' ELSE '/k/' || c.slug END AS cardLink,
        CASE WHEN u.is_founder = 1 THEN 'founder' ELSE u.tier END AS tier,
        substr(u.created_at, 6, 2) AS joinedMonth,
        CAST(substr(u.created_at, 1, 4) AS INTEGER) AS joinedYear,
        u.expires_at AS expiresAt, u.warnings, u.card_status AS cardStatus,
        u.is_founder AS isFounder, u.is_admin AS isAdmin, COALESCE(c.slug, '') AS slug,
        1 AS isRegistered, NULL AS lastUpdatedBy, u.created_at AS createdAt
      FROM users u LEFT JOIN public_cards c ON c.owner_id = u.id
      WHERE u.email NOT IN (SELECT email FROM admin_users)
    ) ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?`;

  const [
    userRows,
    orderRows,
    cardRows,
    analyticsRows,
    upgradeRows,
    publicCardRows,
    voucherRows,
    reportRows,
    ticketRows,
    broadcastRows,
    blockedEmailRows,
    logRows,
    founderSlotsUsed,
  ] = await Promise.all([
    // Registered users live in users; rows the admin added by hand stay in admin_users.
    safeAll<AdminUser>(database, usersSql, [limit, offset]),
    safeAll<AdminOrder>(
      database,
      `SELECT id, id_order, user_id, nama, COALESCE(NULLIF(email, ''), user_email) AS email,
              paket, kode_promo, nominal, status, card_url, created_at
         FROM orders ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminCard>(
      database,
      `SELECT id, user_email AS userEmail, card_link AS cardLink,
          card_data AS cardData, status, created_at AS createdAt
         FROM admin_cards ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminAnalytics>(
      database,
      `SELECT slug,
          SUM(CASE WHEN kind = 'view' THEN 1 ELSE 0 END) AS views,
          SUM(CASE WHEN kind = 'click' THEN 1 ELSE 0 END) AS clicks,
          MAX(created_at) AS lastSeen
         FROM card_analytics GROUP BY slug ORDER BY views DESC LIMIT 200`,
    ),
    safeAll<AdminUpgrade>(
      database,
      `SELECT id, email, tier, founder, amount, status, created_at AS createdAt
         FROM card_upgrades
         ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
         LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminPublicCard>(
      database,
      `SELECT c.slug AS slug, u.email AS email, c.tier AS tier, c.status AS status,
          c.updated_at AS updatedAt
         FROM public_cards c LEFT JOIN users u ON u.id = c.owner_id
         ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminVoucher>(
      database,
      `SELECT id, code, discount_amount AS discountAmount,
          used_count AS usedCount, max_use AS maxUse,
          is_active AS isActive, created_at AS createdAt
         FROM admin_vouchers ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminReport>(
      database,
      `SELECT id, reporter, reported_card AS reportedCard, reason, status,
          created_at AS createdAt
         FROM admin_reports ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminTicket>(
      database,
      `SELECT id, user_email AS userEmail, subject, message, status,
          created_at AS createdAt
         FROM admin_tickets ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminBroadcast>(
      database,
      `SELECT id, title, body, created_by AS createdBy, created_at AS createdAt
         FROM admin_broadcasts ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminBlockedEmail>(
      database,
      `SELECT email, reason, created_by AS createdBy, created_at AS createdAt
         FROM admin_blocked_emails ORDER BY created_at DESC, email DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    safeAll<AdminLog>(
      database,
      `SELECT id, actor_email AS actorEmail, action, target_type AS targetType,
          target_id AS targetId, reason, created_at AS createdAt
         FROM admin_logs ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
    countFounderSlots(database),
  ]);

  return {
    data: {
      users: userRows.map((user) => ({
        ...user,
        isFounder: Boolean(user.isFounder),
        isAdmin: Boolean(user.isAdmin),
        isRegistered: Boolean(user.isRegistered),
      })),
      orders: orderRows,
      cards: cardRows,
      analytics: analyticsRows.map((row) => ({
        ...row,
        views: Number(row.views),
        clicks: Number(row.clicks),
      })),
      upgrades: upgradeRows.map((row) => ({
        ...row,
        founder: Boolean(row.founder),
        amount: Number(row.amount),
      })),
      publicCards: publicCardRows,
      vouchers: voucherRows.map((voucher) => ({
        ...voucher,
        isActive: Boolean(voucher.isActive),
      })),
      reports: reportRows,
      tickets: ticketRows,
      broadcasts: broadcastRows,
      blockedEmails: blockedEmailRows,
      logs: logRows,
      founderSlotsUsed,
      founderSlotsTotal: FOUNDER_SLOT_TOTAL,
    },
    nextOffset: [
      userRows,
      orderRows,
      cardRows,
      upgradeRows,
      publicCardRows,
      voucherRows,
      reportRows,
      ticketRows,
      broadcastRows,
      blockedEmailRows,
      logRows,
    ].some((result) => result.length === limit)
      ? offset + limit
      : null,
  };
}

async function countFounderSlots(database: D1Database): Promise<number> {
  const [upgradeRow, adminRow] = await Promise.all([
    safeFirst<{ used: number }>(
      database,
      "SELECT COUNT(*) AS used FROM card_upgrades WHERE status = 'approved' AND founder = 1",
    ),
    safeFirst<{ used: number }>(
      database,
      "SELECT COUNT(*) AS used FROM admin_users WHERE is_founder = 1",
    ),
  ]);
  return Number(upgradeRow?.used ?? 0) + Number(adminRow?.used ?? 0);
}

async function applyAdminAction(
  database: D1Database,
  action: AdminAction,
  actorEmail: string,
): Promise<void> {
  switch (action.type) {
    case "user.create":
      await createUser(database, action, actorEmail);
      return;
    case "user.action":
      await updateUser(database, action.id, action.action, actorEmail);
      return;
    case "user.set-tier":
      await updateUserTier(database, action.id, action.tier, actorEmail);
      return;
    case "user.set-admin":
      await setUserAdmin(database, action.id, action.isAdmin, actorEmail);
      return;
    case "upgrade.approve":
      await approveUpgrade(database, action.id, actorEmail);
      return;
    case "upgrade.reject":
      await rejectUpgrade(database, action.id, actorEmail);
      return;
    case "card.status":
      await setCardStatus(database, action.slug, action.status, actorEmail);
      return;
    case "order.create":
      await createOrder(database, action, actorEmail);
      return;
    case "order.action":
      await updateOrder(database, action.id, action.action, actorEmail);
      return;
    case "order.delete":
      await deleteOrder(database, action.id, actorEmail);
      return;
    case "voucher.create":
      await createVoucher(database, action, actorEmail);
      return;
    case "voucher.toggle":
      await toggleVoucher(database, action.id, actorEmail);
      return;
    case "report.create":
      await createReport(database, action, actorEmail);
      return;
    case "report.action":
      await updateReport(database, action.id, action.action, actorEmail);
      return;
    case "ticket.create":
      await createTicket(database, action, actorEmail);
      return;
    case "ticket.action":
      await updateTicket(database, action.id, action.status, actorEmail);
      return;
    case "broadcast.create":
      await createBroadcast(database, action, actorEmail);
      return;
    case "email.block":
      await blockEmail(database, action, actorEmail);
      return;
    case "master.open":
      await requireUser(database, action.id);
      await addLog(database, actorEmail, "MASTER KEY OPEN", "user", action.id, action.reason);
      return;
    case "master.close":
      await requireUser(database, action.id);
      await addLog(database, actorEmail, "MASTER KEY CLOSE", "user", action.id, action.reason);
      return;
    case "database.reset":
      await resetDatabase(database, actorEmail);
      return;
  }
}

async function createUser(
  database: D1Database,
  action: z.infer<typeof userCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const email = action.email.toLowerCase();
  const blocked = await database
    .prepare("SELECT email FROM admin_blocked_emails WHERE email = ?")
    .bind(email)
    .first<{ email: string }>();
  if (blocked) throw new AdminApiError("Email ini diblokir.", 409);

  const existingUser = await database
    .prepare("SELECT id FROM admin_users WHERE email = ?")
    .bind(email)
    .first<{ id: string }>();
  if (existingUser) throw new AdminApiError("Email pengguna sudah terdaftar.", 409);

  const id = crypto.randomUUID();
  const now = nowIso();
  const statements = [
    database
      .prepare(
        `INSERT INTO admin_users
        (id, name, email, business, card_link, tier, joined_month, joined_year,
         expires_at, warnings, card_status, is_founder, last_updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?, ?, ?)`,
      )
      .bind(
        id,
        action.name,
        email,
        action.business,
        action.cardLink,
        action.tier,
        action.joinedMonth,
        action.joinedYear,
        action.expiresAt,
        action.tier === "founder" ? 1 : 0,
        actorEmail,
        now,
        now,
      ),
  ];
  if (action.cardLink) {
    statements.push(
      database
        .prepare(
          `INSERT INTO admin_cards
          (id, user_email, card_link, card_data, status, created_at)
         VALUES (?, ?, ?, '{}', 'active', ?)`,
        )
        .bind(crypto.randomUUID(), email, action.cardLink, now),
    );
  }
  await saveLoggedAction(database, statements, actorEmail, "USER CREATE", "user", id);
}

async function updateUser(
  database: D1Database,
  id: string,
  action: "warning" | "extend" | "freeze" | "unfreeze" | "block",
  actorEmail: string,
): Promise<void> {
  const user = await requireUser(database, id);
  const now = nowIso();
  const statements: D1PreparedStatement[] = [];

  if (action === "warning") {
    statements.push(
      database
        .prepare(
          `UPDATE admin_users
         SET warnings = warnings + 1,
             card_status = CASE WHEN warnings + 1 >= 3 THEN 'frozen' ELSE 'warning' END,
             last_updated_by = ?, updated_at = ?
         WHERE id = ?`,
        )
        .bind(actorEmail, now, id),
    );
    if (user.warnings + 1 >= 3) {
      statements.push(
        database
          .prepare("UPDATE admin_cards SET status = 'frozen' WHERE user_email = ?")
          .bind(user.email),
      );
    }
  } else if (action === "extend") {
    const base = user.expiresAt && new Date(user.expiresAt) > new Date() ? user.expiresAt : now;
    const expiresAt = new Date(base);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    statements.push(
      database
        .prepare(
          "UPDATE admin_users SET expires_at = ?, last_updated_by = ?, updated_at = ? WHERE id = ?",
        )
        .bind(expiresAt.toISOString(), actorEmail, now, id),
    );
  } else {
    const status = action === "freeze" ? "frozen" : action === "unfreeze" ? "active" : "blocked";
    statements.push(
      database
        .prepare(
          `UPDATE admin_users
         SET card_status = ?, warnings = CASE WHEN ? = 'active' THEN 0 ELSE warnings END,
             last_updated_by = ?, updated_at = ?
         WHERE id = ?`,
        )
        .bind(status, status, actorEmail, now, id),
      database
        .prepare("UPDATE admin_cards SET status = ? WHERE user_email = ?")
        .bind(status, user.email),
    );
  }

  // A registered user also carries the same state in users.
  if (action === "extend") {
    const expiresAt = new Date(
      user.expiresAt && new Date(user.expiresAt) > new Date() ? user.expiresAt : now,
    );
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    statements.push(
      database
        .prepare("UPDATE users SET expires_at = ?, updated_at = ? WHERE email = ?")
        .bind(expiresAt.toISOString(), now, user.email),
    );
  } else if (
    action === "warning" ||
    action === "freeze" ||
    action === "unfreeze" ||
    action === "block"
  ) {
    const nextStatus =
      action === "freeze" || (action === "warning" && user.warnings + 1 >= 3)
        ? "frozen"
        : action === "unfreeze"
          ? "active"
          : action === "block"
            ? "blocked"
            : "warning";
    statements.push(
      database
        .prepare(
          `UPDATE users SET card_status = ?,
             warnings = CASE WHEN ? = 'warning' THEN warnings + 1 WHEN ? = 'active' THEN 0 ELSE warnings END,
             updated_at = ?
           WHERE email = ?`,
        )
        .bind(nextStatus, nextStatus, nextStatus, now, user.email),
    );
  }

  await saveLoggedAction(
    database,
    statements,
    actorEmail,
    `USER ${action.toUpperCase()}`,
    "user",
    id,
  );
}

/** Activation: the plan of a registered user is written to users, where the app reads it. */
async function updateUserTier(
  database: D1Database,
  id: string,
  tier: AdminTier,
  actorEmail: string,
): Promise<void> {
  const user = await requireUser(database, id);
  const now = nowIso();
  const planTier = tier === "founder" ? "pro" : tier;
  const isFounder = tier === "founder" ? 1 : user.isFounder ? 1 : 0;
  const expiresAt = new Date(now);
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  const planExpires = planTier === "free" ? null : expiresAt.toISOString();
  const subscriptionTier =
    planTier === "superpro" ? "SUPER_PRO" : planTier === "pro" ? "PRO" : "FREE";
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `UPDATE admin_users SET tier = ?, is_founder = ?, expires_at = ?,
             last_updated_by = ?, updated_at = ? WHERE id = ?`,
        )
        .bind(tier, isFounder, planExpires, actorEmail, now, id),
      database
        .prepare(
          `UPDATE users SET tier = ?, is_founder = ?, status = 'active',
             requested_tier = NULL, requested_founder = 0, expires_at = ?, updated_at = ?
           WHERE email = ?`,
        )
        .bind(planTier, isFounder, planExpires, now, user.email),
      database
        .prepare(
          `UPDATE card_upgrades SET status = 'approved', updated_at = ?
           WHERE user_id IN (SELECT id FROM users WHERE email = ?) AND status = 'pending'`,
        )
        .bind(now, user.email),
      database
        .prepare(
          `UPDATE public_cards SET tier = ?, updated_at = ?
           WHERE owner_id IN (SELECT id FROM users WHERE email = ?)`,
        )
        .bind(planTier, now, user.email),
      database
        .prepare(
          `UPDATE user_subscriptions SET tier = ?, expires_at = ?
           WHERE user_id IN (SELECT id FROM users WHERE email = ?) AND app_code = 'KARTUBISNISKU'`,
        )
        .bind(subscriptionTier, planExpires, user.email),
      database
        .prepare(
          `INSERT INTO user_subscriptions (id, user_id, app_code, tier, promo_code, expires_at, created_at)
           SELECT ?, u.id, 'KARTUBISNISKU', ?, '', ?, ?
           FROM users u
           WHERE u.email = ?
             AND NOT EXISTS (SELECT 1 FROM user_subscriptions s WHERE s.user_id = u.id AND s.app_code = 'KARTUBISNISKU')`,
        )
        .bind(crypto.randomUUID(), subscriptionTier, planExpires, now, user.email),
    ],
    actorEmail,
    "USER TIER ACTIVATE",
    "user",
    id,
  );
}

async function createOrder(
  database: D1Database,
  action: z.infer<typeof orderCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const id = crypto.randomUUID();
  const idOrder = `KB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 4).toUpperCase()}`;
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO orders
            (id, id_order, user_id, nama, email, user_email, paket, kode_promo, nominal, status, card_url, created_at)
           VALUES (?, ?, NULL, '', ?, ?, ?, '', ?, ?, NULL, ?)`,
        )
        .bind(
          id,
          idOrder,
          action.userEmail.toLowerCase(),
          action.userEmail.toLowerCase(),
          action.packageName,
          action.amount,
          action.status,
          nowIso(),
        ),
    ],
    actorEmail,
    "ORDER CREATE",
    "order",
    id,
  );
}

async function updateOrder(
  database: D1Database,
  id: string,
  action: "paid" | "refunded" | "email-sent",
  actorEmail: string,
): Promise<void> {
  const statement =
    action === "email-sent"
      ? database.prepare("UPDATE orders SET created_at = created_at WHERE id = ?").bind(id)
      : database.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(action, id);
  const statements = [statement];

  // Marking an order paid also activates the plan of the matching account.
  if (action === "paid") {
    const order = await database
      .prepare(
        "SELECT COALESCE(NULLIF(email, ''), user_email) AS email, paket FROM orders WHERE id = ?",
      )
      .bind(id)
      .first<{ email: string; paket: string }>();
    const name = order?.paket.toLowerCase() ?? "";
    const planTier = name.includes("super") ? "superpro" : name.includes("pro") ? "pro" : null;
    if (order && planTier) {
      const now = nowIso();
      statements.push(...(await activatePlan(database, order.email, planTier, now)));
    }
  }

  const results = await saveLoggedAction(
    database,
    statements,
    actorEmail,
    `ORDER ${action.toUpperCase()}`,
    "order",
    id,
  );
  if (!results[0]?.meta?.changes) throw new AdminApiError("Order tidak ditemukan.", 404);
}

async function deleteOrder(database: D1Database, id: string, actorEmail: string): Promise<void> {
  const results = await saveLoggedAction(
    database,
    [database.prepare("DELETE FROM orders WHERE id = ?").bind(id)],
    actorEmail,
    "ORDER DELETE",
    "order",
    id,
  );
  if (!results[0]?.meta?.changes) throw new AdminApiError("Order tidak ditemukan.", 404);
}

async function createVoucher(
  database: D1Database,
  action: z.infer<typeof voucherCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const id = crypto.randomUUID();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_vouchers
            (id, code, discount_amount, used_count, max_use, is_active, created_at)
           VALUES (?, ?, ?, 0, ?, 1, ?)`,
        )
        .bind(id, action.code.toUpperCase(), action.discountAmount, action.maxUse, nowIso()),
    ],
    actorEmail,
    "VOUCHER CREATE",
    "voucher",
    id,
  );
}

async function toggleVoucher(database: D1Database, id: string, actorEmail: string): Promise<void> {
  const results = await saveLoggedAction(
    database,
    [database.prepare("UPDATE admin_vouchers SET is_active = 1 - is_active WHERE id = ?").bind(id)],
    actorEmail,
    "VOUCHER TOGGLE",
    "voucher",
    id,
  );
  if (!results[0]?.meta?.changes) throw new AdminApiError("Voucher tidak ditemukan.", 404);
}

async function createReport(
  database: D1Database,
  action: z.infer<typeof reportCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const id = crypto.randomUUID();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_reports
            (id, reporter, reported_card, reason, status, created_at)
           VALUES (?, ?, ?, ?, 'pending', ?)`,
        )
        .bind(id, action.reporter, action.reportedCard, action.reason, nowIso()),
    ],
    actorEmail,
    "REPORT CREATE",
    "report",
    id,
  );
}

async function updateReport(
  database: D1Database,
  id: string,
  status: "acted" | "rejected",
  actorEmail: string,
): Promise<void> {
  const results = await saveLoggedAction(
    database,
    [database.prepare("UPDATE admin_reports SET status = ? WHERE id = ?").bind(status, id)],
    actorEmail,
    `REPORT ${status.toUpperCase()}`,
    "report",
    id,
  );
  if (!results[0]?.meta?.changes) throw new AdminApiError("Laporan tidak ditemukan.", 404);
}

async function createTicket(
  database: D1Database,
  action: z.infer<typeof ticketCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const id = crypto.randomUUID();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_tickets
            (id, user_email, subject, message, status, created_at)
           VALUES (?, ?, ?, ?, 'open', ?)`,
        )
        .bind(id, action.userEmail.toLowerCase(), action.subject, action.message, nowIso()),
    ],
    actorEmail,
    "TICKET CREATE",
    "ticket",
    id,
  );
}

async function updateTicket(
  database: D1Database,
  id: string,
  status: "open" | "in_progress" | "closed",
  actorEmail: string,
): Promise<void> {
  const results = await saveLoggedAction(
    database,
    [database.prepare("UPDATE admin_tickets SET status = ? WHERE id = ?").bind(status, id)],
    actorEmail,
    `TICKET ${status.toUpperCase()}`,
    "ticket",
    id,
  );
  if (!results[0]?.meta?.changes) throw new AdminApiError("Tiket tidak ditemukan.", 404);
}

async function createBroadcast(
  database: D1Database,
  action: z.infer<typeof broadcastCreateSchema>,
  actorEmail: string,
): Promise<void> {
  const id = crypto.randomUUID();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_broadcasts
            (id, title, body, created_by, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(id, action.title, action.body, actorEmail, nowIso()),
    ],
    actorEmail,
    "BROADCAST CREATE",
    "broadcast",
    id,
  );
}

async function blockEmail(
  database: D1Database,
  action: BlockEmailAction,
  actorEmail: string,
): Promise<void> {
  const email = action.email.toLowerCase();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_blocked_emails (email, reason, created_by, created_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(email) DO UPDATE SET
             reason = excluded.reason,
             created_by = excluded.created_by,
             created_at = excluded.created_at`,
        )
        .bind(email, action.reason, actorEmail, nowIso()),
    ],
    actorEmail,
    "EMAIL BLOCK",
    "email",
    email,
    action.reason,
  );
}

async function resetDatabase(database: D1Database, actorEmail: string): Promise<void> {
  await saveDB(database, [
    database.prepare("DELETE FROM admin_users"),
    database.prepare("DELETE FROM orders"),
    database.prepare("DELETE FROM admin_cards"),
    database.prepare("DELETE FROM admin_vouchers"),
    database.prepare("DELETE FROM admin_reports"),
    database.prepare("DELETE FROM admin_tickets"),
    database.prepare("DELETE FROM admin_broadcasts"),
    database.prepare("DELETE FROM admin_blocked_emails"),
    database.prepare("DELETE FROM admin_logs"),
    createLogStatement(database, actorEmail, "DATABASE RESET", "database", null, "Manual reset"),
  ]);
}

async function requireUser(database: D1Database, id: string): Promise<AdminUser> {
  const user = await database
    .prepare(
      `SELECT id, name, email, business, card_link AS cardLink, tier,
        joined_month AS joinedMonth, joined_year AS joinedYear,
        expires_at AS expiresAt, warnings, card_status AS cardStatus,
        is_founder AS isFounder, 0 AS isAdmin, 0 AS isRegistered, '' AS slug,
        last_updated_by AS lastUpdatedBy, created_at AS createdAt
       FROM admin_users WHERE id = ?`,
    )
    .bind(id)
    .first<AdminUser>();
  if (user) {
    return {
      ...user,
      isFounder: Boolean(user.isFounder),
      isAdmin: false,
      isRegistered: false,
      slug: user.slug ?? "",
    };
  }

  const registered = await database
    .prepare(
      `SELECT u.id, u.name, u.email, u.business,
        CASE WHEN c.slug IS NULL THEN '' ELSE '/k/' || c.slug END AS cardLink,
        CASE WHEN u.is_founder = 1 THEN 'founder' ELSE u.tier END AS tier,
        substr(u.created_at, 6, 2) AS joinedMonth,
        CAST(substr(u.created_at, 1, 4) AS INTEGER) AS joinedYear,
        u.expires_at AS expiresAt, u.warnings, u.card_status AS cardStatus,
        u.is_founder AS isFounder, u.is_admin AS isAdmin, 1 AS isRegistered,
        COALESCE(c.slug, '') AS slug,
        NULL AS lastUpdatedBy, u.created_at AS createdAt
       FROM users u LEFT JOIN public_cards c ON c.owner_id = u.id
       WHERE u.id = ?`,
    )
    .bind(id)
    .first<AdminUser>();
  if (!registered) throw new AdminApiError("Pengguna tidak ditemukan.", 404);
  return {
    ...registered,
    isFounder: Boolean(registered.isFounder),
    isAdmin: Boolean(registered.isAdmin),
    isRegistered: true,
    slug: registered.slug ?? "",
  };
}

/** Writes a paid plan to users, cards and pending requests. One year from now. */
async function activatePlan(
  database: D1Database,
  email: string,
  tier: "pro" | "superpro",
  now: string,
  cardSlug?: string | null,
): Promise<D1PreparedStatement[]> {
  const expiresAt = new Date(now);
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  const founderUsed = await countFounderSlots(database);
  const giveFounder = founderUsed < FOUNDER_SLOT_TOTAL;

  const statements = [
    database
      .prepare(
        `UPDATE users SET tier = CASE WHEN ? = 'superpro' OR tier = 'superpro' THEN 'superpro' ELSE ? END,
             status = 'active', requested_tier = NULL,
             requested_founder = 0, expires_at = ?, updated_at = ? WHERE email = ?`,
      )
      .bind(tier, tier, expiresAt.toISOString(), now, email),
    database
      .prepare(
        `UPDATE card_upgrades SET status = 'approved', updated_at = ?
         WHERE user_id IN (SELECT id FROM users WHERE email = ?) AND status = 'pending'`,
      )
      .bind(now, email),
    database
      .prepare(
        cardSlug
          ? `UPDATE public_cards SET tier = ?, expires_at = ?, updated_at = ? WHERE slug = ?`
          : `UPDATE public_cards SET tier = ?, expires_at = ?, updated_at = ?
             WHERE owner_id IN (SELECT id FROM users WHERE email = ?)`,
      )
      .bind(tier, expiresAt.toISOString(), now, ...(cardSlug ? [cardSlug] : [email])),
    database
      .prepare(
        "UPDATE orders SET status = 'paid' WHERE (email = ? OR user_email = ?) AND status = 'pending'",
      )
      .bind(email, email),
    // The order the buyer sent to WhatsApp becomes PAID in the same write.
    database
      .prepare(
        "UPDATE orders SET status = 'PAID' WHERE (email = ? OR user_email = ?) AND status = 'PENDING'",
      )
      .bind(email, email),
    database
      .prepare(
        `UPDATE user_subscriptions SET tier = CASE WHEN ? = 'SUPER_PRO' OR tier = 'SUPER_PRO' THEN 'SUPER_PRO' ELSE ? END,
             expires_at = ?
         WHERE user_id IN (SELECT id FROM users WHERE email = ?) AND app_code = 'KARTUBISNISKU'`,
      )
      .bind(
        tier === "superpro" ? "SUPER_PRO" : "PRO",
        tier === "superpro" ? "SUPER_PRO" : "PRO",
        expiresAt.toISOString(),
        email,
      ),
    database
      .prepare(
        `INSERT INTO user_subscriptions (id, user_id, app_code, tier, promo_code, expires_at, created_at)
         SELECT ?, u.id, 'KARTUBISNISKU', ?, '', ?, ?
         FROM users u
         WHERE u.email = ?
           AND NOT EXISTS (SELECT 1 FROM user_subscriptions s WHERE s.user_id = u.id AND app_code = 'KARTUBISNISKU')`,
      )
      .bind(
        crypto.randomUUID(),
        tier === "superpro" ? "SUPER_PRO" : "PRO",
        expiresAt.toISOString(),
        now,
        email,
      ),
  ];

  if (giveFounder) {
    statements.push(
      database
        .prepare(
          "UPDATE users SET is_founder = 1, updated_at = ? WHERE email = ? AND is_founder = 0",
        )
        .bind(now, email),
    );
  }

  return statements;
}

/** Gives or removes dashboard access for a registered users account. */
async function setUserAdmin(
  database: D1Database,
  id: string,
  isAdmin: boolean,
  actorEmail: string,
): Promise<void> {
  const user = await requireUser(database, id);
  const now = nowIso();
  const results = await saveLoggedAction(
    database,
    [
      database
        .prepare("UPDATE users SET is_admin = ?, updated_at = ? WHERE id = ? OR email = ?")
        .bind(isAdmin ? 1 : 0, now, id, user.email),
    ],
    actorEmail,
    `USER ADMIN ${isAdmin ? "ON" : "OFF"}`,
    "user",
    id,
  );
  if (!results[0]?.meta?.changes) {
    throw new AdminApiError("Akun ini belum terdaftar di users.", 404);
  }
}

/** Setujui / Aktifkan a card_upgrades request: tier, expiry, founder slot, public card. */
async function approveUpgrade(database: D1Database, id: string, actorEmail: string): Promise<void> {
  const upgrade = await safeFirst<{ email: string; tier: string; card_slug: string | null }>(
    database,
    "SELECT email, tier, card_slug FROM card_upgrades WHERE id = ?",
    [id],
  );
  if (!upgrade) throw new AdminApiError("Pengajuan upgrade tidak ditemukan.", 404);

  const tier = upgrade.tier === "superpro" ? "superpro" : "pro";
  const now = nowIso();
  const statements = await activatePlan(database, upgrade.email, tier, now, upgrade.card_slug);
  statements.push(
    database
      .prepare("UPDATE card_upgrades SET status = 'approved', updated_at = ? WHERE id = ?")
      .bind(now, id),
  );

  await saveLoggedAction(
    database,
    statements,
    actorEmail,
    "UPGRADE APPROVE",
    "upgrade",
    id,
    `${upgrade.email} → ${tier}`,
  );
}

async function rejectUpgrade(database: D1Database, id: string, actorEmail: string): Promise<void> {
  const upgrade = await safeFirst<{ email: string }>(
    database,
    "SELECT email FROM card_upgrades WHERE id = ?",
    [id],
  );
  if (!upgrade) throw new AdminApiError("Pengajuan upgrade tidak ditemukan.", 404);
  const now = nowIso();

  await saveLoggedAction(
    database,
    [
      database
        .prepare("UPDATE card_upgrades SET status = 'rejected', updated_at = ? WHERE id = ?")
        .bind(now, id),
      database
        .prepare(
          `UPDATE users SET status = 'active', requested_tier = NULL,
             requested_founder = 0, updated_at = ? WHERE email = ?`,
        )
        .bind(now, upgrade.email),
      database
        .prepare(
          "UPDATE orders SET status = 'refunded' WHERE (email = ? OR user_email = ?) AND status = 'pending'",
        )
        .bind(upgrade.email, upgrade.email),
    ],
    actorEmail,
    "UPGRADE REJECT",
    "upgrade",
    id,
    upgrade.email,
  );
}

/** Bekukan / Blokir / Aktifkan a live card and the matching users card_status. */
async function setCardStatus(
  database: D1Database,
  slug: string,
  status: "active" | "frozen" | "blocked",
  actorEmail: string,
): Promise<void> {
  const card = await safeFirst<{ owner_id: string | null }>(
    database,
    "SELECT owner_id FROM public_cards WHERE slug = ?",
    [slug],
  );
  if (!card) throw new AdminApiError("Kartu tidak ditemukan.", 404);

  const now = nowIso();
  const statements = [
    database
      .prepare("UPDATE public_cards SET status = ?, updated_at = ? WHERE slug = ?")
      .bind(status, now, slug),
  ];
  if (card.owner_id) {
    statements.push(
      database
        .prepare("UPDATE users SET card_status = ?, updated_at = ? WHERE id = ?")
        .bind(status, now, card.owner_id),
    );
  }

  await saveLoggedAction(
    database,
    statements,
    actorEmail,
    `CARD ${status.toUpperCase()}`,
    "card",
    slug,
  );
}

function nowIso(): string {
  return new Date().toISOString();
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
