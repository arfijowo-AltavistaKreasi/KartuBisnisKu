// Card templates and tier rules are data: each template carries its own colours,
// and each tier says what a card may use, so the card renderer stays a single component.

export type Tier = "free" | "pro" | "superpro";
export type PaidTier = Exclude<Tier, "free">;
export type FontId = "poppins" | "playfair" | "montserrat" | "greatvibes" | "oswald";

export const TIER_ORDER: Tier[] = ["free", "pro", "superpro"];

export interface FontInfo {
  id: FontId;
  label: string;
  hint: string;
  family: string;
  /** Script fonts are only used for the name; the rest of the card stays readable. */
  headingOnly?: boolean;
}

export const FONTS: Record<FontId, FontInfo> = {
  poppins: {
    id: "poppins",
    label: "Poppins",
    hint: "Modern",
    family: '"Poppins", system-ui, sans-serif',
  },
  playfair: {
    id: "playfair",
    label: "Playfair Display",
    hint: "Elegan",
    family: '"Playfair Display", Georgia, serif',
  },
  montserrat: {
    id: "montserrat",
    label: "Montserrat",
    hint: "Tegas",
    family: '"Montserrat", system-ui, sans-serif',
  },
  greatvibes: {
    id: "greatvibes",
    label: "Great Vibes",
    hint: "Script Mewah",
    family: '"Great Vibes", "Playfair Display", cursive',
    headingOnly: true,
  },
  oswald: {
    id: "oswald",
    label: "Oswald",
    hint: "Bold",
    family: '"Oswald", "Montserrat", sans-serif',
  },
};

export const DEFAULT_FONT: FontId = "poppins";

export interface TierRules {
  id: Tier;
  label: string;
  /** Most link buttons a card of this tier may show. */
  maxLinks: number;
  fonts: FontId[];
  customButtonColor: boolean;
  /** FREE cards must show the KartuBisnisKu footer. */
  brandFooter: boolean;
  qr: boolean;
  maxGalleryPhotos: number;
  floatingWa: boolean;
  /** Most custom buttons (own label + URL) a card of this tier may add. */
  maxCustomLinks: number;
}

export const TIER_RULES: Record<Tier, TierRules> = {
  free: {
    id: "free",
    label: "FREE",
    maxLinks: 3,
    fonts: ["poppins"],
    customButtonColor: false,
    brandFooter: true,
    qr: false,
    maxGalleryPhotos: 0,
    floatingWa: false,
    maxCustomLinks: 0,
  },
  pro: {
    id: "pro",
    label: "PRO",
    maxLinks: 5,
    fonts: ["poppins", "playfair", "montserrat"],
    customButtonColor: true,
    brandFooter: false,
    qr: false,
    maxGalleryPhotos: 0,
    floatingWa: false,
    maxCustomLinks: 2,
  },
  superpro: {
    id: "superpro",
    label: "SUPER PRO",
    maxLinks: 6,
    fonts: ["poppins", "playfair", "montserrat", "greatvibes", "oswald"],
    customButtonColor: true,
    brandFooter: false,
    qr: true,
    maxGalleryPhotos: 4,
    floatingWa: true,
    maxCustomLinks: 3,
  },
};

/** Paid plans are paid once for one year; the first FOUNDER_SLOTS activated accounts get the Founder price. */
export const FOUNDER_SLOTS = 58;
export const PLAN_DURATION = "1 Tahun";

/** Launch offer: the Founder price for the first 58 accounts, until 28 Feb 2027 23:59 WIB. */
export const PROMO58_NAME = "PROMO58";
export const PROMO58_ENDS_AT = "2027-02-28T16:59:59.000Z";
export const PROMO58_TERMS = "*Syarat & Ketentuan PROMO58 berlaku";

export interface PlanInfo {
  id: PaidTier;
  label: string;
  /** Rupiah, one payment for one year, while Founder slots remain. */
  founderPrice: number;
  /** Rupiah, one payment for one year, once Founder slots are gone. */
  normalPrice: number;
  perks: string;
}

export const PLANS: Record<PaidTier, PlanInfo> = {
  pro: {
    id: "pro",
    label: "PRO",
    founderPrice: 14_900,
    normalPrice: 29_000,
    perks: "6 template, 5 tombol link, 3 pilihan font, warna tombol bebas, tanpa watermark.",
  },
  superpro: {
    id: "superpro",
    label: "SUPER PRO",
    founderPrice: 24_900,
    normalPrice: 49_000,
    perks:
      "10 template, 6 tombol link, QR Code, galeri 4 foto, tombol WA melayang, 5 pilihan font.",
  },
};

export const FREE_PERKS = "2 template, 3 tombol link, font Poppins, ada footer KartuBisnisKu.";

export interface CardTemplate {
  id: string;
  name: string;
  palette: string;
  /** Lowest tier that may use this template. */
  tier: Tier;
  /** CSS background (colour, gradient or layered gradients) of the card. */
  background: string;
  text: string;
  muted: string;
  /** Ring around the profile photo. */
  ring: string;
  /** Colour of the business name; defaults to the ring colour. */
  accent?: string;
  /** First, highlighted button. */
  primaryBg: string;
  primaryText: string;
  primaryShadow?: string;
  /** Remaining buttons. */
  buttonBg: string;
  buttonText: string;
  buttonBorder: string;
  buttonShadow?: string;
  /** Frosted-glass buttons. */
  buttonBlur?: boolean;
  headingWeight: number;
  radius: string;
  ornament?: "botanical";
  largePhoto?: boolean;
  galleryTitle?: string;
  /** Template has a promo banner above the buttons. */
  promoBanner?: boolean;
  /** Exact gradient of the top ribbon; when empty the ribbon follows the ring colour. */
  bannerBg?: string;
}

const blob = (size: string, at: string, colour: string) =>
  `radial-gradient(${size} at ${at}, ${colour} 0%, transparent 70%)`;

const COKLAT_KREM: CardTemplate = {
  id: "coklat-krem",
  name: "Coklat Krem",
  palette: "Coklat Pastel + Krem",
  tier: "free",
  background: [
    blob("70% 38%", "0% 0%", "#DDBE9F"),
    blob("60% 34%", "100% 34%", "#EAD6BF"),
    blob("75% 40%", "15% 100%", "#CFA985"),
    "#F7EFE4",
  ].join(", "),
  text: "#4A2F1B",
  muted: "#7E624A",
  ring: "#8B5E3C",
  primaryBg: "#7A4E2D",
  primaryText: "#FFF8EF",
  buttonBg: "rgba(255,255,255,0.68)",
  buttonText: "#5A3A22",
  buttonBorder: "rgba(122,78,45,0.3)",
  headingWeight: 700,
  radius: "1rem",
};

export const TEMPLATES: CardTemplate[] = [
  COKLAT_KREM,
  {
    id: "putih-grey",
    name: "Putih Grey",
    palette: "Putih + Marmer Abu Lembut",
    tier: "free",
    background: [
      "linear-gradient(115deg, transparent 38%, rgba(150,156,168,0.20) 45%, transparent 53%)",
      "linear-gradient(68deg, transparent 56%, rgba(150,156,168,0.15) 63%, transparent 71%)",
      "linear-gradient(140deg, transparent 12%, rgba(170,175,185,0.14) 18%, transparent 25%)",
      blob("60% 40%", "92% 0%", "#E3E5EA"),
      blob("65% 45%", "0% 100%", "#DADDE3"),
      "#FAFAFA",
    ].join(", "),
    text: "#1F2328",
    muted: "#646B76",
    ring: "#9CA3AF",
    accent: "#4B5563",
    primaryBg: "#2B2F36",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.85)",
    buttonText: "#2B2F36",
    buttonBorder: "#D1D5DB",
    headingWeight: 700,
    radius: "0.875rem",
  },
  {
    id: "soft-pink-beige",
    name: "Soft Pink + Beige",
    palette: "Pink Lembut + Beige",
    tier: "pro",
    background: [
      blob("70% 40%", "100% 0%", "#F6CDD6"),
      blob("65% 36%", "0% 45%", "#F1E0CE"),
      blob("70% 38%", "90% 100%", "#F9DCE2"),
      "#FCF4EE",
    ].join(", "),
    text: "#6B3A45",
    muted: "#93686F",
    ring: "#E3A1AE",
    accent: "#B8606F",
    primaryBg: "#D98A9A",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.72)",
    buttonText: "#6B3A45",
    buttonBorder: "rgba(217,138,154,0.45)",
    headingWeight: 700,
    radius: "9999px",
  },
  {
    id: "sage-beige",
    name: "Sage + Beige",
    palette: "Hijau Sage + Beige",
    tier: "pro",
    background: [
      blob("70% 38%", "0% 0%", "#C6D1B8"),
      blob("60% 36%", "100% 50%", "#DDE3D0"),
      blob("70% 36%", "10% 100%", "#E9DFC9"),
      "#F5F0E5",
    ].join(", "),
    text: "#3C4A33",
    muted: "#6C785F",
    ring: "#8A9A78",
    accent: "#5F7150",
    primaryBg: "#7D8F6B",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.7)",
    buttonText: "#3C4A33",
    buttonBorder: "rgba(125,143,107,0.45)",
    headingWeight: 700,
    radius: "1.25rem",
  },
  {
    id: "lavender-peach",
    name: "Lavender + Peach",
    palette: "Lavender + Peach",
    tier: "pro",
    background: [
      blob("70% 40%", "0% 0%", "#DCCDF8"),
      blob("70% 40%", "100% 100%", "#FBD3C0"),
      "linear-gradient(165deg, #EFE8FC 0%, #FDEDE4 100%)",
    ].join(", "),
    text: "#4B3A6B",
    muted: "#7F6E98",
    ring: "#B79BE8",
    accent: "#8A68CC",
    primaryBg: "linear-gradient(135deg, #A98BE0, #F3A98C)",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.72)",
    buttonText: "#4B3A6B",
    buttonBorder: "rgba(169,139,224,0.45)",
    headingWeight: 700,
    radius: "9999px",
  },
  {
    id: "burgundy-gold",
    name: "Burgundy Gold",
    palette: "Maroon Tua + Gold Metalik",
    tier: "pro",
    background: "radial-gradient(120% 70% at 50% 0%, #8A1A3A 0%, #5A0C22 55%, #3D0817 100%)",
    text: "#F8E9C6",
    muted: "#D9BFA0",
    ring: "#D4AF37",
    primaryBg: "linear-gradient(120deg, #B8892B 0%, #F4DC8A 45%, #C99A2E 100%)",
    primaryText: "#3D0817",
    buttonBg: "rgba(212,175,55,0.08)",
    buttonText: "#F8E9C6",
    buttonBorder: "rgba(212,175,55,0.5)",
    headingWeight: 700,
    radius: "0.5rem",
  },
  {
    id: "dark-neon-glass",
    name: "Dark Neon Glass",
    palette: "Hitam + Kaca + Neon Teal",
    tier: "superpro",
    background: [
      blob("55% 32%", "12% 8%", "rgba(20,220,200,0.38)"),
      blob("50% 30%", "95% 55%", "rgba(0,160,255,0.24)"),
      blob("60% 30%", "20% 100%", "rgba(20,220,200,0.2)"),
      "#05080A",
    ].join(", "),
    text: "#E8FFFB",
    muted: "#93BDB7",
    ring: "#2FE6D0",
    primaryBg: "#2FE6D0",
    primaryText: "#03110F",
    primaryShadow: "0 0 22px rgba(47,230,208,0.55)",
    buttonBg: "rgba(255,255,255,0.07)",
    buttonText: "#E8FFFB",
    buttonBorder: "rgba(47,230,208,0.42)",
    buttonShadow: "0 0 14px rgba(47,230,208,0.16)",
    buttonBlur: true,
    headingWeight: 700,
    radius: "1rem",
  },
  {
    id: "black-gold-vip",
    name: "Black Gold VIP",
    palette: "Hitam + Gold",
    tier: "superpro",
    background: "radial-gradient(120% 60% at 50% 0%, #2E2510 0%, #0B0B0B 62%)",
    text: "#F7E7B4",
    muted: "#B9A774",
    ring: "#E6C463",
    primaryBg: "linear-gradient(120deg, #A9781F 0%, #F9E08E 45%, #C4922D 100%)",
    primaryText: "#1A1405",
    buttonBg: "rgba(230,196,99,0.06)",
    buttonText: "#F7E7B4",
    buttonBorder: "rgba(230,196,99,0.5)",
    headingWeight: 700,
    radius: "0.5rem",
    largePhoto: true,
    galleryTitle: "Galeri",
  },
  {
    id: "emerald-luxury",
    name: "Emerald Luxury",
    palette: "Hijau Emerald + Krem + Gold",
    tier: "superpro",
    background: "linear-gradient(175deg, #0F5440 0%, #0A3A2C 100%)",
    text: "#F5EEDC",
    muted: "#BFD2C4",
    ring: "#D4AF37",
    primaryBg: "#F5EEDC",
    primaryText: "#0E4D3A",
    buttonBg: "rgba(245,238,220,0.08)",
    buttonText: "#F5EEDC",
    buttonBorder: "rgba(212,175,55,0.5)",
    headingWeight: 600,
    radius: "0.75rem",
    ornament: "botanical",
  },
  {
    id: "kuliner-bold-orange",
    name: "Kuliner Bold Orange",
    palette: "Orange + Krem",
    tier: "superpro",
    background:
      "radial-gradient(150% 120px at 50% 0%, #F2640C 0%, #F2640C 99%, transparent 100%), #FFF3E0",
    text: "#4A2100",
    muted: "#85562F",
    ring: "#FFFFFF",
    accent: "#D9520A",
    primaryBg: "#F2640C",
    primaryText: "#FFFFFF",
    buttonBg: "#FFFFFF",
    buttonText: "#4A2100",
    buttonBorder: "rgba(242,100,12,0.35)",
    headingWeight: 800,
    radius: "1rem",
    galleryTitle: "Katalog Produk",
    promoBanner: true,
  },
];

export const DEFAULT_TEMPLATE = COKLAT_KREM;

export function getTemplate(id: string): CardTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? DEFAULT_TEMPLATE;
}

/** A tier includes everything of the tiers below it. */
export function tierAllows(tier: Tier, required: Tier): boolean {
  return TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(required);
}

export function templatesFor(tier: Tier): CardTemplate[] {
  return TEMPLATES.filter((t) => tierAllows(tier, t.tier));
}

// ---- Template Kreasiku (AI): one SUPER PRO theme per card, stored in the card data ----

/** Template id of the AI-made theme. It is not in TEMPLATES: its colours come from the card. */
export const CUSTOM_AI_TEMPLATE_ID = "custom_ai";

export const BUTTON_RADII = ["rounded-full", "rounded-2xl", "rounded-lg"] as const;
export type ButtonRadius = (typeof BUTTON_RADII)[number];

/** Colours the AI returns for the card; validated before it is stored or rendered. */
export interface CustomTheme {
  themeName: string;
  cardBg: string;
  bannerBg: string;
  textPrimary: string;
  textSecondary: string;
  buttonBg: string;
  buttonText: string;
  buttonRadius: ButtonRadius;
  fontFamily: FontId;
}

export const EMPTY_CUSTOM_THEME: CustomTheme = {
  themeName: "Kreasiku",
  cardBg: "#F7F7F5",
  bannerBg: "linear-gradient(120deg, #D1FAE5 0%, #F0FDF4 60%, #ECFDF5 100%)",
  textPrimary: "#18181B",
  textSecondary: "#52525B",
  buttonBg: "#047857",
  buttonText: "#FFFFFF",
  buttonRadius: "rounded-2xl",
  fontFamily: "poppins",
};

const HEX_COLOUR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Only a hex colour or a plain linear-gradient is accepted: no url(), quotes or semicolons,
 * so a theme value can never inject more CSS than a background colour.
 */
export function isSafeThemeColor(value: string): boolean {
  const colour = value.trim();
  if (HEX_COLOUR.test(colour)) return true;
  if (!colour.toLowerCase().startsWith("linear-gradient(")) return false;
  if (colour.length > 180) return false;
  return /^linear-gradient\([0-9a-zA-Z#%.,()\s-]+\)$/.test(colour);
}

/** Keeps a stored or generated theme inside the safe values; bad fields fall back to the default. */
export function normalizeCustomTheme(input: Partial<CustomTheme> | undefined): CustomTheme {
  const theme = input ?? {};
  const colour = (value: unknown, fallback: string): string =>
    typeof value === "string" && isSafeThemeColor(value) ? value.trim() : fallback;
  const radius = BUTTON_RADII.find((value) => value === theme.buttonRadius);
  return {
    themeName:
      typeof theme.themeName === "string" && theme.themeName.trim()
        ? theme.themeName.trim().slice(0, 30)
        : EMPTY_CUSTOM_THEME.themeName,
    cardBg: colour(theme.cardBg, EMPTY_CUSTOM_THEME.cardBg),
    bannerBg: colour(theme.bannerBg, EMPTY_CUSTOM_THEME.bannerBg),
    textPrimary: colour(theme.textPrimary, EMPTY_CUSTOM_THEME.textPrimary),
    textSecondary: colour(theme.textSecondary, EMPTY_CUSTOM_THEME.textSecondary),
    buttonBg: colour(theme.buttonBg, EMPTY_CUSTOM_THEME.buttonBg),
    buttonText: colour(theme.buttonText, EMPTY_CUSTOM_THEME.buttonText),
    buttonRadius: radius ?? EMPTY_CUSTOM_THEME.buttonRadius,
    fontFamily: theme.fontFamily && theme.fontFamily in FONTS ? theme.fontFamily : "poppins",
  };
}

const RADIUS_CSS: Record<ButtonRadius, string> = {
  "rounded-full": "9999px",
  "rounded-2xl": "1rem",
  "rounded-lg": "0.5rem",
};

/** Renders a custom theme through the same template fields as the built-in templates. */
export function templateFromTheme(theme: CustomTheme): CardTemplate {
  return {
    id: CUSTOM_AI_TEMPLATE_ID,
    name: theme.themeName,
    palette: "Template Kreasiku",
    tier: "superpro",
    background: theme.cardBg,
    bannerBg: theme.bannerBg,
    text: theme.textPrimary,
    muted: theme.textSecondary,
    ring: theme.buttonBg,
    accent: theme.textPrimary,
    primaryBg: theme.buttonBg,
    primaryText: theme.buttonText,
    buttonBg: theme.buttonBg,
    buttonText: theme.buttonText,
    buttonBorder: theme.buttonBg,
    headingWeight: 700,
    radius: RADIUS_CSS[theme.buttonRadius],
  };
}
