import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminDatabasePage } from "@/lib/admin-d1";
import { loadAdminData } from "@/lib/admin-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadAdminData", () => {
  it("combines all pages until the server reports there are no more", async () => {
    const firstPage = makePage([makeUser("user-1")], 250);
    const secondPage = makePage([makeUser("user-2")], null);
    const requestedUrls: URL[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string | URL) => {
      requestedUrls.push(new URL(String(input), "https://kartubisnisku.my.id"));
      return Promise.resolve(Response.json(requestedUrls.length === 1 ? firstPage : secondPage));
    });
    vi.stubGlobal("fetch", fetchMock);

    const data = await loadAdminData();

    expect(data.users.map((user) => user.id)).toEqual(["user-1", "user-2"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestedUrls.map((url) => url.searchParams.get("offset"))).toEqual(["0", "250"]);
  });

  it("fails rather than looping on a non-advancing page offset", async () => {
    const page: AdminDatabasePage = {
      data: {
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
      },
      nextOffset: 0,
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(page)));

    await expect(loadAdminData()).rejects.toThrow("Respons pagination database tidak valid.");
  });
});

function makePage(
  users: AdminDatabasePage["data"]["users"],
  nextOffset: number | null,
): AdminDatabasePage {
  return {
    data: {
      users,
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
    },
    nextOffset,
  };
}

function makeUser(id: string): AdminDatabasePage["data"]["users"][number] {
  return {
    id,
    name: id,
    email: `${id}@example.com`,
    business: "Contoh",
    cardLink: "",
    tier: "free",
    joinedMonth: "01",
    joinedYear: 2026,
    expiresAt: null,
    warnings: 0,
    cardStatus: "active",
    isFounder: false,
    isAdmin: false,
    isRegistered: true,
    slug: "",
    lastUpdatedBy: "admin@example.com",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}
