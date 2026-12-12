import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  applyTierRules,
  cardActions,
  DESCRIPTION_MAX,
  EMPTY_CARD,
  loadCard,
  linkHref,
  normalizeWhatsApp,
  publishCard,
  qrValue,
  type CardData,
  type CardLink,
} from "@/lib/cards";
import { templatesFor, TIER_RULES } from "@/lib/templates";

const EIGHT_LINKS: CardLink[] = [
  { type: "website", value: "a.com" },
  { type: "portfolio", value: "b.com" },
  { type: "ig", value: "akun" },
  { type: "linkedin", value: "linkedin.com/in/a" },
  { type: "email", value: "a@b.com" },
  { type: "wa", value: "08123" },
  { type: "maps", value: "maps.app.goo.gl/x" },
  { type: "contact", value: "" },
];

const card = (patch: Partial<CardData>): CardData => ({ ...EMPTY_CARD, ...patch });

const localStorageData = new Map<string, string>();

beforeEach(() => {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      clear: () => localStorageData.clear(),
      getItem: (key: string) => localStorageData.get(key) ?? null,
      key: (index: number) => Array.from(localStorageData.keys())[index] ?? null,
      removeItem: (key: string) => localStorageData.delete(key),
      setItem: (key: string, value: string) => localStorageData.set(key, value),
      get length() {
        return localStorageData.size;
      },
    },
  });
});

afterEach(() => {
  localStorageData.clear();
});

describe("templates per tier", () => {
  it("gives FREE only Coklat Krem and Putih Grey", () => {
    expect(templatesFor("free").map((t) => t.name)).toEqual(["Coklat Krem", "Putih Grey"]);
  });

  it("gives PRO 6 templates: the FREE ones plus 4 PRO ones", () => {
    expect(templatesFor("pro").map((t) => t.name)).toEqual([
      "Coklat Krem",
      "Putih Grey",
      "Soft Pink + Beige",
      "Sage + Beige",
      "Lavender + Peach",
      "Burgundy Gold",
    ]);
  });

  it("gives SUPER PRO 10 templates including the 4 SUPER PRO ones", () => {
    const names = templatesFor("superpro").map((t) => t.name);
    expect(names).toHaveLength(10);
    expect(names.slice(6)).toEqual([
      "Dark Neon Glass",
      "Black Gold VIP",
      "Emerald Luxury",
      "Kuliner Bold Orange",
    ]);
  });

  it("moves a card back to a FREE template when its tier does not include the template", () => {
    expect(applyTierRules(card({ tier: "free", templateId: "burgundy-gold" })).templateId).toBe(
      "coklat-krem",
    );
    expect(applyTierRules(card({ tier: "pro", templateId: "dark-neon-glass" })).templateId).toBe(
      "coklat-krem",
    );
    expect(applyTierRules(card({ tier: "pro", templateId: "burgundy-gold" })).templateId).toBe(
      "burgundy-gold",
    );
  });
});

describe("local card storage", () => {
  it("publishes a typed card with a unique, reusable slug", () => {
    const first = publishCard(
      card({ fullName: "Dewi Lestari", businessName: "Bersih Kilat Laundry" }),
    );

    expect(first.success).toBe(true);
    if (!first.success) return;

    expect(first.slug).toBe("bersih-kilat-laundry");
    expect(first.data.slug).toBe(first.slug);
    expect(loadCard(first.slug)).toEqual(first.data);

    const second = publishCard(
      card({ fullName: "Dewi Lestari", businessName: "Bersih Kilat Laundry" }),
    );

    expect(second.success).toBe(true);
    if (!second.success) return;
    expect(second.slug).toBe("bersih-kilat-laundry-2");
  });

  it("loads cards from the legacy index and returns null for missing or invalid values", () => {
    const savedCard = card({ slug: "toko-lama", fullName: "Pemilik Toko" });
    window.localStorage.setItem("kartubisnisku-cards", JSON.stringify({ "toko-lama": savedCard }));

    expect(loadCard("toko-lama")).toEqual(applyTierRules(savedCard));
    expect(loadCard("not-found")).toBeNull();

    window.localStorage.setItem("kartu-rusak", "not-json");
    expect(loadCard("rusak")).toBeNull();
  });
});

describe("link button limits", () => {
  it("shows at most 3 buttons on FREE, 5 on PRO and 6 on SUPER PRO", () => {
    expect(cardActions(card({ tier: "free", links: EIGHT_LINKS }))).toHaveLength(3);
    expect(cardActions(card({ tier: "pro", links: EIGHT_LINKS }))).toHaveLength(5);
    expect(cardActions(card({ tier: "superpro", links: EIGHT_LINKS }))).toHaveLength(6);
  });

  it("never shows the same button twice", () => {
    const links: CardLink[] = [
      { type: "wa", value: "08123" },
      { type: "wa", value: "08999" },
      { type: "ig", value: "akun" },
    ];
    expect(cardActions(card({ tier: "superpro", links })).map((a) => a.type)).toEqual(["wa", "ig"]);
  });
});

describe("fonts, button colour and extras per tier", () => {
  it("locks FREE to Poppins, gives PRO 3 fonts and SUPER PRO 5", () => {
    expect(TIER_RULES.free.fonts).toEqual(["poppins"]);
    expect(TIER_RULES.pro.fonts).toEqual(["poppins", "playfair", "montserrat"]);
    expect(TIER_RULES.superpro.fonts).toEqual([
      "poppins",
      "playfair",
      "montserrat",
      "greatvibes",
      "oswald",
    ]);
    expect(applyTierRules(card({ tier: "free", font: "playfair" })).font).toBe("poppins");
    expect(applyTierRules(card({ tier: "pro", font: "greatvibes" })).font).toBe("poppins");
    expect(applyTierRules(card({ tier: "superpro", font: "greatvibes" })).font).toBe("greatvibes");
  });

  it("lets only PRO and SUPER PRO change the button colour", () => {
    expect(applyTierRules(card({ tier: "free", buttonColor: "#ff0000" })).buttonColor).toBe("");
    expect(applyTierRules(card({ tier: "pro", buttonColor: "#ff0000" })).buttonColor).toBe(
      "#ff0000",
    );
  });

  it("shows the KartuBisnisKu footer only on FREE", () => {
    expect(TIER_RULES.free.brandFooter).toBe(true);
    expect(TIER_RULES.pro.brandFooter).toBe(false);
    expect(TIER_RULES.superpro.brandFooter).toBe(false);
  });

  it("keeps QR, gallery (max 4 photos) and floating WA for SUPER PRO only", () => {
    expect([TIER_RULES.free.qr, TIER_RULES.pro.qr, TIER_RULES.superpro.qr]).toEqual([
      false,
      false,
      true,
    ]);
    const gallery = ["a", "b", "c", "d", "e"];
    expect(applyTierRules(card({ tier: "pro", gallery })).gallery).toEqual([]);
    expect(applyTierRules(card({ tier: "superpro", gallery })).gallery).toHaveLength(4);
    expect(applyTierRules(card({ tier: "pro", floatingWa: true })).floatingWa).toBe(false);
    expect(applyTierRules(card({ tier: "superpro", floatingWa: true })).floatingWa).toBe(true);
  });

  it("cuts the description at 150 characters", () => {
    expect(DESCRIPTION_MAX).toBe(150);
    expect(applyTierRules(card({ description: "x".repeat(200) })).description).toHaveLength(150);
  });
});

describe("QR target", () => {
  const links: CardLink[] = [
    { type: "wa", value: "08123" },
    { type: "ig", value: "@akun" },
  ];
  const page = "https://contoh.id/k/toko";

  it("points to WhatsApp, Instagram or the card's own page", () => {
    expect(qrValue(card({ links, qrTarget: "wa" }), page)).toBe("https://wa.me/628123");
    expect(qrValue(card({ links, qrTarget: "ig" }), page)).toBe("https://instagram.com/akun");
    // The page QR is the Evergreen QR and carries the scan marker.
    expect(qrValue(card({ links, qrTarget: "page" }), page)).toBe(`${page}?src=qr`);
  });

  it("falls back to the card's page when the chosen link is missing", () => {
    expect(qrValue(card({ links: [], qrTarget: "wa" }), page)).toBe(`${page}?src=qr`);
  });
});

describe("WhatsApp link", () => {
  it("turns Indonesian local numbers into 62 format", () => {
    expect(normalizeWhatsApp("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("81234567890")).toBe("6281234567890");
  });

  it("has no chat link when the number is empty", () => {
    expect(linkHref({ type: "wa", value: "" })).toBeNull();
    expect(linkHref({ type: "wa", value: "08123" })).toBe("https://wa.me/628123");
  });
});
