import { describe, expect, it } from "vitest";
import { handleAdminWorkerRequest } from "@/lib/admin-worker";

describe("handleAdminWorkerRequest", () => {
  it("redirects unauthenticated /admin requests to the Cloudflare Access login", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin");

    const response = await handleAdminWorkerRequest(request, {
      CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
      CF_ACCESS_ADMIN_AUD: "admin-audience",
    });

    expect(response?.status).toBe(302);
    const location = new URL(response?.headers.get("Location") ?? "");
    expect(location.origin).toBe("https://team.cloudflareaccess.com");
    expect(location.pathname).toBe("/cdn-cgi/access/login/admin-audience");
    expect(location.searchParams.get("redirect_url")).toBe(request.url);
  });

  it("denies /admin when its Cloudflare Access login is not configured", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin");

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(403);
  });

  it("protects nested /admin paths too", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin/settings");

    const response = await handleAdminWorkerRequest(request, {
      CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
      CF_ACCESS_ADMIN_AUD: "admin-audience",
    });

    expect(response?.status).toBe(302);
    expect(new URL(response?.headers.get("Location") ?? "").searchParams.get("redirect_url")).toBe(
      request.url,
    );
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
