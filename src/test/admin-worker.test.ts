import { describe, expect, it } from "vitest";
import { handleAdminWorkerRequest } from "@/lib/admin-worker";

describe("handleAdminWorkerRequest", () => {
  it("redirects an unauthenticated /admin visit to the admin login page", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin");

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(302);
    const location = new URL(response?.headers.get("Location") ?? "");
    expect(location.pathname).toBe("/admin/login");
    expect(location.searchParams.get("redirect")).toBe("/admin");
  });

  it("protects nested /admin paths too", async () => {
    const request = new Request("https://kartubisnisku.my.id/admin/settings");

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(302);
    const location = new URL(response?.headers.get("Location") ?? "");
    expect(location.searchParams.get("redirect")).toBe("/admin/settings");
  });

  it("answers an unauthenticated admin API call with the login URL", async () => {
    const request = new Request("https://kartubisnisku.my.id/dashboard/api/data", {
      method: "GET",
    });

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: "Akses Ditolak - Login Admin Diperlukan.",
      loginUrl: "/admin/login?redirect=%2Fdashboard%2Fapi%2Fdata",
    });
  });

  it("explains the missing JWT_SECRET on the login form", async () => {
    const body = new URLSearchParams({ email: "admin@example.com", password: "rahasia" });
    const request = new Request("https://kartubisnisku.my.id/admin/login", {
      method: "POST",
      body,
    });

    const response = await handleAdminWorkerRequest(request, {});

    expect(response?.status).toBe(500);
    const html = await response?.text();
    expect(html).toContain("JWT_SECRET");
  });

  it("sets the admin cookie after a successful ADMIN_USERS login", async () => {
    const body = new URLSearchParams({ email: "admin@example.com", password: "rahasia" });
    const request = new Request("https://kartubisnisku.my.id/admin/login", {
      method: "POST",
      body,
    });

    const response = await handleAdminWorkerRequest(request, {
      JWT_SECRET: "test-secret",
      ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
    });

    expect(response?.status).toBe(302);
    expect(response?.headers.get("Location")).toBe("/dashboard");
    expect(response?.headers.get("Set-Cookie")).toContain("admin_session=");
  });
});
