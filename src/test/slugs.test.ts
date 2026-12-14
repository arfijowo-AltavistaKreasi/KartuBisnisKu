import { describe, expect, it } from "vitest";
import { isReservedSlug, prettySlug, sanitizeSlug } from "@/lib/slugs";

describe("slugs", () => {
  it("marks system paths as reserved", () => {
    expect(isReservedSlug("buat")).toBe(true);
    expect(isReservedSlug("API")).toBe(true);
    expect(isReservedSlug("sitemap.xml")).toBe(true);
    expect(isReservedSlug("Tamara-Altavista")).toBe(false);
  });

  it("formats a profile name into a tidy slug", () => {
    expect(prettySlug("Tamara Altavista")).toBe("Tamara-Altavista");
    expect(prettySlug("  budi   santoso  ")).toBe("Budi-Santoso");
  });

  it("sanitizes a custom slug", () => {
    expect(sanitizeSlug("TamaraAltavista")).toBe("TamaraAltavista");
    expect(sanitizeSlug("a--b")).toBe("a-b");
  });
});
