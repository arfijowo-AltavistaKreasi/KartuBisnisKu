import { describe, expect, it } from "vitest";
import { cardViewDedupKey } from "@/lib/cards-d1.server";

describe("cardViewDedupKey", () => {
  it("is stable for the same inputs", async () => {
    const a = await cardViewDedupKey("slug", "1.2.3.4", "ua", "2026-12-16");
    const b = await cardViewDedupKey("slug", "1.2.3.4", "ua", "2026-12-16");
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("changes when the day changes", async () => {
    const a = await cardViewDedupKey("slug", "1.2.3.4", "ua", "2026-12-16");
    const b = await cardViewDedupKey("slug", "1.2.3.4", "ua", "2026-12-17");
    expect(a).not.toBe(b);
  });
});
