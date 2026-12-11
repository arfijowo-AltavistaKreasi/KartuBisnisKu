import { describe, expect, it } from "vitest";
import {
  handleAdminApiRequest,
  type D1Database,
  type D1PreparedStatement,
  type D1Result,
} from "@/lib/admin-d1";

const ACTOR_EMAIL = "admin@example.com";
const PAGE_SIZE = 250;

class FakeStatement implements D1PreparedStatement {
  values: Array<string | number | null> = [];

  constructor(
    private readonly database: FakeDatabase,
    readonly query: string,
  ) {}

  bind(...values: Array<string | number | null>): D1PreparedStatement {
    this.values = values;
    return this;
  }

  async all<T>(): Promise<D1Result<T>> {
    return this.database.read<T>(this);
  }

  async first<T>(): Promise<T | null> {
    return null;
  }

  async run(): Promise<D1Result> {
    this.database.standaloneWrites.push(this.query);
    return { results: [], success: true, meta: { changes: 1 } };
  }
}

class FakeDatabase implements D1Database {
  readonly batchCalls: string[][] = [];
  readonly standaloneWrites: string[] = [];
  readonly preparedQueries: FakeStatement[] = [];
  failBatch = false;
  userRows: Array<Record<string, unknown>> = [];

  prepare(query: string): D1PreparedStatement {
    const statement = new FakeStatement(this, query);
    this.preparedQueries.push(statement);
    return statement;
  }

  async batch(statements: D1PreparedStatement[]): Promise<D1Result[]> {
    const queries = statements.map((statement) => (statement as FakeStatement).query);
    this.batchCalls.push(queries);
    return statements.map(() => ({ results: [], success: !this.failBatch }));
  }

  read<T>(statement: FakeStatement): D1Result<T> {
    const table = statement.query.match(/FROM admin_(\w+)/)?.[1];
    if (table !== "users") return { results: [], success: true };

    const [limit, offset] = statement.values;
    const rows = this.userRows.slice(Number(offset), Number(offset) + Number(limit));
    return { results: rows as T[], success: true };
  }
}

function makeUserRow(index: number): Record<string, unknown> {
  return {
    id: `user-${index}`,
    name: `User ${index}`,
    email: `user${index}@example.com`,
    business: `Business ${index}`,
    cardLink: "",
    tier: "free",
    joinedMonth: "01",
    joinedYear: 2026,
    expiresAt: null,
    warnings: 0,
    cardStatus: "active",
    isFounder: 0,
    lastUpdatedBy: ACTOR_EMAIL,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("D1 admin API", () => {
  it("returns D1-backed overview statistics", async () => {
    const response = await handleAdminApiRequest(
      new Request("https://example.com/api/admin/stats"),
      { DB: new FakeDatabase() },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      totalOrders: 0,
      totalRevenue: 0,
      totalCustomers: 0,
      pendingOrders: 0,
    });
  });

  it("filters and paginates recent orders with a customer join", async () => {
    const database = new FakeDatabase();
    const response = await handleAdminApiRequest(
      new Request("https://example.com/api/admin/orders?status=paid&page=2&limit=5"),
      { DB: database },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: [],
      page: 2,
      limit: 5,
      total: 0,
    });
    expect(database.preparedQueries[0]?.query).toContain("LEFT JOIN admin_users");
    expect(database.preparedQueries[0]?.query).toContain("WHERE o.status = ?");
    expect(database.preparedQueries[0]?.values).toEqual(["paid", 5, 5]);
  });

  it("inserts a test order and audit record as an authenticated admin action", async () => {
    const database = new FakeDatabase();
    const response = await handleAdminApiRequest(
      new Request("https://example.com/api/admin/orders/test", {
        method: "POST",
        headers: { Origin: "https://example.com" },
      }),
      { DB: database },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({ id: expect.any(String) });
    expect(database.batchCalls).toHaveLength(1);
    expect(database.batchCalls[0]?.[0]).toContain("INSERT INTO admin_orders");
    expect(database.batchCalls[0]?.[1]).toContain("INSERT INTO admin_logs");
  });

  it("rejects unsupported order statuses", async () => {
    const response = await handleAdminApiRequest(
      new Request("https://example.com/api/admin/orders?status=not-a-status"),
      { DB: new FakeDatabase() },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(400);
  });

  it("pages beyond the former user limit and returns a stable next offset", async () => {
    const database = new FakeDatabase();
    database.userRows = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => makeUserRow(index));

    const firstPageResponse = await handleAdminApiRequest(
      new Request("https://example.com/dashboard/api/data?offset=0"),
      { DB: database },
      ACTOR_EMAIL,
    );
    const firstPage = await firstPageResponse.json();

    expect(firstPageResponse.status).toBe(200);
    expect(firstPage.data.users).toHaveLength(PAGE_SIZE);
    expect(firstPage.nextOffset).toBe(PAGE_SIZE);

    const secondPageResponse = await handleAdminApiRequest(
      new Request(`https://example.com/dashboard/api/data?offset=${PAGE_SIZE}`),
      { DB: database },
      ACTOR_EMAIL,
    );
    const secondPage = await secondPageResponse.json();

    expect(secondPageResponse.status).toBe(200);
    expect(secondPage.data.users).toHaveLength(1);
    expect(secondPage.data.users[0].id).toBe(`user-${PAGE_SIZE}`);
    expect(secondPage.nextOffset).toBeNull();
  });

  it("rejects malformed or excessive page offsets", async () => {
    for (const offset of ["-1", "9007199254740991"]) {
      const response = await handleAdminApiRequest(
        new Request(`https://example.com/dashboard/api/data?offset=${offset}`),
        { DB: new FakeDatabase() },
        ACTOR_EMAIL,
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: "Invalid data page offset.",
      });
    }
  });

  it("submits a mutation and its audit record in one D1 batch", async () => {
    const database = new FakeDatabase();
    const response = await handleAdminApiRequest(
      new Request("https://example.com/dashboard/api/action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://example.com",
        },
        body: JSON.stringify({
          type: "broadcast.create",
          title: "Informasi",
          body: "Pengumuman admin",
        }),
      }),
      { DB: database },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(database.batchCalls).toHaveLength(1);
    expect(database.batchCalls[0]).toHaveLength(2);
    expect(database.batchCalls[0]?.[0]).toContain("INSERT INTO admin_broadcasts");
    expect(database.batchCalls[0]?.[1]).toContain("INSERT INTO admin_logs");
    expect(database.standaloneWrites).toEqual([]);
  });

  it("returns an error when the atomic mutation batch fails", async () => {
    const database = new FakeDatabase();
    database.failBatch = true;
    const response = await handleAdminApiRequest(
      new Request("https://example.com/dashboard/api/action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://example.com",
        },
        body: JSON.stringify({
          type: "broadcast.create",
          title: "Informasi",
          body: "Pengumuman admin",
        }),
      }),
      { DB: database },
      ACTOR_EMAIL,
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "D1 admin request failed.",
    });
    expect(database.batchCalls).toHaveLength(1);
    expect(database.standaloneWrites).toEqual([]);
  });
});
