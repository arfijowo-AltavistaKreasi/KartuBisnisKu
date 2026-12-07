import { describe, expect, it } from "vitest";
import { actionHref, EMPTY_CARD, normalizeWhatsApp } from "@/lib/cards";
import { isLocked, PLANS, TEMPLATES } from "@/lib/templates";

describe("template plans", () => {
  it("offers 9 templates and only Warung and Creator are free", () => {
    expect(TEMPLATES).toHaveLength(9);
    expect(TEMPLATES.filter((t) => !isLocked(t)).map((t) => t.name)).toEqual(["Warung", "Creator"]);
  });

  it("locks Toko Online, Kuliner Premium and Jasa behind PRO", () => {
    expect(TEMPLATES.filter((t) => t.tier === "pro").map((t) => t.name)).toEqual([
      "Toko Online",
      "Kuliner Premium",
      "Jasa",
    ]);
  });

  it("locks Gold Eksekutif, Islamic, Wedding and Luxury behind SUPERPRO", () => {
    expect(TEMPLATES.filter((t) => t.tier === "superpro").map((t) => t.name)).toEqual([
      "Gold Eksekutif",
      "Islamic",
      "Wedding",
      "Luxury",
    ]);
  });

  it("prices PRO at Rp 10rb/bln and SUPERPRO at Rp 18rb/bln", () => {
    expect(PLANS.pro.price).toBe("Rp 10rb/bln");
    expect(PLANS.superpro.price).toBe("Rp 18rb/bln");
  });
});

describe("WhatsApp link", () => {
  it("turns Indonesian local numbers into 62 format", () => {
    expect(normalizeWhatsApp("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("81234567890")).toBe("6281234567890");
  });

  it("has no chat link when the number is empty", () => {
    expect(actionHref("wa", EMPTY_CARD)).toBeNull();
    expect(actionHref("wa", { ...EMPTY_CARD, whatsapp: "08123" })).toBe("https://wa.me/628123");
  });
});
