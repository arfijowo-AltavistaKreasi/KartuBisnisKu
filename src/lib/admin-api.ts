import type { AdminAction, AdminDatabase } from "./admin-d1";

interface ApiResponse {
  data?: AdminDatabase;
  error?: string;
}

type AdminApiScope = "dashboard" | "master";

export async function loadAdminData(scope: AdminApiScope = "dashboard"): Promise<AdminDatabase> {
  const response = await fetch(`/${scope}/api/data`, { cache: "no-store" });
  return readDataResponse(response);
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
  return readDataResponse(response);
}

async function readDataResponse(response: Response): Promise<AdminDatabase> {
  const payload = (await response.json()) as ApiResponse;
  if (!response.ok || !payload.data) {
    throw new Error(payload.error ?? "Data admin tidak dapat dimuat.");
  }
  return payload.data;
}
