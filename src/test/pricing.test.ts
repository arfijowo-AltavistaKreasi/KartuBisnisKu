import { describe, expect, it } from "vitest";
import {
  activeTier,
  confirmMessage,
  confirmWaUrl,
  formatRupiah,
  founderSlotsLeft,
  planOffer,
} from "@/lib/pricing";
import { qrisImage } from "@/lib/qris";
import { FOUNDER_SLOTS } from "@/lib/templates";

describe("founder and normal prices", () => {
  it("has 58 Founder slots and counts down as the admin activates users", () => {
    expect(FOUNDER_SLOTS).toBe(58);
    expect(founderSlotsLeft(0)).toBe(58);
    expect(founderSlotsLeft(57)).toBe(1);
    expect(founderSlotsLeft(58)).toBe(0);
    expect(founderSlotsLeft(70)).toBe(0);
  });

  it("charges users 1 to 58 the Founder price", () => {
    for (const used of [0, 57]) {
      expect(planOffer("pro", used)).toMatchObject({
        name: "PRO Founder",
        price: "Rp 14.900",
        note: "HARGA FOUNDER - Spesial 58 Orang Pertama",
      });
      expect(planOffer("superpro", used)).toMatchObject({
        name: "SUPER PRO Founder",
        price: "Rp 24.900",
      });
    }
  });

  it("charges user 59 onward the normal price", () => {
    expect(planOffer("pro", 58)).toMatchObject({
      name: "PRO",
      price: "Rp 29.000",
      note: "HARGA NORMAL",
    });
    expect(planOffer("superpro", 58)).toMatchObject({ name: "SUPER PRO", price: "Rp 49.000" });
  });

  it("formats prices like Rp 14.900", () => {
    expect(formatRupiah(14900)).toBe("Rp 14.900");
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
  });
});

describe("QRIS image per price", () => {
  it("uses a different owner-provided image for each of the 4 prices", () => {
    const images = [
      qrisImage("pro", true),
      qrisImage("superpro", true),
      qrisImage("pro", false),
      qrisImage("superpro", false),
    ];
    expect(images[0]).toContain("qris-pro-founder");
    expect(images[1]).toContain("qris-superpro-founder");
    expect(images[2]).toContain("qris-pro-normal");
    expect(images[3]).toContain("qris-superpro-normal");
  });
});

describe("WhatsApp confirmation", () => {
  it("writes the confirmation message with plan, price, name and email", () => {
    expect(confirmMessage(planOffer("pro", 0), "Budi", "budi@contoh.id")).toBe(
      "Halo, saya sudah transfer untuk PRO Founder sebesar Rp 14.900. Nama saya Budi, Email budi@contoh.id. Berikut bukti transfer saya:",
    );
  });

  it("opens WhatsApp to 6283178978953", () => {
    const url = confirmWaUrl(planOffer("superpro", 58), "Budi", "budi@contoh.id");
    expect(url.startsWith("https://wa.me/6283178978953?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1] ?? "")).toContain(
      "SUPER PRO sebesar Rp 49.000",
    );
  });
});

describe("active plan", () => {
  const now = new Date("2027-06-01T00:00:00Z");

  it("keeps a paid plan until its expiry date, then falls back to FREE", () => {
    expect(activeTier({ tier: "pro", expiresAt: "2027-12-08T00:00:00Z" }, now)).toBe("pro");
    expect(activeTier({ tier: "superpro", expiresAt: "2027-05-31T00:00:00Z" }, now)).toBe("free");
  });

  it("treats a user without a plan as FREE", () => {
    expect(activeTier(null, now)).toBe("free");
    expect(activeTier({ tier: "free", expiresAt: null }, now)).toBe("free");
  });
});
