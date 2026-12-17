import sotoPhoto from "@/assets/demo-soto.jpg.asset.json";
import barberPhoto from "@/assets/demo-barber.jpg.asset.json";
import laundryPhoto from "@/assets/demo-laundry.jpg.asset.json";
import {
  CUSTOM_AI_TEMPLATE_ID,
  DEFAULT_FONT,
  DEFAULT_TEMPLATE,
  EMPTY_CUSTOM_THEME,
  getTemplate,
  normalizeCustomTheme,
  TIER_RULES,
  tierAllows,
  type CustomTheme,
  type FontId,
  type Tier,
} from "./templates";

export type LinkType =
  | "wa"
  | "maps"
  | "contact"
  | "ig"
  | "tiktok"
  | "shopee"
  | "website"
  | "portfolio"
  | "linkedin"
  | "email"
  | "custom";

export interface CardLink {
  type: LinkType;
  /** Number, username, address or URL; unused for "contact". */
  value: string;
  /** Button text of a "custom" button; other types use their fixed label. */
  label?: string;
}

export type QrTarget = "wa" | "ig" | "page";

export const DESCRIPTION_MAX = 150;

export interface CardData {
  slug: string;
  tier: Tier;
  /** When this card's paid plan ends; null for FREE or unknown. */
  expiresAt: string | null;
  templateId: string;
  font: FontId;
  /** Hex colour chosen by the user, or empty to follow the template. */
  buttonColor: string;
  fullName: string;
  businessName: string;
  role: string;
  hours: string;
  description: string;
  /** Image URL or data URL; empty when no photo was uploaded. */
  photo: string;
  /** Link buttons in the order the user arranged them. */
  links: CardLink[];
  gallery: string[];
  qrTarget: QrTarget;
  floatingWa: boolean;
  promo: string;
  /** One SUPER PRO slot: the AI-made theme used when templateId is CUSTOM_AI_TEMPLATE_ID. */
  customTheme: CustomTheme;
}

export const EMPTY_CARD: CardData = {
  slug: "",
  tier: "free",
  expiresAt: null,
  templateId: DEFAULT_TEMPLATE.id,
  font: DEFAULT_FONT,
  buttonColor: "",
  fullName: "",
  businessName: "",
  role: "",
  hours: "",
  description: "",
  photo: "",
  links: [
    { type: "wa", value: "" },
    { type: "maps", value: "" },
    { type: "contact", value: "" },
  ],
  gallery: [],
  qrTarget: "page",
  floatingWa: false,
  promo: "",
  customTheme: EMPTY_CUSTOM_THEME,
};

export const DEMO_CARDS: CardData[] = [
  {
    ...EMPTY_CARD,
    slug: "warung-soto",
    tier: "free",
    templateId: "minimalist-matte",
    fullName: "Pak Slamet Riyadi",
    businessName: "Warung Soto Pak Slamet",
    role: "Pemilik",
    hours: "Setiap hari 06.00 - 14.00",
    description: "Soto ayam kampung kuah bening, resep keluarga sejak 1998.",
    photo: sotoPhoto.url,
    links: [
      { type: "wa", value: "081234567890" },
      { type: "maps", value: "https://maps.google.com/?q=Warung+Soto+Semarang" },
      { type: "contact", value: "" },
    ],
  },
  {
    ...EMPTY_CARD,
    slug: "barbershop",
    tier: "superpro",
    templateId: "cyber-neon-blue",
    font: "oswald",
    fullName: "Rizky Pratama",
    businessName: "Gentle Cut Barbershop",
    role: "Head Barber",
    hours: "Senin - Minggu 10.00 - 21.00",
    description: "Potong rapi, fade presisi, booking tanpa antre.",
    photo: barberPhoto.url,
    links: [
      { type: "wa", value: "085712345678" },
      { type: "ig", value: "gentlecut.id" },
      { type: "tiktok", value: "gentlecut.id" },
      { type: "maps", value: "https://maps.google.com/?q=Barbershop+Bandung" },
      { type: "website", value: "gentlecut.id" },
      { type: "contact", value: "" },
    ],
    qrTarget: "page",
    gallery: ["/images/demo-barber-shop.jpg", "/images/demo-barber-cut.jpg"],
  },
  {
    ...EMPTY_CARD,
    slug: "laundry",
    tier: "pro",
    templateId: "aurora-gradient",
    font: "montserrat",
    fullName: "Ibu Dewi Lestari",
    businessName: "Bersih Kilat Laundry",
    role: "Owner",
    hours: "Senin - Sabtu 07.00 - 20.00",
    description: "Cuci kering setrika 1 hari jadi, gratis antar jemput.",
    photo: laundryPhoto.url,
    links: [
      { type: "wa", value: "081398765432" },
      { type: "maps", value: "https://maps.google.com/?q=Laundry+Surabaya" },
      { type: "ig", value: "bersihkilat.laundry" },
      { type: "email", value: "halo@bersihkilat.id" },
      { type: "contact", value: "" },
    ],
  },
  {
    ...EMPTY_CARD,
    slug: "kopi-arjuna",
    tier: "superpro",
    templateId: "arjuna",
    fullName: "Bagus Santoso",
    businessName: "Kopi Arjuna",
    role: "Founder & Roaster",
    hours: "Setiap hari 07.00 - 22.00",
    description: "Kopi nusantara pilihan, diseduh segar oleh roaster lokal setiap hari.",
    photo: "/avatars/bagus.webp",
    links: [
      { type: "wa", value: "081234567801" },
      { type: "ig", value: "kopiarjuna.id" },
      { type: "maps", value: "https://maps.google.com/?q=Kopi+Arjuna+Yogyakarta" },
      { type: "website", value: "kopiarjuna.id" },
      { type: "contact", value: "" },
    ],
    qrTarget: "page",
  },
  {
    ...EMPTY_CARD,
    slug: "batik-borobudur",
    tier: "superpro",
    templateId: "borobudur",
    fullName: "Siti Rahayu",
    businessName: "Batik Borobudur",
    role: "Pemilik",
    hours: "Selasa - Minggu 09.00 - 17.00",
    description: "Batik tulis dan suvenir khas Borobudur buatan perajin lokal.",
    photo: "/avatars/siti.webp",
    links: [
      { type: "wa", value: "081234567802" },
      { type: "ig", value: "batikborobudur" },
      { type: "maps", value: "https://maps.google.com/?q=Batik+Borobudur+Magelang" },
      { type: "shopee", value: "batikborobudur" },
      { type: "contact", value: "" },
    ],
    qrTarget: "page",
  },
  {
    ...EMPTY_CARD,
    slug: "bahari-raja-ampat",
    tier: "superpro",
    templateId: "raja-ampat",
    fullName: "Andi Pratama",
    businessName: "Bahari Raja Ampat",
    role: "Pemandu Wisata",
    hours: "Senin - Sabtu 08.00 - 18.00",
    description: "Paket snorkeling, diving, dan island hopping seru di Raja Ampat.",
    photo: "/avatars/andi.webp",
    links: [
      { type: "wa", value: "081234567803" },
      { type: "ig", value: "baharirajaampat" },
      { type: "maps", value: "https://maps.google.com/?q=Bahari+Raja+Ampat+Waisai" },
      { type: "website", value: "baharirajaampat.id" },
      { type: "contact", value: "" },
    ],
    qrTarget: "page",
  },
];

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Indonesian numbers typed as 08xx / 8xx / +62 8xx all become 628xx for wa.me. */
export function normalizeWhatsApp(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function validateCardLinks(card: CardData): string | null {
  const urlTypes = new Set(["maps", "shopee", "website", "portfolio", "linkedin", "custom"]);
  for (const link of card.links) {
    const value = link.value.trim();
    if (!value) continue;
    if (link.type === "wa") {
      if (!normalizeWhatsApp(value)) return "Nomor WhatsApp belum valid.";
    } else if (link.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Email pada tombol belum valid.";
    } else if (urlTypes.has(link.type)) {
      const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      try {
        new URL(candidate);
      } catch {
        return `Link pada tombol ${LINK_TYPES[link.type].label} belum valid.`;
      }
    }
    if (link.type === "custom" && !link.label?.trim()) {
      return "Nama tombol custom wajib diisi.";
    }
  }
  return null;
}

function cleanHandle(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/(?:instagram\.com|tiktok\.com)\/@?([^/?#]+)/i);
  return (fromUrl?.[1] ?? trimmed).replace(/^@+/, "");
}

function ensureUrl(input: string): string {
  const trimmed = input.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export interface LinkTypeInfo {
  /** Text on the card button. */
  label: string;
  /** Label of the input in the editor; absent when the button needs no value. */
  field?: string;
  placeholder?: string;
  inputMode?: "tel" | "url" | "email";
}

export const LINK_TYPES: Record<LinkType, LinkTypeInfo> = {
  wa: {
    label: "Chat WhatsApp",
    field: "Nomor WA",
    placeholder: "0812 3456 7890",
    inputMode: "tel",
  },
  maps: {
    label: "Lihat Lokasi di Maps",
    field: "Link Google Maps",
    placeholder: "maps.app.goo.gl/...",
    inputMode: "url",
  },
  contact: { label: "Simpan Kontak" },
  ig: { label: "Instagram", field: "Username IG", placeholder: "@usahaanda" },
  tiktok: { label: "TikTok", field: "Username TikTok", placeholder: "@usahaanda" },
  shopee: {
    label: "Shopee",
    field: "Link Shopee",
    placeholder: "shopee.co.id/tokoanda",
    inputMode: "url",
  },
  website: {
    label: "Website",
    field: "Link Website",
    placeholder: "usahaanda.com",
    inputMode: "url",
  },
  portfolio: {
    label: "Portfolio",
    field: "Link Portfolio",
    placeholder: "behance.net/Anda",
    inputMode: "url",
  },
  linkedin: {
    label: "LinkedIn",
    field: "Link LinkedIn",
    placeholder: "linkedin.com/in/Anda",
    inputMode: "url",
  },
  email: {
    label: "Email",
    field: "Alamat Email",
    placeholder: "halo@usahaanda.com",
    inputMode: "email",
  },
  custom: {
    label: "Tombol Custom",
    field: "Link Tujuan",
    placeholder: "tokoanda.com/katalog",
    inputMode: "url",
  },
};

export const LINK_TYPE_ORDER = Object.keys(LINK_TYPES) as LinkType[];

/** Where a link button goes; null when empty or for "contact", which downloads a contact file instead. */
export function linkHref(link: CardLink, card?: CardData): string | null {
  const value = link.value.trim();
  switch (link.type) {
    case "contact":
      return null;
    case "wa": {
      const n = normalizeWhatsApp(value);
      if (!n) return null;
      const name = card?.businessName?.trim() || card?.fullName?.trim();
      if (!name) return `https://wa.me/${n}`;
      const text = `Halo ${name}, saya melihat info usaha Anda dari KartuBisnisKu.`;
      return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
    }
    case "ig": {
      const h = cleanHandle(value);
      return h ? `https://instagram.com/${h}` : null;
    }
    case "tiktok": {
      const h = cleanHandle(value);
      return h ? `https://www.tiktok.com/@${h}` : null;
    }
    case "email":
      return value ? `mailto:${value}` : null;
    default:
      return value ? ensureUrl(value) : null;
  }
}

/**
 * Makes a card obey its tier: allowed template, no duplicate buttons, button limit,
 * allowed font, and paid-only extras removed.
 */
export function applyTierRules(card: CardData): CardData {
  const rules = TIER_RULES[card.tier];
  // The AI theme is a SUPER PRO slot; every other tier falls back to a built-in template.
  const aiTheme = card.tier === "superpro" && card.templateId === CUSTOM_AI_TEMPLATE_ID;
  const template = getTemplate(card.templateId);
  const seen = new Set<LinkType>();
  let customCount = 0;
  let fixedCount = 0;
  const links = card.links
    .filter((l) => {
      // A card may show one button per type, but several custom buttons.
      if (l.type === "custom") {
        if (customCount >= rules.maxCustomLinks) return false;
        customCount += 1;
        return true;
      }
      if (seen.has(l.type)) return false;
      if (fixedCount >= rules.maxFixedLinks) return false;
      seen.add(l.type);
      fixedCount += 1;
      return true;
    })
    .slice(0, rules.maxLinks);
  return {
    ...card,
    templateId: aiTheme
      ? CUSTOM_AI_TEMPLATE_ID
      : tierAllows(card.tier, template.tier)
        ? template.id
        : DEFAULT_TEMPLATE.id,
    links,
    font: rules.fonts.includes(card.font) ? card.font : DEFAULT_FONT,
    buttonColor: rules.customButtonColor ? card.buttonColor : "",
    gallery: card.gallery.slice(0, rules.maxGalleryPhotos),
    floatingWa: rules.floatingWa && card.floatingWa,
    description: card.description.slice(0, DESCRIPTION_MAX),
    customTheme: normalizeCustomTheme(card.customTheme),
  };
}

export interface CardAction {
  type: LinkType;
  label: string;
  href: string | null;
}

/** Buttons the card shows, in the user's order and within the tier limit. */
export function cardActions(card: CardData): CardAction[] {
  return applyTierRules(card).links.map((link) => ({
    type: link.type,
    label: link.type === "custom" ? link.label?.trim() || "Buka Link" : LINK_TYPES[link.type].label,
    href: linkHref(link, card),
  }));
}

function hrefOf(card: CardData, type: LinkType): string | null {
  const link = card.links.find((l) => l.type === type);
  return link ? linkHref(link, card) : null;
}

export function whatsappHref(card: CardData): string | null {
  return hrefOf(card, "wa");
}

/**
 * What the card's QR code opens; falls back to the card's own page when the chosen link is
 * empty. The page QR is the Evergreen QR, so it carries ?src=qr for the scan statistics.
 */
export function qrValue(card: CardData, pageUrl: string): string {
  const pageQr = `${pageUrl}${pageUrl.includes("?") ? "&" : "?"}src=qr`;
  if (card.qrTarget === "wa") return hrefOf(card, "wa") ?? pageQr;
  if (card.qrTarget === "ig") return hrefOf(card, "ig") ?? pageQr;
  return pageQr;
}

/** WCAG relative luminance of a 3- or 6-digit hex colour; null for gradients and rgb(). */
function hexLuminance(hex: string): number | null {
  const raw = hex
    .trim()
    .replace("#", "")
    .match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!raw) return null;
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const channel = (start: number) => {
    const value = parseInt(full.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** WCAG contrast ratio of two colours; 0 when a colour is a gradient or not plain hex. */
export function contrastRatio(a: string, b: string): number {
  const la = hexLuminance(a);
  const lb = hexLuminance(b);
  if (la === null || lb === null) return 0;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Keeps the template's text colour when it reads well (WCAG AA, 4.5:1) on the given background;
 * otherwise uses black or white, whichever has the higher contrast.
 */
export function readableTextOn(background: string, preferred: string): string {
  if (contrastRatio(background, preferred) >= 4.5) return preferred;
  if (hexLuminance(background) === null) return preferred;
  return contrastRatio(background, "#111111") >= contrastRatio(background, "#FFFFFF")
    ? "#111111"
    : "#FFFFFF";
}

/** Black or white text, whichever reads better on the given hex colour. */
export function readableOn(hex: string): string {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return "#FFFFFF";
  const [r, g, b] = [m[1], m[2], m[3]].map((h) => parseInt(h ?? "0", 16));
  const luminance = (0.299 * (r ?? 0) + 0.587 * (g ?? 0) + 0.114 * (b ?? 0)) / 255;
  return luminance > 0.6 ? "#1A1A1A" : "#FFFFFF";
}

function vEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}

export function buildVCard(card: CardData): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0"];
  const name = card.fullName.trim() || card.businessName.trim();
  lines.push(`FN:${vEscape(name)}`, `N:${vEscape(name)};;;;`);
  if (card.businessName.trim()) lines.push(`ORG:${vEscape(card.businessName.trim())}`);
  if (card.role.trim()) lines.push(`TITLE:${vEscape(card.role.trim())}`);
  for (const link of card.links) {
    const href = linkHref(link);
    if (!href) continue;
    if (link.type === "wa") lines.push(`TEL;TYPE=CELL:+${normalizeWhatsApp(link.value)}`);
    else if (link.type === "email") lines.push(`EMAIL:${link.value.trim()}`);
    else lines.push(`URL:${href}`);
  }
  const note = [card.description.trim(), card.hours.trim() ? `Jam buka: ${card.hours.trim()}` : ""]
    .filter(Boolean)
    .join(" | ");
  if (note) lines.push(`NOTE:${vEscape(note)}`);
  const jpeg = card.photo.match(/^data:image\/jpeg;base64,(.+)$/);
  if (jpeg?.[1]) lines.push(`PHOTO;ENCODING=b;TYPE=JPEG:${jpeg[1]}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

/** The card as its owner's plan allows it today: an expired or missing plan shows it as FREE. */
export function cardForPlan(card: CardData, allowed: Tier): CardData {
  return applyTierRules({ ...card, tier: tierAllows(allowed, card.tier) ? card.tier : allowed });
}

import { prettySlug } from "./slugs";

export function slugBase(card: Pick<CardData, "businessName" | "fullName">): string {
  return prettySlug(card.businessName) || prettySlug(card.fullName) || "Kartu";
}

/** First free address: base, then base-2, base-3 ... */
export function freeSlug(base: string, taken: (slug: string) => boolean): string {
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  return slug;
}

type StoredCard = Record<string, unknown>;

/** Reads a saved card; cards saved before link buttons were customisable kept each link in its own field. */
export function parseStoredCard(raw: StoredCard): CardData {
  const stored = raw["links"];
  let links: CardLink[];
  if (Array.isArray(stored)) {
    links = stored as CardLink[];
  } else {
    const legacy: [LinkType, string][] = [
      ["wa", "whatsapp"],
      ["maps", "maps"],
      ["shopee", "shopee"],
      ["ig", "instagram"],
      ["tiktok", "tiktok"],
    ];
    links = legacy
      .map(([type, key]) => ({
        type,
        value: typeof raw[key] === "string" ? (raw[key] as string) : "",
      }))
      .filter((l) => l.value.trim());
    links.push({ type: "contact", value: "" });
  }
  return applyTierRules({
    ...EMPTY_CARD,
    ...(raw as Partial<CardData>),
    customTheme: normalizeCustomTheme((raw as Partial<CardData>).customTheme),
    links,
  });
}

// ---- This device: cards made before cards were stored online, and the FREE cards made here ----

const LEGACY_KEY = "kartubisnisku.cards.v1";
const FREE_KEY = "kartubisnisku.free.v1";

/** A card published on this device before cards moved online. */
export function loadLocalCard(slug: string): CardData | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, StoredCard>) : {};
    const stored = all[slug];
    return stored ? parseStoredCard(stored) : null;
  } catch {
    return null;
  }
}

/** Addresses of the FREE cards published from this device (they are locked, not editable). */
export function myFreeCards(): string[] {
  try {
    const raw = window.localStorage.getItem(FREE_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export function rememberFreeCard(slug: string): void {
  try {
    window.localStorage.setItem(FREE_KEY, JSON.stringify([...new Set([...myFreeCards(), slug])]));
  } catch {
    // Storage unavailable: the card is still published, only the "ini kartu Anda" bar is lost.
  }
}

export function initials(card: CardData): string {
  const source = card.fullName.trim() || card.businessName.trim() || "KB";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}
function isStoredCard(value: unknown): value is StoredCard {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadCard(slug: string): CardData | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(`kartu-${slug}`);
    if (raw) {
      const saved: unknown = JSON.parse(raw);
      return isStoredCard(saved) ? parseStoredCard(saved) : null;
    }

    const all = window.localStorage.getItem("kartubisnisku-cards");
    if (!all) return null;

    const cards: unknown = JSON.parse(all);
    if (!isStoredCard(cards)) return null;

    const saved = cards[slug];
    return isStoredCard(saved) ? parseStoredCard(saved) : null;
  } catch {
    return null;
  }
}

export type PublishCardResult =
  | {
      success: true;
      data: CardData;
      slug: string;
    }
  | {
      success: false;
      error: string;
    };

function isLocalCardSlugTaken(slug: string): boolean {
  if (DEMO_CARDS.some((card) => card.slug === slug)) return true;
  if (window.localStorage.getItem(`kartu-${slug}`)) return true;

  const cardsJson = window.localStorage.getItem("kartubisnisku-cards");
  if (cardsJson) {
    try {
      const cards: unknown = JSON.parse(cardsJson);
      if (isStoredCard(cards) && Object.hasOwn(cards, slug)) return true;
    } catch {
      // An unreadable legacy index should not prevent publishing a new card.
    }
  }

  const legacyJson = window.localStorage.getItem(LEGACY_KEY);
  if (legacyJson) {
    try {
      const cards: unknown = JSON.parse(legacyJson);
      if (isStoredCard(cards) && Object.hasOwn(cards, slug)) return true;
    } catch {
      // Ignore corrupt legacy data when checking whether a new slug is available.
    }
  }

  return false;
}

export function publishCard(cardData: CardData): PublishCardResult {
  try {
    const slug = cardData.slug || freeSlug(slugBase(cardData), isLocalCardSlugTaken);
    const data = applyTierRules({ ...cardData, slug });
    window.localStorage.setItem(`kartu-${slug}`, JSON.stringify(data));
    return { success: true, data, slug };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal publish kartu",
    };
  }
}
