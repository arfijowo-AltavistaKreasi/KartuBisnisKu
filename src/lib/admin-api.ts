import type { AdminAction, AdminDatabase, AdminDatabasePage } from "./admin-d1";

interface DataPageResponse extends AdminDatabasePage {
  error?: string;
}

interface ActionResponse {
  success?: boolean;
  error?: string;
}

type AdminApiScope = "dashboard" | "master";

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
