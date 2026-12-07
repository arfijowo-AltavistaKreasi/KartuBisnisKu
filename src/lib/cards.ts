import sotoPhoto from "@/assets/demo-soto.jpg.asset.json";
import barberPhoto from "@/assets/demo-barber.jpg.asset.json";
import laundryPhoto from "@/assets/demo-laundry.jpg.asset.json";
import { getTemplate, type ActionKey } from "./templates";

export interface CardData {
  slug: string;
  templateId: string;
  fullName: string;
  businessName: string;
  role: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  shopee: string;
  maps: string;
  hours: string;
  description: string;
  /** Image URL or data URL; empty when no photo was uploaded. */
  photo: string;
}

export const EMPTY_CARD: CardData = {
  slug: "",
  templateId: "warung",
  fullName: "",
  businessName: "",
  role: "",
  whatsapp: "",
  instagram: "",
  tiktok: "",
  shopee: "",
  maps: "",
  hours: "",
  description: "",
  photo: "",
};

export const DEMO_CARDS: CardData[] = [
  {
    slug: "warung-soto",
    templateId: "warung",
    fullName: "Pak Slamet Riyadi",
    businessName: "Warung Soto Pak Slamet",
    role: "Pemilik",
    whatsapp: "081234567890",
    instagram: "sotopakslamet",
    tiktok: "",
    shopee: "",
    maps: "https://maps.google.com/?q=Warung+Soto+Semarang",
    hours: "Setiap hari 06.00 - 14.00",
    description: "Soto ayam kampung kuah bening, resep keluarga sejak 1998.",
    photo: sotoPhoto.url,
  },
  {
    slug: "barbershop",
    templateId: "creator",
    fullName: "Rizky Pratama",
    businessName: "Gentle Cut Barbershop",
    role: "Head Barber",
    whatsapp: "085712345678",
    instagram: "gentlecut.id",
    tiktok: "gentlecut.id",
    shopee: "",
    maps: "https://maps.google.com/?q=Barbershop+Bandung",
    hours: "Senin - Minggu 10.00 - 21.00",
    description: "Potong rapi, fade presisi, booking tanpa antre.",
    photo: barberPhoto.url,
  },
  {
    slug: "laundry",
    templateId: "jasa",
    fullName: "Ibu Dewi Lestari",
    businessName: "Bersih Kilat Laundry",
    role: "Owner",
    whatsapp: "081398765432",
    instagram: "bersihkilat.laundry",
    tiktok: "",
    shopee: "",
    maps: "https://maps.google.com/?q=Laundry+Surabaya",
    hours: "Senin - Sabtu 07.00 - 20.00",
    description: "Cuci kering setrika 1 hari jadi, gratis antar jemput.",
    photo: laundryPhoto.url,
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

function cleanHandle(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/(?:instagram\.com|tiktok\.com)\/@?([^/?#]+)/i);
  return (fromUrl?.[1] ?? trimmed).replace(/^@+/, "");
}

function ensureUrl(input: string): string {
  const trimmed = input.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function actionHref(key: ActionKey, card: CardData): string | null {
  switch (key) {
    case "wa": {
      const n = normalizeWhatsApp(card.whatsapp);
      return n ? `https://wa.me/${n}` : null;
    }
    case "ig": {
      const h = cleanHandle(card.instagram);
      return h ? `https://instagram.com/${h}` : null;
    }
    case "tiktok": {
      const h = cleanHandle(card.tiktok);
      return h ? `https://www.tiktok.com/@${h}` : null;
    }
    case "shopee":
      return card.shopee.trim() ? ensureUrl(card.shopee) : null;
    case "maps":
      return card.maps.trim() ? ensureUrl(card.maps) : null;
  }
}

export const ACTION_LABELS: Record<ActionKey, string> = {
  wa: "Chat WhatsApp",
  ig: "Instagram",
  tiktok: "TikTok",
  shopee: "Shopee",
  maps: "Lihat Lokasi di Maps",
};

export interface CardAction {
  key: ActionKey;
  label: string;
  href: string | null;
}

/** Buttons in the order the card's template defines. */
export function cardActions(card: CardData): CardAction[] {
  return getTemplate(card.templateId).order.map((key) => ({
    key,
    label: ACTION_LABELS[key],
    href: actionHref(key, card),
  }));
}

function vEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

export function buildVCard(card: CardData): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0"];
  const name = card.fullName.trim() || card.businessName.trim();
  lines.push(`FN:${vEscape(name)}`, `N:${vEscape(name)};;;;`);
  if (card.businessName.trim()) lines.push(`ORG:${vEscape(card.businessName.trim())}`);
  if (card.role.trim()) lines.push(`TITLE:${vEscape(card.role.trim())}`);
  const wa = normalizeWhatsApp(card.whatsapp);
  if (wa) lines.push(`TEL;TYPE=CELL:+${wa}`);
  for (const key of ["ig", "tiktok", "shopee", "maps"] as const) {
    const href = actionHref(key, card);
    if (href) lines.push(`URL:${href}`);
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

// ---- Local storage (temporary: cards live only in this browser) ----

const STORAGE_KEY = "kartubisnisku.cards.v1";

function readAll(): Record<string, CardData> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CardData>) : {};
  } catch {
    return {};
  }
}

export function loadCard(slug: string): CardData | null {
  const demo = DEMO_CARDS.find((c) => c.slug === slug);
  if (demo) return demo;
  return readAll()[slug] ?? null;
}

/** Saves the card under a free slug and returns the stored card. */
export function publishCard(draft: CardData): CardData {
  const all = readAll();
  const base = slugify(draft.businessName) || slugify(draft.fullName) || "kartu";
  const taken = (s: string) => DEMO_CARDS.some((c) => c.slug === s) || s in all;
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  const card: CardData = { ...draft, slug };
  all[slug] = card;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  return card;
}

export function initials(card: CardData): string {
  const source = card.fullName.trim() || card.businessName.trim() || "KB";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}
