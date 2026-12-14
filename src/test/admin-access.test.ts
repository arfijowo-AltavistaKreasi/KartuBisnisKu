import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyCloudflareAccess } from "@/lib/admin-access";

const secret = "test-secret";

function sessionCookie(payload: { email: string; exp: number }, signedWith = secret): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", signedWith).update(encoded).digest("base64url");
  return `admin_session=${encoded}.${signature}`;
}

function requestWith(cookie: string | null): Request {
  const headers = cookie ? { Cookie: cookie } : undefined;
  return new Request("https://kartubisnisku.my.id/dashboard", headers ? { headers } : undefined);
}

describe("verifyCloudflareAccess", () => {
  it("accepts a signed admin_session cookie for an ADMIN_USERS account", async () => {
    const cookie = sessionCookie({
      email: "admin@example.com",
      exp: Date.now() + 60_000,
    });

    await expect(
      verifyCloudflareAccess(requestWith(cookie), {
        JWT_SECRET: secret,
        ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
      }),
    ).resolves.toEqual({ email: "admin@example.com" });
  });

  it("accepts a registered account whose app_users row has is_admin = 1", async () => {
    const database = {
      prepare: () => ({
        bind: () => ({ first: async () => ({ is_admin: 1 }) }),
      }),
    };
    const cookie = sessionCookie({ email: "owner@example.com", exp: Date.now() + 60_000 });

    await expect(
      verifyCloudflareAccess(requestWith(cookie), {
        JWT_SECRET: secret,
        DB: database as never,
      }),
    ).resolves.toEqual({ email: "owner@example.com" });
  });

  it("rejects a cookie with the wrong signature, an expired token or an unknown email", async () => {
    const wrongSignature = sessionCookie(
      { email: "admin@example.com", exp: Date.now() + 60_000 },
      "kunci-lain",
    );
    await expect(
      verifyCloudflareAccess(requestWith(wrongSignature), {
        JWT_SECRET: secret,
        ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
      }),
    ).resolves.toBeNull();

    const expired = sessionCookie({ email: "admin@example.com", exp: Date.now() - 1_000 });
    await expect(
      verifyCloudflareAccess(requestWith(expired), {
        JWT_SECRET: secret,
        ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
      }),
    ).resolves.toBeNull();

    const unknown = sessionCookie({ email: "lain@example.com", exp: Date.now() + 60_000 });
    await expect(
      verifyCloudflareAccess(requestWith(unknown), {
        JWT_SECRET: secret,
        ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
      }),
    ).resolves.toBeNull();
  });

  it("fails closed without JWT_SECRET or without the cookie", async () => {
    const cookie = sessionCookie({ email: "admin@example.com", exp: Date.now() + 60_000 });

    await expect(verifyCloudflareAccess(requestWith(cookie), {})).resolves.toBeNull();
    await expect(
      verifyCloudflareAccess(requestWith(null), {
        JWT_SECRET: secret,
        ADMIN_USERS: JSON.stringify({ "admin@example.com": "rahasia" }),
      }),
    ).resolves.toBeNull();
  });
});
