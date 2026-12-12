import type { AdminAction, AdminDatabase } from "./admin-d1";

interface ApiResponse {
  data?: AdminDatabase;
  nextOffset?: number | null;
  error?: string;
}

export type AdminScope = "dashboard" | "master";

export async function loadAdminData(scope: AdminScope = "dashboard"): Promise<AdminDatabase> {
  const response = await fetch(`/${scope}/api/data`, {
    credentials: "include",
    cache: "no-store",
  });
  return readDatabaseResponse(response);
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
  return readDatabaseResponse(response);
}

async function readDatabaseResponse(response: Response): Promise<AdminDatabase> {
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
    throw new Error(payload?.error || `HTTP ${response.status}: D1 admin request failed.`);
  }
  return payload.data;
}
