import { describe, expect, it, vi } from "vitest";

// Fake D1 database that records the statements sent to it.
class FakeStatement {
  values: Array<string | number | null> = [];

  constructor(
    private readonly database: FakeDatabase,
    readonly query: string,
  ) {}

  bind(...values: Array<string | number | null>): FakeStatement {
    this.values = values;
    return this;
  }

  async all<T>(): Promise<{ results: T[]; success: boolean }> {
    return { results: [], success: true };
  }

  async first<T>(): Promise<T | null> {
    return this.database.first<T>(this);
  }

  async run(): Promise<{ success: boolean; meta: { changes: number } }> {
    this.database.runs.push(this);
    return { success: true, meta: { changes: 1 } };
  }
}

class FakeDatabase {
  readonly runs: FakeStatement[] = [];
  readonly batchCalls: FakeStatement[][] = [];

  prepare(query: string): FakeStatement {
    return new FakeStatement(this, query);
  }

  async batch(
    statements: FakeStatement[],
  ): Promise<Array<{ success: boolean; meta: { changes: number } }>> {
    this.batchCalls.push(statements);
    return statements.map(() => ({ success: true, meta: { changes: 1 } }));
  }

  first<T>(statement: FakeStatement): T | null {
    const query = statement.query;
    if (query.includes("FROM user_sessions")) {
      return {
        id: "user-1",
        email: "user@example.com",
        name: "User Satu",
        business: "Bisnis Satu",
        tier: "free",
        status: "active",
        requested_tier: null,
        requested_founder: 0,
        is_founder: 0,
        expires_at: null,
        is_admin: 0,
        card_status: "active",
      } as T;
    }
    if (query.includes("FROM user_subscriptions")) return null;
    if (query.includes("FROM card_upgrades") && query.includes("COUNT(*)")) {
      return { used: 0 } as T;
    }
    if (query.includes("FROM admin_users") && query.includes("COUNT(*)")) {
      return { used: 0 } as T;
    }
    if (query.includes("FROM orders") && query.includes("PENDING")) return null;
    if (query.includes("FROM public_cards") && query.includes("slug = ?")) return null;
    if (query.includes("FROM public_cards") && query.includes("owner_id = ?")) return null;
    if (query.includes("COUNT(*) AS n")) return { n: 0 } as T;
    return null;
  }
}

const fakeDb = new FakeDatabase();

vi.mock("@/lib/d1", async () => {
  const actual = await vi.importActual<typeof import("@/lib/d1")>("@/lib/d1");
  return {
    ...actual,
    getDB: () => Promise.resolve(fakeDb),
  };
});

import { requestUpgradeForUser } from "@/lib/auth.server";

describe("order created by a logged-in user", () => {
  it("fills user_email in the orders insert", async () => {
    const request = new Request("https://example.com/api/user/upgrade", {
      method: "POST",
      headers: { Cookie: "kb_session=test-token" },
    });

    await requestUpgradeForUser(request, { tier: "superpro" });

    const orderInsert = fakeDb.batchCalls
      .flat()
      .find((statement) => statement.query.includes("INSERT INTO orders"));

    expect(orderInsert).toBeDefined();
    expect(orderInsert!.query).toContain("user_email");
    expect(
      orderInsert!.values.filter((value) => value === "user@example.com").length,
    ).toBeGreaterThanOrEqual(2);
  });
});
