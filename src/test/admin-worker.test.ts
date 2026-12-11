import { describe, expect, it } from "vitest";
import { handleAdminWorkerRequest } from "@/lib/admin-worker";

describe("handleAdminWorkerRequest", () => {
  it("returns 401 for admin API requests without Cloudflare Access", async () => {
    const request = new Request("https://kartubisnisku.my.id/api/admin/stats");

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(401);
  });

  it("returns 401 for admin API requests with an invalid Access assertion", async () => {
    const request = new Request("https://kartubisnisku.my.id/api/admin/orders", {
      headers: {
        "cf-access-jwt-assertion": "invalid",
        "cf-access-authenticated-user-email": "admin@example.com",
      },
    });

    const response = await handleAdminWorkerRequest(request, {
      CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
      CF_ACCESS_AUD: "admin-audience",
      CF_ACCESS_ALLOWED_EMAILS: "admin@example.com",
    });

    expect(response?.status).toBe(401);
  });

  it("protects the /admin page when Access is missing", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin");

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(403);
  });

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
