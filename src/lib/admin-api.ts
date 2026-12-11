import type {
  AdminAction,
  AdminDatabase,
  AdminDatabasePage,
  AdminOrderPage,
  AdminStats,
} from "./admin-d1";

interface DataPageResponse extends AdminDatabasePage {
  error?: string;
}

interface ActionResponse {
  success?: boolean;
  error?: string;
}

export interface AdminOverview {
  stats: AdminStats;
  orders: AdminOrderPage;
}

interface ApiError {
  error?: string;
}

type AdminApiScope = "dashboard" | "master";

export async function loadAdminOverview(): Promise<AdminOverview> {
  const [statsResponse, ordersResponse] = await Promise.all([
    fetch("/api/admin/stats", { cache: "no-store" }),
    fetch("/api/admin/orders?page=1&limit=8", { cache: "no-store" }),
  ]);
  const [stats, orders] = await Promise.all([
    readJson<AdminStats>(statsResponse, "Statistik admin tidak dapat dimuat."),
    readJson<AdminOrderPage>(ordersResponse, "Order terbaru tidak dapat dimuat."),
  ]);
  return { stats, orders };
}

export async function createAdminTestOrder(): Promise<void> {
  const response = await fetch("/api/admin/orders/test", {
    method: "POST",
    cache: "no-store",
  });
  const payload = (await response.json()) as { id?: string; error?: string };
  if (!response.ok || !payload.id) {
    throw new Error(payload.error ?? "Order tes tidak dapat dibuat.");
  }
}

export async function loadAdminData(scope: AdminApiScope = "dashboard"): Promise<AdminDatabase> {
  const data: AdminDatabase = {
    users: [],
    orders: [],
    cards: [],
    vouchers: [],
    reports: [],
    tickets: [],
    broadcasts: [],
    blockedEmails: [],
    logs: [],
  };
  let offset = 0;

  while (true) {
    const url = new URL(`/${scope}/api/data`, window.location.origin);
    url.searchParams.set("offset", String(offset));
    const response = await fetch(url, { cache: "no-store" });
    const page = await readDataPage(response);

    data.users.push(...page.data.users);
    data.orders.push(...page.data.orders);
    data.cards.push(...page.data.cards);
    data.vouchers.push(...page.data.vouchers);
    data.reports.push(...page.data.reports);
    data.tickets.push(...page.data.tickets);
    data.broadcasts.push(...page.data.broadcasts);
    data.blockedEmails.push(...page.data.blockedEmails);
    data.logs.push(...page.data.logs);

    if (page.nextOffset === null) return data;
    if (page.nextOffset <= offset) {
      throw new Error("Respons pagination database tidak valid.");
    }
    offset = page.nextOffset;
  }
}

export async function sendAdminAction(
  action: AdminAction,
  scope: AdminApiScope = "dashboard",
): Promise<AdminDatabase> {
  const response = await fetch(`/${scope}/api/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify(action),
  });
  const payload = (await response.json()) as ActionResponse;
  if (!response.ok || payload.success !== true) {
    throw new Error(payload.error ?? "Perubahan admin tidak berhasil disimpan.");
  }
  return loadAdminData(scope);
}

async function readDataPage(response: Response): Promise<AdminDatabasePage> {
  const payload = (await response.json()) as DataPageResponse;
  if (
    !response.ok ||
    !payload.data ||
    (payload.nextOffset !== null && typeof payload.nextOffset !== "number")
  ) {
    throw new Error(payload.error ?? "Data admin tidak dapat dimuat.");
  }
  return {
    data: payload.data,
    nextOffset: payload.nextOffset,
  };
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const payload = (await response.json()) as T & ApiError;
  if (!response.ok) {
    throw new Error(payload.error ?? fallback);
  }
  return payload;
}
