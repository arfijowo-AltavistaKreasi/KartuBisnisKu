import { createSign, generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyCloudflareAccess } from "@/lib/admin-access";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const publicJwk = publicKey.export({ format: "jwk" });
const keyId = "test-access-key";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("verifyCloudflareAccess", () => {
  it("accepts a signed assertion for an allowed email and configured audience", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ keys: [{ ...publicJwk, kid: keyId }] })),
    );

    const email = "admin@example.com";
    const assertion = createAssertion({
      aud: ["master-audience"],
      email,
      exp: Math.floor(Date.now() / 1000) + 60,
      iss: "https://team.cloudflareaccess.com",
    });
    const request = new Request("https://kartubisnisku.my.id/master", {
      headers: {
        "cf-access-jwt-assertion": assertion,
        "cf-access-authenticated-user-email": email,
      },
    });

    await expect(
      verifyCloudflareAccess(request, {
        CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
        CF_ACCESS_AUD: "dashboard-audience, master-audience",
        CF_ACCESS_ALLOWED_EMAILS: email,
      }),
    ).resolves.toEqual({ email });
  });

  it("rejects assertions when the email header or allowlist does not match", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ keys: [{ ...publicJwk, kid: keyId }] })),
    );

    const assertion = createAssertion({
      aud: "dashboard-audience",
      email: "admin@example.com",
      exp: Math.floor(Date.now() / 1000) + 60,
      iss: "https://team.cloudflareaccess.com",
    });
    const headerMismatchRequest = new Request("https://kartubisnisku.my.id/dashboard", {
      headers: {
        "cf-access-jwt-assertion": assertion,
        "cf-access-authenticated-user-email": "other@example.com",
      },
    });

    await expect(
      verifyCloudflareAccess(headerMismatchRequest, {
        CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
        CF_ACCESS_AUD: "dashboard-audience",
        CF_ACCESS_ALLOWED_EMAILS: "admin@example.com",
      }),
    ).resolves.toBeNull();

    const allowlistMismatchRequest = new Request("https://kartubisnisku.my.id/dashboard", {
      headers: {
        "cf-access-jwt-assertion": assertion,
        "cf-access-authenticated-user-email": "admin@example.com",
      },
    });

    await expect(
      verifyCloudflareAccess(allowlistMismatchRequest, {
        CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
        CF_ACCESS_AUD: "dashboard-audience",
        CF_ACCESS_ALLOWED_EMAILS: "other@example.com",
      }),
    ).resolves.toBeNull();
  });

  it("fails closed when Access configuration or assertion headers are missing", async () => {
    const request = new Request("https://kartubisnisku.my.id/dashboard");

    await expect(verifyCloudflareAccess(request, {})).resolves.toBeNull();
  });
});

function createAssertion(claims: Record<string, unknown>): string {
  const header = encodeSegment({ alg: "RS256", kid: keyId, typ: "JWT" });
  const payload = encodeSegment(claims);
  const signingInput = `${header}.${payload}`;
  const signature = createSign("RSA-SHA256")
    .update(signingInput)
    .end()
    .sign(privateKey)
    .toString("base64url");
  return `${signingInput}.${signature}`;
}

function encodeSegment(value: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}
