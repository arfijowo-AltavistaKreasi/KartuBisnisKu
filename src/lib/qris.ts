import proFounder from "@/assets/qris-pro-founder.jpeg.asset.json";
import proNormal from "@/assets/qris-pro-normal.jpeg.asset.json";
import superproFounder from "@/assets/qris-superpro-founder.jpeg.asset.json";
import superproNormal from "@/assets/qris-superpro-normal.jpeg.asset.json";
import type { PaidTier } from "./templates";

/**
 * The owner's real QRIS images (Altavista Kreasi, NMID ID1026517213280), one per plan and
 * price; the amount is locked inside each QR, so each image belongs to exactly one price.
 * null would mean "not provided": the payment popup then shows no QR at all.
 * Never put a generated or sample QR here.
 */
export const QRIS_IMAGES: Record<PaidTier, { founder: string | null; normal: string | null }> = {
  pro: { founder: proFounder.url, normal: proNormal.url }, // Rp 14.900 / Rp 29.000
  superpro: { founder: superproFounder.url, normal: superproNormal.url }, // Rp 24.900 / Rp 49.000
};

export function qrisImage(tier: PaidTier, founder: boolean): string | null {
  return QRIS_IMAGES[tier][founder ? "founder" : "normal"];
}
