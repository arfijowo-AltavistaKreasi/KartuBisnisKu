import { FOUNDER_SLOTS, PLAN_DURATION, PLANS, type PaidTier, type Tier } from "./templates";

/** WhatsApp number that receives payment confirmations. */
export const PAYMENT_WA_NUMBER = "6283178978953";

export const FOUNDER_NOTE = "HARGA FOUNDER - Spesial 58 Orang Pertama";
export const NORMAL_NOTE = "HARGA NORMAL";

/** 14900 -> "Rp 14.900" */
export function formatRupiah(amount: number): string {
  return `Rp ${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** Founder slots still open, given how many accounts the admin has activated at the Founder price. */
export function founderSlotsLeft(used: number): number {
  return Math.min(FOUNDER_SLOTS, Math.max(0, FOUNDER_SLOTS - used));
}

export interface PlanOffer {
  tier: PaidTier;
  founder: boolean;
  amount: number;
  /** "Rp 14.900" */
  price: string;
  /** "PRO Founder" or "PRO" */
  name: string;
  note: string;
}

/** Discount multiplier for the Nth paid card of an account: 1.0, 0.9, 0.8, 0.75, 0.5. */
export function cardDiscountMultiplier(position: number): number {
  if (position <= 1) return 1;
  if (position === 2) return 0.9;
  if (position === 3) return 0.8;
  if (position === 4) return 0.75;
  return 0.5;
}

/** Price of a plan right now: Founder price while slots remain, normal price after. */
export function planOffer(tier: PaidTier, founderUsed: number): PlanOffer {
  return offerFor(tier, founderSlotsLeft(founderUsed) > 0);
}

export function offerFor(tier: PaidTier, founder: boolean): PlanOffer {
  const plan = PLANS[tier];
  const amount = founder ? plan.founderPrice : plan.normalPrice;
  return {
    tier,
    founder,
    amount,
    price: formatRupiah(amount),
    name: founder ? `${plan.label} Founder` : plan.label,
    note: founder ? FOUNDER_NOTE : NORMAL_NOTE,
  };
}

export function confirmMessage(offer: PlanOffer, userName: string, userEmail: string): string {
  return `Halo, saya sudah transfer untuk ${offer.name} sebesar ${offer.price}. Nama saya ${userName}, Email ${userEmail}. Berikut bukti transfer saya:`;
}

export function confirmWaUrl(offer: PlanOffer, userName: string, userEmail: string): string {
  return `https://wa.me/${PAYMENT_WA_NUMBER}?text=${encodeURIComponent(confirmMessage(offer, userName, userEmail))}`;
}

/** A paid-plan order already stored in D1, as the buyer sends it to WhatsApp. */
export interface UpgradeOrderInfo {
  idOrder: string;
  nama: string;
  email: string;
  tier: PaidTier;
  paket: string;
  kodePromo: string;
  nominal: number;
  cardUrl: string;
  createdAt: string;
}

/** "13 Desember 2026, 10.20 WIB" */
export function formatDateTime(iso: string): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
  return `${parts} WIB`;
}

/** The confirmation message: order ID and date first, then who ordered and what they owe. */
export function orderConfirmMessage(order: UpgradeOrderInfo): string {
  const promo = order.kodePromo ? ` (${order.kodePromo})` : "";
  return [
    "Halo Admin KartuBisnisKu, saya sudah transfer via QRIS untuk aktivasi paket. Berikut bukti transfernya:",
    "",
    `ID Order: ${order.idOrder}`,
    `Tanggal: ${formatDateTime(order.createdAt)}`,
    `Nama: ${order.nama}`,
    `Email: ${order.email}`,
    `Link Kartu: ${order.cardUrl}`,
    `Paket: ${order.paket}${promo} - ${formatRupiah(order.nominal)}`,
    `Nominal: ${formatRupiah(order.nominal)} / ${PLAN_DURATION}`,
    "Status: PENDING",
    "",
    "Bukti transfer saya lampirkan di chat ini.",
  ].join("\n");
}

export function orderWaUrl(order: UpgradeOrderInfo): string {
  return `https://wa.me/${PAYMENT_WA_NUMBER}?text=${encodeURIComponent(orderConfirmMessage(order))}`;
}

export type MembershipStatus = "none" | "pending" | "active";

export interface Membership {
  userId: string;
  name: string;
  email: string;
  tier: Tier;
  status: MembershipStatus;
  requestedTier: PaidTier | null;
  requestedFounder: boolean;
  requestedAt: string | null;
  isFounder: boolean;
  expiresAt: string | null;
  /** Whether the "Pembayaran Disetujui" email reached the mail service; null when none was sent yet. */
  approvalEmail: EmailStatus | null;
  /** Same for the "Pengingat Masa Berlaku" email. */
  reminderEmail: EmailStatus | null;
}

export type EmailStatus = "sent" | "failed";

/** Whole days until the plan ends, rounded up; 0 once it has ended. */
export function daysLeft(expiresAt: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / 86_400_000));
}

/** The plan a user may publish with today: a paid plan counts only until its expiry date. */
export function activeTier(
  membership: Pick<Membership, "tier" | "expiresAt"> | null | undefined,
  now: Date = new Date(),
): Tier {
  if (!membership || membership.tier === "free" || !membership.expiresAt) return "free";
  return new Date(membership.expiresAt).getTime() > now.getTime() ? membership.tier : "free";
}

/** "8 Desember 2027" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}
