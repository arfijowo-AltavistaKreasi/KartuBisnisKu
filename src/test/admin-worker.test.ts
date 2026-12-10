import { describe, expect, it } from "vitest";
import { handleAdminWorkerRequest } from "@/lib/admin-worker";

describe("handleAdminWorkerRequest", () => {
  it("blocks admin API requests before reaching D1 when Access is missing", async () => {
    const request = new Request("https://kartubisnisku.my.id/dashboard/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "database.reset", confirmation: "RESET" }),
    });

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: "Akses Ditolak - Login Admin Diperlukan.",
    });
  });

  it("shows the development notice and rejects local admin API calls", async () => {
    const request = new Request("http://localhost:3000/master/api/action", {
      method: "POST",
    });

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: "Mode Dev - Aktifkan Cloudflare Access di production.",
    });
  });
});
