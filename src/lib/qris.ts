import type { PaidTier } from "./templates";

/**
 * The owner's real QRIS images (Altavista Kreasi, NMID ID1026517213280), one per plan and
 * price; the amount is locked inside each QR, so each image belongs to exactly one price.
 * The files are shipped with the site from public/qris so the Worker, the local dev server
 * and Cloudflare all serve the same bytes. null would mean "not provided": the payment
 * popup then shows no QR at all. Never put a generated or sample QR here.
 */
export const QRIS_IMAGES: Record<PaidTier, { founder: string | null; normal: string | null }> = {
  pro: { founder: "/qris/qris-pro-founder.jpeg", normal: "/qris/qris-pro-normal.jpeg" }, // Rp 14.900 / Rp 29.000
  superpro: {
    founder: "/qris/qris-superpro-founder.jpeg",
    normal: "/qris/qris-superpro-normal.jpeg",
  }, // Rp 24.900 / Rp 49.000
};

export function qrisImage(tier: PaidTier, founder: boolean): string | null {
  return QRIS_IMAGES[tier][founder ? "founder" : "normal"];
}
