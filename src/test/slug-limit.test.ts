import { describe, expect, it, vi } from "vitest";

class FakeStatement {
  values: unknown[] = [];
  constructor(
    private db: FakeDb,
    readonly query: string,
  ) {}
  bind(...values: unknown[]) {
    this.values = values;
    return this;
  }
  async first<T>() {
    return this.db.first<T>(this);
  }
  async all<T>() {
    return { results: [] as T[], success: true };
  }
  async run() {
    return { success: true, meta: { changes: 1 } };
  }
}

class FakeDb {
  prepare(query: string) {
    return new FakeStatement(this, query);
  }
  async batch() {
    return [];
  }
  first<T>(_statement?: FakeStatement): T | null {
    return { n: 3, first_changed: new Date().toISOString() } as T;
  }
}

const fakeDb = new FakeDb();
vi.mock("@/lib/d1", async () => {
  const actual = await vi.importActual<typeof import("@/lib/d1")>("@/lib/d1");
  return { ...actual, getDB: () => Promise.resolve(fakeDb) };
});

import { slugChangeStatus } from "@/lib/cards-d1.server";

describe("slug change limit", () => {
  it("locks after 3 changes in 30 days", async () => {
    const user = { id: "user-1" } as never;
    const status = await slugChangeStatus(user);
    expect(status.used).toBe(3);
    expect(status.locked).toBe(true);
    expect(status.nextAvailableAt).toBeTruthy();
  });
});
