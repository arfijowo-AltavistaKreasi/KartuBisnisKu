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
  first<T>(statement: FakeStatement): T | null {
    if (statement.query.includes("kbk_slug_redirects")) {
      return { new_slug: "Tamara-Altavista-2" } as T;
    }
    return null;
  }
}

const fakeDb = new FakeDb();
vi.mock("@/lib/d1", async () => {
  const actual = await vi.importActual<typeof import("@/lib/d1")>("@/lib/d1");
  return { ...actual, getDB: () => Promise.resolve(fakeDb) };
});

import { resolveSlugRedirect } from "@/lib/cards-d1.server";

describe("slug redirect", () => {
  it("resolves an old slug to the new one", async () => {
    const target = await resolveSlugRedirect("Tamara-Altavista");
    expect(target).toBe("Tamara-Altavista-2");
  });
});
