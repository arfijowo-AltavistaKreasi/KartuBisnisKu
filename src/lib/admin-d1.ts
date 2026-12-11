import { z } from "zod";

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
  lastUpdatedBy: string | null;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  user_email: string;
  package: string;
  amount: number;
  status: AdminOrderStatus;
  email_status: string;
  created_at: string;
  customer_name?: string | null;
  customer_business?: string | null;
}

export interface AdminStats {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  pendingOrders: number;
}

export interface AdminOrderPage {
  data: AdminOrder[];
  page: number;
  limit: number;
  total: number;
}

export interface AdminCustomerPage {
  data: AdminUser[];
  page: number;
  limit: number;
  total: number;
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

export interface AdminDatabase {
  users: AdminUser[];
  orders: AdminOrder[];
  cards: AdminCard[];
  vouchers: AdminVoucher[];
  reports: AdminReport[];
  tickets: AdminTicket[];
  broadcasts: AdminBroadcast[];
  blockedEmails: AdminBlockedEmail[];
  logs: AdminLog[];
}

export interface AdminDatabasePage {
  data: AdminDatabase;
  nextOffset: number | null;
}

const ADMIN_DATA_PAGE_SIZE = 250;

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
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/admin/")) {
      if (request.method === "GET" && url.pathname === "/api/admin/stats") {
        return jsonResponse(await getAdminStats(database));
      }

      if (request.method === "GET" && url.pathname === "/api/admin/orders") {
        return jsonResponse(await getAdminOrders(database, url));
      }

      if (request.method === "GET" && url.pathname === "/api/admin/customers") {
        return jsonResponse(await getAdminCustomers(database, url));
      }

      if (request.method === "POST" && url.pathname === "/api/admin/orders/test") {
        if (request.headers.get("origin") !== url.origin) {
          throw new AdminApiError("Permintaan lintas origin ditolak.", 403);
        }
        return jsonResponse(await createTestOrder(database, actorEmail), 201);
      }

      return jsonResponse({ error: "Admin endpoint not found." }, 404);
    }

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

    return jsonResponse({ error: "Admin endpoint not found." }, 404);
  } catch (error) {
    if (error instanceof AdminApiError) {
      return jsonResponse({ error: error.message }, error.status);
    }
    console.error("D1 admin request failed", error);
    return jsonResponse({ error: "D1 admin request failed." }, 500);
  }
}

async function getAdminStats(database: D1Database): Promise<AdminStats> {
  const [orders, customers] = await Promise.all([
    database
      .prepare(
        `SELECT COUNT(*) AS totalOrders,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS totalRevenue,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pendingOrders
         FROM admin_orders`,
      )
      .first<Pick<AdminStats, "totalOrders" | "totalRevenue" | "pendingOrders">>(),
    database.prepare("SELECT COUNT(*) AS totalCustomers FROM admin_users").first<{
      totalCustomers: number;
    }>(),
  ]);

  return {
    totalOrders: Number(orders?.totalOrders ?? 0),
    totalRevenue: Number(orders?.totalRevenue ?? 0),
    totalCustomers: Number(customers?.totalCustomers ?? 0),
    pendingOrders: Number(orders?.pendingOrders ?? 0),
  };
}

async function getAdminOrders(database: D1Database, url: URL): Promise<AdminOrderPage> {
  const { page, limit, offset } = readPage(url);
  const statusValue = url.searchParams.get("status");
  if (statusValue && !["pending", "paid", "refunded", "free"].includes(statusValue)) {
    throw new AdminApiError("Invalid order status.", 400);
  }

  const whereClause = statusValue ? "WHERE o.status = ?" : "";
  const values = statusValue ? [statusValue] : [];
  const [orders, count] = await Promise.all([
    database
      .prepare(
        `SELECT o.id, o.user_email, o.package, o.amount, o.status, o.email_status,
          o.created_at, u.name AS customer_name, u.business AS customer_business
         FROM admin_orders o
         LEFT JOIN admin_users u ON lower(u.email) = lower(o.user_email)
         ${whereClause}
         ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...values, limit, offset)
      .all<AdminOrder>(),
    database
      .prepare(`SELECT COUNT(*) AS total FROM admin_orders o ${whereClause}`)
      .bind(...values)
      .first<{ total: number }>(),
  ]);

  return {
    data: orders.results ?? [],
    page,
    limit,
    total: Number(count?.total ?? 0),
  };
}

async function getAdminCustomers(database: D1Database, url: URL): Promise<AdminCustomerPage> {
  const { page, limit, offset } = readPage(url);
  const [customers, count] = await Promise.all([
    database
      .prepare(
        `SELECT id, name, email, business, card_link AS cardLink, tier,
          joined_month AS joinedMonth, joined_year AS joinedYear,
          expires_at AS expiresAt, warnings, card_status AS cardStatus,
          is_founder AS isFounder, last_updated_by AS lastUpdatedBy,
          created_at AS createdAt
         FROM admin_users ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
      .bind(limit, offset)
      .all<AdminUser>(),
    database.prepare("SELECT COUNT(*) AS total FROM admin_users").first<{ total: number }>(),
  ]);

  return {
    data: (customers.results ?? []).map((customer) => ({
      ...customer,
      isFounder: Boolean(customer.isFounder),
    })),
    page,
    limit,
    total: Number(count?.total ?? 0),
  };
}

async function createTestOrder(database: D1Database, actorEmail: string): Promise<{ id: string }> {
  const id = crypto.randomUUID();
  const customer = await database
    .prepare("SELECT email FROM admin_users ORDER BY created_at ASC, id ASC LIMIT 1")
    .first<{ email: string }>();
  const email = customer?.email ?? `order-test-${id}@example.invalid`;
  const createdAt = nowIso();
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_orders
            (id, user_email, package, amount, status, email_status, created_at)
           VALUES (?, ?, 'test', 0, 'pending', 'belum_kirim', ?)`,
        )
        .bind(id, email, createdAt),
    ],
    actorEmail,
    "order.test.create",
    "order",
    id,
  );
  return { id };
}

function readPage(url: URL): { page: number; limit: number; offset: number } {
  const pageValue = url.searchParams.get("page") ?? "1";
  const limitValue = url.searchParams.get("limit") ?? "10";
  const page = Number(pageValue);
  const limit = Number(limitValue);
  if (
    !/^[1-9]\d*$/.test(pageValue) ||
    !/^[1-9]\d*$/.test(limitValue) ||
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 100 ||
    page - 1 > Math.floor(Number.MAX_SAFE_INTEGER / limit)
  ) {
    throw new AdminApiError("Invalid pagination.", 400);
  }
  return { page, limit, offset: (page - 1) * limit };
}

async function getAdminData(database: D1Database, offset: number): Promise<AdminDatabasePage> {
  const [users, orders, cards, vouchers, reports, tickets, broadcasts, blockedEmails, logs] =
    await Promise.all([
      database
        .prepare(
          `SELECT id, name, email, business, card_link AS cardLink, tier,
            joined_month AS joinedMonth, joined_year AS joinedYear,
            expires_at AS expiresAt, warnings, card_status AS cardStatus,
            is_founder AS isFounder, last_updated_by AS lastUpdatedBy,
            created_at AS createdAt
           FROM admin_users ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminUser>(),
      database
        .prepare(
          `SELECT id, user_email, package, amount, status, email_status, created_at
           FROM admin_orders ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminOrder>(),
      database
        .prepare(
          `SELECT id, user_email AS userEmail, card_link AS cardLink,
            card_data AS cardData, status, created_at AS createdAt
           FROM admin_cards ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminCard>(),
      database
        .prepare(
          `SELECT id, code, discount_amount AS discountAmount,
            used_count AS usedCount, max_use AS maxUse,
            is_active AS isActive, created_at AS createdAt
           FROM admin_vouchers ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminVoucher>(),
      database
        .prepare(
          `SELECT id, reporter, reported_card AS reportedCard, reason, status,
            created_at AS createdAt
           FROM admin_reports ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminReport>(),
      database
        .prepare(
          `SELECT id, user_email AS userEmail, subject, message, status,
            created_at AS createdAt
           FROM admin_tickets ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminTicket>(),
      database
        .prepare(
          `SELECT id, title, body, created_by AS createdBy, created_at AS createdAt
           FROM admin_broadcasts ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminBroadcast>(),
      database
        .prepare(
          `SELECT email, reason, created_by AS createdBy, created_at AS createdAt
           FROM admin_blocked_emails ORDER BY created_at DESC, email DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminBlockedEmail>(),
      database
        .prepare(
          `SELECT id, actor_email AS actorEmail, action, target_type AS targetType,
            target_id AS targetId, reason, created_at AS createdAt
           FROM admin_logs ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        )
        .bind(ADMIN_DATA_PAGE_SIZE, offset)
        .all<AdminLog>(),
    ]);

  const userRows = users.results ?? [];
  const orderRows = orders.results ?? [];
  const cardRows = cards.results ?? [];
  const voucherRows = vouchers.results ?? [];
  const reportRows = reports.results ?? [];
  const ticketRows = tickets.results ?? [];
  const broadcastRows = broadcasts.results ?? [];
  const blockedEmailRows = blockedEmails.results ?? [];
  const logRows = logs.results ?? [];

  return {
    data: {
      users: userRows.map((user) => ({
        ...user,
        isFounder: Boolean(user.isFounder),
      })),
      orders: orderRows,
      cards: cardRows,
      vouchers: voucherRows.map((voucher) => ({
        ...voucher,
        isActive: Boolean(voucher.isActive),
      })),
      reports: reportRows,
      tickets: ticketRows,
      broadcasts: broadcastRows,
      blockedEmails: blockedEmailRows,
      logs: logRows,
    },
    nextOffset: [
      userRows,
      orderRows,
      cardRows,
      voucherRows,
      reportRows,
      ticketRows,
      broadcastRows,
      blockedEmailRows,
      logRows,
    ].some((result) => result.length === ADMIN_DATA_PAGE_SIZE)
      ? offset + ADMIN_DATA_PAGE_SIZE
      : null,
  };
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

  await saveLoggedAction(
    database,
    statements,
    actorEmail,
    `USER ${action.toUpperCase()}`,
    "user",
    id,
  );
}

async function updateUserTier(
  database: D1Database,
  id: string,
  tier: AdminTier,
  actorEmail: string,
): Promise<void> {
  await requireUser(database, id);
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          "UPDATE admin_users SET tier = ?, last_updated_by = ?, updated_at = ? WHERE id = ?",
        )
        .bind(tier, actorEmail, nowIso(), id),
    ],
    actorEmail,
    "USER TIER METADATA UPDATE",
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
  await saveLoggedAction(
    database,
    [
      database
        .prepare(
          `INSERT INTO admin_orders
            (id, user_email, package, amount, status, email_status, created_at)
           VALUES (?, ?, ?, ?, ?, 'belum_kirim', ?)`,
        )
        .bind(
          id,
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
      ? database.prepare("UPDATE admin_orders SET email_status = 'terkirim' WHERE id = ?").bind(id)
      : database.prepare("UPDATE admin_orders SET status = ? WHERE id = ?").bind(action, id);
  const results = await saveLoggedAction(
    database,
    [statement],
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
    [database.prepare("DELETE FROM admin_orders WHERE id = ?").bind(id)],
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
    database.prepare("DELETE FROM admin_orders"),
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
        is_founder AS isFounder, last_updated_by AS lastUpdatedBy,
        created_at AS createdAt
       FROM admin_users WHERE id = ?`,
    )
    .bind(id)
    .first<AdminUser>();
  if (!user) throw new AdminApiError("Pengguna tidak ditemukan.", 404);
  return { ...user, isFounder: Boolean(user.isFounder) };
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
