import type { AdminAction, AdminDatabase, AdminDatabasePage } from "./admin-d1";

interface ApiResponse extends Partial<AdminDatabasePage> {
  error?: string;
  /** Set on a 403 so the dashboard can open the admin login page itself. */
  loginUrl?: string;
}

export type AdminScope = "dashboard" | "master";

const MAX_PAGES = 40;

/** Reads every page of admin data (250 rows per page) and merges it into one result. */
export async function loadAdminData(scope: AdminScope = "dashboard"): Promise<AdminDatabase> {
  let offset = 0;
  let merged: AdminDatabase | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await fetch(`/${scope}/api/data?offset=${offset}`, {
      credentials: "include",
      cache: "no-store",
    });
    const payload = await readPage(response);
    const data = payload.data ?? emptyDatabase();
    merged = merged ? mergeDatabase(merged, data) : data;

    if (payload.nextOffset === null || payload.nextOffset === undefined) return merged;
    if (payload.nextOffset <= offset) {
      throw new Error("Respons pagination database tidak valid.");
    }
    offset = payload.nextOffset;
  }

  return merged ?? emptyDatabase();
}

export async function sendAdminAction(
  action: AdminAction,
  scope: AdminScope = "dashboard",
): Promise<AdminDatabase> {
  const response = await fetch(`/${scope}/api/action`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify(action),
  });

  const rawText = await response.text();
  let payload: { error?: string } | null = null;
  try {
    payload = JSON.parse(rawText) as { error?: string };
  } catch {
    throw new Error(
      `HTTP ${response.status}: ${rawText.slice(0, 140) || "Respon kosong dari server"}`,
    );
  }
  if (!response.ok) {
    throw new Error(payload?.error || `HTTP ${response.status}: D1 admin request failed.`);
  }

  // Reload so the dashboard keeps every page after a write.
  return loadAdminData(scope);
}

async function readPage(response: Response): Promise<AdminDatabasePage> {
  const rawText = await response.text();
  let payload: ApiResponse | null = null;
  try {
    payload = JSON.parse(rawText) as ApiResponse;
  } catch {
    throw new Error(
      `HTTP ${response.status}: ${rawText.slice(0, 140) || "Respon kosong dari server"}`,
    );
  }

  if (!response.ok || !payload?.data) {
    if (response.status === 403 && payload?.loginUrl && typeof window !== "undefined") {
      // An expired admin session must not leave the page stuck on an error.
      window.location.assign(payload.loginUrl);
    }
    throw new Error(payload?.error || `HTTP ${response.status}: D1 admin request failed.`);
  }
  return { data: payload.data, nextOffset: payload.nextOffset ?? null };
}

function mergeDatabase(current: AdminDatabase, next: AdminDatabase): AdminDatabase {
  return {
    users: [...current.users, ...next.users],
    orders: [...current.orders, ...next.orders],
    cards: [...current.cards, ...next.cards],
    analytics: next.analytics.length > 0 ? next.analytics : current.analytics,
    upgrades: [...current.upgrades, ...next.upgrades],
    publicCards: [...current.publicCards, ...next.publicCards],
    vouchers: [...current.vouchers, ...next.vouchers],
    reports: [...current.reports, ...next.reports],
    tickets: [...current.tickets, ...next.tickets],
    broadcasts: [...current.broadcasts, ...next.broadcasts],
    blockedEmails: [...current.blockedEmails, ...next.blockedEmails],
    logs: [...current.logs, ...next.logs],
    founderSlotsUsed: next.founderSlotsUsed ?? current.founderSlotsUsed,
    founderSlotsTotal: next.founderSlotsTotal ?? current.founderSlotsTotal,
  };
}

function emptyDatabase(): AdminDatabase {
  return {
    users: [],
    orders: [],
    cards: [],
    analytics: [],
    upgrades: [],
    publicCards: [],
    vouchers: [],
    reports: [],
    tickets: [],
    broadcasts: [],
    blockedEmails: [],
    logs: [],
    founderSlotsUsed: 0,
    founderSlotsTotal: 58,
  };
}
