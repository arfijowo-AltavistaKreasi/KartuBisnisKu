// Card templates are data: each one carries its own colours, font and button order,
// so the card renderer stays a single component.

export type Tier = "free" | "pro" | "superpro";
export type ActionKey = "wa" | "ig" | "tiktok" | "shopee" | "maps";

export interface PlanInfo {
  id: Exclude<Tier, "free">;
  label: string;
  price: string;
  perks: string;
}

export const PLANS: Record<Exclude<Tier, "free">, PlanInfo> = {
  pro: {
    id: "pro",
    label: "PRO",
    price: "Rp 10rb/bln",
    perks: "Buka template Toko Online, Kuliner Premium, dan Jasa.",
  },
  superpro: {
    id: "superpro",
    label: "SUPERPRO",
    price: "Rp 18rb/bln",
    perks: "Semua template PRO + Gold Eksekutif, Islamic, Wedding, dan Luxury.",
  },
};

export interface CardTemplate {
  id: string;
  name: string;
  palette: string;
  tier: Tier;
  /** CSS background (colour or gradient) of the card. */
  background: string;
  text: string;
  muted: string;
  /** Ring around the profile photo. */
  ring: string;
  /** First, highlighted button. */
  primaryBg: string;
  primaryText: string;
  /** Remaining buttons. */
  buttonBg: string;
  buttonText: string;
  buttonBorder: string;
  fontFamily: string;
  headingWeight: number;
  radius: string;
  order: ActionKey[];
  ornament?: boolean;
}

const WARUNG: CardTemplate = {
  id: "warung",
  name: "Warung",
  palette: "Hijau Tua + Emas",
  tier: "free",
  background: "linear-gradient(170deg, #14663F 0%, #0F5132 55%, #0A3D25 100%)",
  text: "#FFFFFF",
  muted: "#CDE6D8",
  ring: "#FFC107",
  primaryBg: "#FFC107",
  primaryText: "#0F5132",
  buttonBg: "rgba(255,255,255,0.10)",
  buttonText: "#FFFFFF",
  buttonBorder: "rgba(255,193,7,0.45)",
  fontFamily: "var(--font-jakarta)",
  headingWeight: 800,
  radius: "1rem",
  order: ["wa", "maps", "shopee", "ig", "tiktok"],
};

const CREATOR: CardTemplate = {
  id: "creator",
  name: "Creator",
  palette: "Hitam Putih Minimalis",
  tier: "free",
  background: "#FFFFFF",
  text: "#0A0A0A",
  muted: "#6B6B6B",
  ring: "#0A0A0A",
  primaryBg: "#0A0A0A",
  primaryText: "#FFFFFF",
  buttonBg: "#FFFFFF",
  buttonText: "#0A0A0A",
  buttonBorder: "#0A0A0A",
  fontFamily: "var(--font-grotesk)",
  headingWeight: 700,
  radius: "9999px",
  order: ["ig", "tiktok", "wa", "shopee", "maps"],
};

export const TEMPLATES: CardTemplate[] = [
  WARUNG,
  CREATOR,
  {
    id: "toko-online",
    name: "Toko Online",
    palette: "Pink Ungu Muda",
    tier: "pro",
    background: "linear-gradient(165deg, #FFE1EF 0%, #EADFFF 100%)",
    text: "#4A1D5E",
    muted: "#80608F",
    ring: "#E978B4",
    primaryBg: "linear-gradient(135deg, #EC6FAE, #A66BE0)",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.75)",
    buttonText: "#5B2A73",
    buttonBorder: "rgba(166,107,224,0.35)",
    fontFamily: "var(--font-jakarta)",
    headingWeight: 800,
    radius: "9999px",
    order: ["shopee", "wa", "ig", "tiktok", "maps"],
  },
  {
    id: "kuliner-premium",
    name: "Kuliner Premium",
    palette: "Coklat + Krem",
    tier: "pro",
    background: "linear-gradient(175deg, #FAF1E4 0%, #EFDFC8 100%)",
    text: "#44260F",
    muted: "#8A6A52",
    ring: "#6B3F1F",
    primaryBg: "#5A3419",
    primaryText: "#FAF1E4",
    buttonBg: "rgba(255,255,255,0.6)",
    buttonText: "#5A3419",
    buttonBorder: "rgba(90,52,25,0.3)",
    fontFamily: "var(--font-playfair)",
    headingWeight: 700,
    radius: "0.75rem",
    order: ["wa", "maps", "ig", "shopee", "tiktok"],
  },
  {
    id: "jasa",
    name: "Jasa",
    palette: "Biru + Orange",
    tier: "pro",
    background: "linear-gradient(170deg, #1763D6 0%, #0C449E 100%)",
    text: "#FFFFFF",
    muted: "#CFE0FA",
    ring: "#FF8A1F",
    primaryBg: "#FF8A1F",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.12)",
    buttonText: "#FFFFFF",
    buttonBorder: "rgba(255,255,255,0.35)",
    fontFamily: "var(--font-inter)",
    headingWeight: 800,
    radius: "0.875rem",
    order: ["wa", "maps", "ig", "tiktok", "shopee"],
  },
  {
    id: "gold-eksekutif",
    name: "Gold Eksekutif",
    palette: "Hitam + Gold Kilau",
    tier: "superpro",
    background: "radial-gradient(120% 80% at 50% 0%, #2A2210 0%, #0B0B0B 60%)",
    text: "#F7E7B4",
    muted: "#B9A774",
    ring: "#E6C463",
    primaryBg: "linear-gradient(120deg, #A9781F 0%, #F9E08E 45%, #C4922D 100%)",
    primaryText: "#1A1405",
    buttonBg: "rgba(230,196,99,0.06)",
    buttonText: "#F7E7B4",
    buttonBorder: "rgba(230,196,99,0.5)",
    fontFamily: "var(--font-playfair)",
    headingWeight: 700,
    radius: "0.5rem",
    order: ["wa", "ig", "maps", "tiktok", "shopee"],
  },
  {
    id: "islamic",
    name: "Islamic",
    palette: "Hijau Sage + Krem",
    tier: "superpro",
    background: "#F3F0E3",
    text: "#3C4A33",
    muted: "#77836A",
    ring: "#8A9A78",
    primaryBg: "#7D8F6B",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.7)",
    buttonText: "#3C4A33",
    buttonBorder: "rgba(125,143,107,0.45)",
    fontFamily: "var(--font-playfair)",
    headingWeight: 600,
    radius: "1.25rem",
    order: ["wa", "maps", "ig", "tiktok", "shopee"],
    ornament: true,
  },
  {
    id: "wedding",
    name: "Wedding",
    palette: "Putih + Gold",
    tier: "superpro",
    background: "linear-gradient(180deg, #FFFFFF 0%, #FBF6EA 100%)",
    text: "#5A4718",
    muted: "#A08C56",
    ring: "#CBA654",
    primaryBg: "linear-gradient(120deg, #C39A3F, #E7CF8C)",
    primaryText: "#FFFFFF",
    buttonBg: "#FFFFFF",
    buttonText: "#7A6124",
    buttonBorder: "rgba(203,166,84,0.6)",
    fontFamily: "var(--font-playfair)",
    headingWeight: 500,
    radius: "9999px",
    order: ["wa", "ig", "maps", "tiktok", "shopee"],
  },
  {
    id: "luxury",
    name: "Luxury",
    palette: "Navy + Silver",
    tier: "superpro",
    background: "linear-gradient(170deg, #16264D 0%, #0B1630 100%)",
    text: "#EEF1F6",
    muted: "#A7B1C2",
    ring: "#C9D0DA",
    primaryBg: "linear-gradient(120deg, #9CA6B4 0%, #F1F4F8 50%, #A9B2BF 100%)",
    primaryText: "#0B1630",
    buttonBg: "rgba(201,208,218,0.07)",
    buttonText: "#EEF1F6",
    buttonBorder: "rgba(201,208,218,0.45)",
    fontFamily: "var(--font-grotesk)",
    headingWeight: 600,
    radius: "0.375rem",
    order: ["wa", "ig", "maps", "shopee", "tiktok"],
  },
];

export const DEFAULT_TEMPLATE = WARUNG;

export function getTemplate(id: string): CardTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? DEFAULT_TEMPLATE;
}

/** Only FREE templates can be picked without upgrading. */
export function isLocked(template: CardTemplate): boolean {
  return template.tier !== "free";
}
