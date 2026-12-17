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
  /** Most link buttons a card of this tier may show, custom buttons included. */
  maxLinks: number;
  /** Most fixed link buttons (one per type) a card of this tier may show. */
  maxFixedLinks: number;
  fonts: FontId[];
  customButtonColor: boolean;
  /** FREE cards must show the KartuBisnisKu footer. */
  brandFooter: boolean;
  qr: boolean;
  maxGalleryPhotos: number;
  /** Aspect ratio of each gallery photo (width / height); 1 for square. */
  galleryAspectRatio: number;
  floatingWa: boolean;
  /** Most custom buttons (own label + URL) a card of this tier may add. */
  maxCustomLinks: number;
}

export const TIER_RULES: Record<Tier, TierRules> = {
  free: {
    id: "free",
    label: "FREE",
    maxLinks: 3,
    maxFixedLinks: 3,
    fonts: ["poppins"],
    customButtonColor: false,
    brandFooter: true,
    qr: false,
    maxGalleryPhotos: 1,
    galleryAspectRatio: 1,
    floatingWa: false,
    maxCustomLinks: 0,
  },
  pro: {
    id: "pro",
    label: "PRO",
    maxLinks: 5,
    maxFixedLinks: 3,
    fonts: ["poppins", "playfair", "montserrat"],
    customButtonColor: true,
    brandFooter: false,
    qr: false,
    maxGalleryPhotos: 3,
    galleryAspectRatio: 1,
    floatingWa: false,
    maxCustomLinks: 2,
  },
  superpro: {
    id: "superpro",
    label: "SUPER PRO",
    maxLinks: 10,
    maxFixedLinks: 8,
    fonts: ["poppins", "playfair", "montserrat", "greatvibes", "oswald"],
    customButtonColor: true,
    brandFooter: false,
    qr: true,
    maxGalleryPhotos: 6,
    galleryAspectRatio: 1,
    floatingWa: false,
    maxCustomLinks: 2,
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
    perks:
      "• 9 Template Background • 3 Tombol Link Reguler • 2 Tombol Bebas Isi Link Apa Saja • 3 Font Pilihan • 3 Foto Galeri • Tanpa Watermark KartuBisnisKu",
  },
  superpro: {
    id: "superpro",
    label: "SUPER PRO",
    founderPrice: 24_900,
    normalPrice: 49_000,
    perks:
      "• 29 Template Background • 8 Tombol Link Reguler • 2 Tombol Bebas Isi Link Apa Saja • 5 Font Pilihan • 6 Foto Galeri • QR Code Khusus yang Bisa Diubah Isinya Kapan Saja • Tanpa Watermark KartuBisnisKu",
  },
};

export const FREE_PERKS =
  "• 3 Template Background • 3 Tombol Link Reguler • 1 Font • 1 Foto Galeri • Watermark KartuBisnisKu";

export interface CardTemplate {
  id: string;
  name: string;
  palette: string;
  /** Lowest tier that may use this template. */
  tier: Tier;
  /** CSS background (colour, gradient or layered gradients) of the card. */
  background: string;
  /** Template image used as the card background: at 20% opacity, or full colour when photoCard is set. */
  backgroundImage?: string;
  /** Small WebP copy of the background image for template tiles and compact previews. */
  backgroundImageThumb?: string;
  /** Scrim over the photo background so text, buttons, gallery and QR stay readable. */
  overlay?: string;
  /** Full-colour photo background with a soft, very transparent reading panel behind the content. */
  photoCard?: boolean;
  /** "contain" shows the whole photo (zoomed out) over a blurred copy; "cover" crops it to fill the card. */
  photoFit?: "cover" | "contain";
  /** Colours of the reading panel behind the content (photoCard templates). */
  panel?: { bg: string; border: string; shadow?: string };
  /** Soft local glow behind the role and description text, so small text stays clear over the photo. */
  textGlow?: string;
  /** Outline around the business name. */
  accentStroke?: { color: string; width: number };
  /** Soft halo or shadow under the business name. */
  accentShadow?: string;
  /** Border colour of the first, highlighted button; falls back to buttonBorder. */
  primaryBorder?: string;
  /** Colours of the hours pill; follows buttonBorder and text when absent. */
  hoursStyle?: { bg: string; border: string; text: string };
  /** Background of the "Tentang" block on the public page (photoCard templates). */
  aboutBg?: string;
  /** Border colour of the "Tentang" block; follows buttonBorder when absent. */
  aboutBorder?: string;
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
  /** Border width of every button, in pixels; 1 when absent. */
  buttonBorderWidth?: number;
  /** Frosted-glass buttons. */
  buttonBlur?: boolean;
  headingWeight: number;
  /** Font of the business name; the rest of the card keeps the user's font. */
  headingFont?: FontId;
  /** Business name in capitals with wide letter spacing. */
  headingCaps?: boolean;
  /** Colour of the business name; follows the card text when absent. */
  headingColor?: string;
  /** Card starts at the top: no gradient ribbon behind the photo. */
  hideBanner?: boolean;
  /** Gallery photos as one wide 3:1 picture instead of a 2-column square grid. */
  wideGallery?: boolean;
  /** Two rings around the profile photo. */
  doubleRing?: boolean;
  /** Glow around the profile photo ring. */
  photoGlow?: string;
  /** Photo frame shape; a circle when absent. */
  photoShape?: "squircle" | "scallop" | "pixel";
  /** Colour of the role line when it differs from the muted text. */
  roleColor?: string;
  /** Role shown inside a small bordered pill. */
  rolePill?: boolean;
  /** Background of the role pill. */
  rolePillBg?: string;
  /** Frosted panel around all card contents. */
  cardFrame?: boolean;
  /** Brand colours for the link icons. */
  buttonIconColor?: boolean;
  /** Chevron at the right of every button. */
  buttonChevron?: boolean;
  /** Colours that cycle over the buttons. */
  buttonPalette?: string[];
  /** Gradient used as the fill of the business name. */
  headingGradient?: string;
  /** Outline around the business name. */
  headingStroke?: { color: string; width: number };
  /** Soft shadow under the business name. */
  headingShadow?: string;
  /** Small label above the photo, e.g. LINK-IN-BIO. */
  topLabel?: string;
  /** Font family only this template uses, e.g. a pixel font; overrides headingFont. */
  headingFamily?: string;
  /** Body font only this template uses; the user's font choice stays for other templates. */
  bodyFamily?: string;
  /** QR block: code beside the text (default) or stacked and centred. */
  qrLayout?: "row" | "stack";
  /** Title of the QR block; "Scan QR Saya" when absent. */
  qrTitle?: string;
  /** Colours of the QR block; white with a dark button when absent. */
  qrPanel?: {
    bg: string;
    text: string;
    buttonBg: string;
    buttonText: string;
    border?: string;
    shadow?: string;
  };
  radius: string;
  ornament?:
    | "botanical"
    | "kawaii"
    | "pixel"
    | "leaf"
    | "chrome"
    | "clay"
    | "circuit"
    | "neon-grid"
    | "gold";
  largePhoto?: boolean;
  galleryTitle?: string;
  /** Template has a promo banner above the buttons. */
  promoBanner?: boolean;
  /** Exact gradient of the top ribbon; when empty the ribbon follows the ring colour. */
  bannerBg?: string;
  /** Extra CSS classes applied to the card root, e.g. texture layers. */
  className?: string;
}

const MINIMALIST_MATTE: CardTemplate = {
  id: "minimalist-matte",
  name: "Minimalist Matte",
  palette: "Krem Matte + Hitam + Serif",
  tier: "free",
  className: "card-template-free template-free-matte",
  background: "#F4EEE6",
  text: "#1A1A1A",
  muted: "#4B4B4B",
  ring: "#C6B49B",
  accent: "#1A1A1A",
  primaryBg: "#FFFFFF",
  primaryText: "#1A1A1A",
  buttonBg: "#FFFFFF",
  buttonText: "#1A1A1A",
  buttonBorder: "#D6C9B6",
  headingColor: "#1A1A1A",
  headingFont: "playfair",
  headingCaps: true,
  hideBanner: true,
  wideGallery: true,
  headingWeight: 500,
  radius: "0.75rem",
};

const BRUTALIST_BOLD: CardTemplate = {
  id: "brutalist-bold",
  name: "Brutalist Bold",
  palette: "Hitam + Kuning + Bentuk Geometris",
  tier: "free",
  className: "card-template-free template-free-brutalist",
  background: "#0B0B0B",
  text: "#FFFFFF",
  muted: "#BDBDBD",
  ring: "#FFD400",
  accent: "#FFD400",
  primaryBg: "#FFD400",
  primaryText: "#0B0B0B",
  primaryShadow: "5px 5px 0 0 #FFFFFF",
  buttonBg: "#141414",
  buttonText: "#FFD400",
  buttonBorder: "#FFD400",
  buttonShadow: "5px 5px 0 0 #FFD400",
  buttonBorderWidth: 3,
  headingColor: "#FFD400",
  headingFont: "oswald",
  headingCaps: true,
  hideBanner: true,
  wideGallery: true,
  doubleRing: true,
  headingWeight: 700,
  radius: "0.25rem",
};

const DARK_MODE_CARBON: CardTemplate = {
  id: "dark-mode-carbon",
  name: "Dark Mode Carbon",
  palette: "Abu Gelap + Tekstur Carbon",
  tier: "free",
  className: "card-template-free template-free-carbon",
  background: "#141414",
  text: "#F5F5F5",
  muted: "#A1A1A1",
  ring: "#4A4A50",
  accent: "#FFFFFF",
  primaryBg: "#2C2C31",
  primaryText: "#FFFFFF",
  primaryShadow: "0 4px 14px rgba(0,0,0,0.45)",
  buttonBg: "#242428",
  buttonText: "#F5F5F5",
  buttonBorder: "#45454C",
  headingColor: "#FFFFFF",
  headingFont: "montserrat",
  headingCaps: true,
  hideBanner: true,
  wideGallery: true,
  headingWeight: 800,
  radius: "0.75rem",
};

export const TEMPLATES: CardTemplate[] = [
  MINIMALIST_MATTE,
  BRUTALIST_BOLD,
  DARK_MODE_CARBON,
  {
    id: "aurora-gradient",
    name: "Aurora Gradient",
    palette: "Aurora Ungu + Hijau Neon",
    tier: "pro",
    className: "card-template-pro template-pro-aurora",
    background: [
      "radial-gradient(65% 32% at 50% 0%, rgba(168,85,247,0.55) 0%, transparent 72%)",
      "radial-gradient(55% 26% at 92% 42%, rgba(56,189,248,0.32) 0%, transparent 72%)",
      "radial-gradient(60% 28% at 6% 62%, rgba(139,92,246,0.45) 0%, transparent 72%)",
      "radial-gradient(70% 34% at 50% 102%, rgba(45,212,191,0.5) 0%, transparent 72%)",
      "linear-gradient(165deg, #2A1650 0%, #1A1140 46%, #06182A 100%)",
    ].join(", "),
    text: "#FFFFFF",
    muted: "#D9D2F5",
    ring: "#8BE9E0",
    photoGlow: "0 0 0 4px rgba(139,233,224,0.9), 0 0 26px 8px rgba(64,224,208,0.55)",
    accent: "#7FE7D8",
    roleColor: "#3EE0B5",
    primaryBg: "linear-gradient(135deg, #2ED3B0, #46EBBD)",
    primaryText: "#04231C",
    buttonBg: "rgba(255,255,255,0.10)",
    buttonText: "#FFFFFF",
    buttonBorder: "rgba(255,255,255,0.45)",
    buttonBlur: true,
    headingColor: "#FFFFFF",
    headingFont: "montserrat",
    headingCaps: true,
    hideBanner: true,
    wideGallery: true,
    headingWeight: 800,
    radius: "9999px",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#0B1B2A",
      buttonBg: "#2ED3B0",
      buttonText: "#04231C",
    },
  },
  {
    id: "glassmorphism",
    name: "Glassmorphism",
    palette: "Kaca Biru Muda",
    tier: "pro",
    className: "card-template-pro template-pro-glass",
    background: [
      "radial-gradient(70% 40% at 8% 6%, rgba(255,255,255,0.55) 0%, transparent 70%)",
      "radial-gradient(60% 34% at 92% 26%, rgba(150,196,226,0.85) 0%, transparent 70%)",
      "radial-gradient(70% 40% at 50% 104%, rgba(120,170,205,0.9) 0%, transparent 70%)",
      "linear-gradient(160deg, #86B3D2 0%, #5E95BC 100%)",
    ].join(", "),
    text: "#16374E",
    muted: "rgba(22,55,78,0.8)",
    ring: "rgba(255,255,255,0.9)",
    accent: "#0F2C40",
    headingColor: "#16374E",
    roleColor: "rgba(22,55,78,0.9)",
    cardFrame: true,
    primaryBg: "rgba(255,255,255,0.65)",
    primaryText: "#1F3F55",
    buttonBg: "rgba(255,255,255,0.55)",
    buttonText: "#25455C",
    buttonBorder: "rgba(255,255,255,0.95)",
    buttonBlur: true,
    buttonIconColor: true,
    buttonChevron: true,
    headingFont: "poppins",
    hideBanner: true,
    wideGallery: true,
    headingWeight: 700,
    radius: "9999px",
    qrPanel: {
      bg: "rgba(255,255,255,0.6)",
      text: "#1F3F55",
      buttonBg: "rgba(255,255,255,0.9)",
      buttonText: "#1F3F55",
    },
  },
  {
    id: "holographic-foil",
    name: "Holographic Foil",
    palette: "Holografik Pastel",
    tier: "pro",
    className: "card-template-pro template-pro-holo",
    background: [
      "radial-gradient(60% 30% at 20% 0%, rgba(255,255,255,0.55) 0%, transparent 70%)",
      "conic-gradient(from 210deg at 50% 40%, #F3B6DE, #A7B6FF, #8FE7D5, #F3D488, #CCA6F5, #F3B6DE)",
    ].join(", "),
    text: "#2E2450",
    muted: "rgba(46,36,80,0.78)",
    ring: "#F0E6FF",
    doubleRing: true,
    photoGlow: "0 0 0 3px rgba(255,255,255,0.85), 0 0 24px 6px rgba(150,120,220,0.55)",
    accent: "#2E2450",
    roleColor: "rgba(46,36,80,0.85)",
    headingGradient: "linear-gradient(90deg, #7C5CFF 0%, #20C9C0 34%, #E8B93B 66%, #F06BA8 100%)",
    topLabel: "LINK-IN-BIO",
    primaryBg: "rgba(255,255,255,0.55)",
    primaryText: "#2E2450",
    buttonBg: "rgba(255,255,255,0.42)",
    buttonText: "#2E2450",
    buttonBorder: "rgba(255,255,255,0.85)",
    buttonBlur: true,
    headingFont: "oswald",
    headingCaps: true,
    hideBanner: true,
    wideGallery: true,
    headingWeight: 700,
    radius: "0.85rem",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#241A38",
      buttonBg: "linear-gradient(90deg, #C9D4FF, #F7C9E6)",
      buttonText: "#241A38",
    },
  },
  {
    id: "neo-brutalism-pastel",
    name: "Neo Brutalism Pastel",
    palette: "Pastel + Garis Hitam",
    tier: "pro",
    className: "card-template-pro template-pro-memphis",
    background: "linear-gradient(135deg, #FFD6E4 0%, #CDE8FB 48%, #E3D4F7 100%)",
    text: "#111111",
    muted: "#2B2B2B",
    ring: "#FFFFFF",
    accent: "#111111",
    photoGlow: "0 0 0 5px #111111, 0 0 0 10px #FFD6E4",
    headingColor: "#FFFFFF",
    headingStroke: { color: "#111111", width: 6 },
    headingShadow: "5px 6px 0 #111111",
    rolePill: true,
    rolePillBg: "#FFE9A3",
    buttonPalette: ["#B7E8B0", "#FFC4D6", "#A9DAF5", "#C9B8F0", "#FFE9A3", "#FFD6E4"],
    primaryBg: "#B7E8B0",
    primaryText: "#111111",
    buttonBg: "#FFC4D6",
    buttonText: "#111111",
    buttonBorder: "#111111",
    buttonShadow: "4px 4px 0 #111111",
    buttonBorderWidth: 3,
    headingFont: "montserrat",
    headingCaps: true,
    hideBanner: true,
    wideGallery: true,
    headingWeight: 800,
    radius: "1rem",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#111111",
      buttonBg: "#A9DAF5",
      buttonText: "#111111",
    },
  },
  {
    id: "grainy-noise-texture",
    name: "Grainy Noise Texture",
    palette: "Navy Bertekstur",
    tier: "pro",
    className: "card-template-pro template-pro-grain",
    background: [
      "radial-gradient(80% 45% at 50% 0%, rgba(58,88,130,0.55) 0%, transparent 72%)",
      "radial-gradient(70% 40% at 85% 100%, rgba(30,52,84,0.7) 0%, transparent 70%)",
      "linear-gradient(180deg, #14243A 0%, #0B1728 55%, #071120 100%)",
    ].join(", "),
    text: "#E8EFF8",
    muted: "#B3C4D8",
    ring: "#E8EFF8",
    photoShape: "squircle",
    photoGlow: "0 0 0 3px rgba(232,239,248,0.85), 0 0 22px 6px rgba(120,160,210,0.35)",
    accent: "#FFFFFF",
    headingColor: "#FFFFFF",
    roleColor: "#93A9C6",
    topLabel: "• kartubisnisku.id •",
    primaryBg: "rgba(255,255,255,0.06)",
    primaryText: "#E8EFF8",
    buttonBg: "rgba(255,255,255,0.04)",
    buttonText: "#E8EFF8",
    buttonBorder: "rgba(196,214,236,0.38)",
    buttonBorderWidth: 1,
    headingFont: "montserrat",
    headingCaps: true,
    hideBanner: true,
    wideGallery: true,
    headingWeight: 800,
    radius: "0.5rem",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#0B1728",
      buttonBg: "#C8D8EC",
      buttonText: "#0B1728",
    },
  },
  {
    id: "soft-monochrome",
    name: "Soft Monochrome",
    palette: "Satin Abu Netral",
    tier: "pro",
    className: "card-template-pro template-pro-satin",
    background: [
      "linear-gradient(115deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.05) 26%, rgba(255,255,255,0.45) 52%, rgba(0,0,0,0.05) 76%, rgba(255,255,255,0.5) 100%)",
      "linear-gradient(165deg, #DDDDDD 0%, #BDBDBD 52%, #E4E4E4 100%)",
    ].join(", "),
    text: "#2E2E2E",
    muted: "#5C5C5C",
    ring: "rgba(255,255,255,0.95)",
    photoGlow: "0 0 0 4px rgba(255,255,255,0.9), 0 8px 22px rgba(0,0,0,0.12)",
    accent: "#3A3A3A",
    headingColor: "#2E2E2E",
    roleColor: "#6B6B6B",
    primaryBg: "rgba(255,255,255,0.42)",
    primaryText: "#2E2E2E",
    buttonBg: "rgba(255,255,255,0.34)",
    buttonText: "#2E2E2E",
    buttonBorder: "rgba(120,120,120,0.35)",
    headingFont: "poppins",
    headingCaps: true,
    hideBanner: true,
    wideGallery: true,
    headingWeight: 500,
    radius: "0.75rem",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#2E2E2E",
      buttonBg: "#E2E2E2",
      buttonText: "#2E2E2E",
    },
  },
  {
    id: "pastel-kawaii",
    name: "Pastel Kawaii",
    palette: "Pink Pastel + Ornamen Lucu",
    tier: "superpro",
    className: "card-template-superpro template-super-kawaii",
    background: [
      "radial-gradient(70% 34% at 50% 0%, rgba(255,255,255,0.85) 0%, transparent 70%)",
      "radial-gradient(60% 30% at 8% 40%, rgba(255,214,228,0.9) 0%, transparent 70%)",
      "linear-gradient(180deg, #FFE7EF 0%, #FFD9E6 55%, #FFC9DC 100%)",
    ].join(", "),
    text: "#5A2A3A",
    muted: "#8A5A6A",
    ring: "#FFFFFF",
    photoShape: "scallop",
    photoGlow: "0 0 0 6px #FFFFFF, 0 0 0 10px #F7A8C4, 0 8px 20px rgba(194,24,91,0.18)",
    accent: "#C2185B",
    headingColor: "#B03A5B",
    roleColor: "#8A5A6A",
    topLabel: "LINK IN BIO",
    primaryBg: "#F7A8C4",
    primaryText: "#4A1F2E",
    buttonBg: "#FBD3E0",
    buttonText: "#5A2A3A",
    buttonBorder: "#7A3B52",
    buttonBorderWidth: 2,
    buttonShadow: "0 3px 0 #7A3B52",
    buttonIconColor: true,
    headingFont: "poppins",
    hideBanner: true,
    headingWeight: 800,
    radius: "9999px",
    ornament: "kawaii",
    qrLayout: "stack",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#5A2A3A",
      buttonBg: "#F7A8C4",
      buttonText: "#4A1F2E",
    },
  },
  {
    id: "cyber-neon-blue",
    name: "Cyber Neon Blue",
    palette: "Biru Gelap + Sirkuit + Neon",
    tier: "superpro",
    className: "card-template-superpro template-super-cyber",
    background: [
      "radial-gradient(60% 30% at 50% 0%, rgba(56,189,248,0.28) 0%, transparent 70%)",
      "radial-gradient(50% 26% at 92% 60%, rgba(14,165,233,0.22) 0%, transparent 70%)",
      "linear-gradient(180deg, #040B18 0%, #071A33 55%, #030814 100%)",
    ].join(", "),
    text: "#E6F4FF",
    muted: "#8FB6D9",
    ring: "#38BDF8",
    photoGlow: "0 0 0 3px #38BDF8, 0 0 26px 8px rgba(56,189,248,0.55)",
    accent: "#7DD3FC",
    headingColor: "#7DD3FC",
    headingShadow: "0 0 18px rgba(56,189,248,0.85)",
    roleColor: "#38BDF8",
    primaryBg: "linear-gradient(135deg, #0EA5E9, #38BDF8)",
    primaryText: "#04121F",
    buttonBg: "rgba(8,30,56,0.72)",
    buttonText: "#E6F4FF",
    buttonBorder: "rgba(56,189,248,0.65)",
    buttonShadow: "0 0 14px rgba(56,189,248,0.25)",
    buttonBlur: true,
    buttonIconColor: true,
    headingFont: "montserrat",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 800,
    radius: "0.6rem",
    ornament: "circuit",
    qrTitle: "SCAN ME",
    qrPanel: {
      bg: "#061426",
      text: "#CFE9FF",
      buttonBg: "#0EA5E9",
      buttonText: "#04121F",
    },
  },
  {
    id: "marble-liquid",
    name: "Marble Liquid",
    palette: "Marmer Biru + Oranye",
    tier: "superpro",
    className: "card-template-superpro template-super-marble",
    background: [
      "radial-gradient(55% 30% at 12% 8%, rgba(120,200,210,0.85) 0%, transparent 70%)",
      "radial-gradient(50% 28% at 88% 30%, rgba(230,150,80,0.75) 0%, transparent 70%)",
      "radial-gradient(60% 32% at 20% 92%, rgba(40,120,140,0.85) 0%, transparent 70%)",
      "linear-gradient(160deg, #2C7C8A 0%, #1B5A66 48%, #B96A32 100%)",
    ].join(", "),
    text: "#FFFFFF",
    muted: "rgba(255,255,255,0.82)",
    ring: "rgba(255,255,255,0.9)",
    photoGlow: "0 0 0 4px rgba(255,255,255,0.9), 0 10px 24px rgba(0,0,0,0.28)",
    accent: "#FFFFFF",
    headingColor: "#FFFFFF",
    headingShadow: "0 2px 12px rgba(0,0,0,0.35)",
    roleColor: "rgba(255,255,255,0.88)",
    primaryBg: "rgba(255,255,255,0.28)",
    primaryText: "#FFFFFF",
    buttonBg: "rgba(255,255,255,0.18)",
    buttonText: "#FFFFFF",
    buttonBorder: "rgba(255,255,255,0.55)",
    buttonBlur: true,
    buttonIconColor: true,
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "9999px",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#1F3A3F",
      buttonBg: "linear-gradient(135deg, #2A7F8C, #C97B3C)",
      buttonText: "#FFFFFF",
    },
  },
  {
    id: "pixel-art",
    name: "Pixel Art",
    palette: "Teal + Pink Pixel",
    tier: "superpro",
    className: "card-template-superpro template-super-pixel",
    background: "#0F7A73",
    text: "#FFFFFF",
    muted: "#CFF7F3",
    ring: "#FF7BA9",
    photoShape: "pixel",
    photoGlow: "0 0 0 4px #0B3B3A, 0 0 0 8px #FF7BA9",
    accent: "#FF7BA9",
    headingColor: "#FFFFFF",
    headingStroke: { color: "#0B3B3A", width: 2 },
    headingShadow: "3px 3px 0 #0B3B3A",
    headingFamily: '"Press Start 2P", "Montserrat", monospace',
    roleColor: "#CFF7F3",
    primaryBg: "#FF7BA9",
    primaryText: "#0B3B3A",
    buttonBg: "#0F7A73",
    buttonText: "#FFFFFF",
    buttonBorder: "#0B3B3A",
    buttonBorderWidth: 3,
    buttonShadow: "4px 4px 0 #0B3B3A",
    buttonIconColor: true,
    headingCaps: true,
    hideBanner: true,
    headingWeight: 400,
    radius: "0.25rem",
    ornament: "pixel",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#0B3B3A",
      buttonBg: "#0F7A73",
      buttonText: "#FFFFFF",
    },
  },
  {
    id: "gold-marble",
    name: "Gold Marble",
    palette: "Marmer Putih + Emas",
    tier: "superpro",
    className: "card-template-superpro template-super-gold",
    background: [
      "radial-gradient(60% 30% at 20% 0%, rgba(255,255,255,0.9) 0%, transparent 70%)",
      "linear-gradient(160deg, #FBF7EE 0%, #F1E9D8 55%, #E8DCC4 100%)",
    ].join(", "),
    text: "#3A2E1A",
    muted: "#7A6A4A",
    ring: "#C9A227",
    photoGlow: "0 0 0 3px #C9A227, 0 0 0 7px rgba(201,162,39,0.35)",
    accent: "#9A6B0F",
    headingGradient: "linear-gradient(180deg, #F3D98B 0%, #B8860B 45%, #F7E7A8 70%, #9A6B0F 100%)",
    roleColor: "#8A7440",
    primaryBg: "linear-gradient(135deg, #F7E7A8, #C9A227)",
    primaryText: "#2A1F08",
    buttonBg: "rgba(255,255,255,0.72)",
    buttonText: "#3A2E1A",
    buttonBorder: "rgba(201,162,39,0.65)",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "9999px",
    ornament: "gold",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3A2E1A",
      buttonBg: "linear-gradient(135deg, #F3D98B, #B8860B)",
      buttonText: "#2A1F08",
    },
  },
  {
    id: "botanical-leaf",
    name: "Botanical Leaf",
    palette: "Krem + Daun Hijau",
    tier: "superpro",
    className: "card-template-superpro template-super-leaf",
    background: [
      "radial-gradient(60% 30% at 50% 0%, rgba(255,255,255,0.85) 0%, transparent 70%)",
      "linear-gradient(180deg, #F8F4E9 0%, #F2ECDC 100%)",
    ].join(", "),
    text: "#2F3A2A",
    muted: "#5E6B52",
    ring: "#FFFFFF",
    photoGlow: "0 0 0 3px #FFFFFF, 0 0 0 6px #A9B89A",
    accent: "#4A5E3A",
    headingColor: "#2F3A2A",
    roleColor: "#5E6B52",
    primaryBg: "#E7EEDD",
    primaryText: "#2F3A2A",
    buttonBg: "#FBF8EF",
    buttonText: "#2F3A2A",
    buttonBorder: "rgba(90,110,80,0.28)",
    buttonIconColor: true,
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 600,
    radius: "0.6rem",
    ornament: "leaf",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#2F3A2A",
      buttonBg: "#DCE7CE",
      buttonText: "#2F3A2A",
    },
  },
  {
    id: "cyberpunk-neon",
    name: "Cyberpunk Neon",
    palette: "Ungu Neon + Pink",
    tier: "superpro",
    className: "card-template-superpro template-super-cyberpunk",
    background: [
      "radial-gradient(55% 28% at 50% 0%, rgba(168,85,247,0.4) 0%, transparent 70%)",
      "radial-gradient(50% 26% at 90% 70%, rgba(236,72,153,0.3) 0%, transparent 70%)",
      "linear-gradient(180deg, #12061F 0%, #1B0A33 55%, #08030F 100%)",
    ].join(", "),
    text: "#F5E9FF",
    muted: "#C4A6E8",
    ring: "#D946EF",
    photoGlow: "0 0 0 3px #D946EF, 0 0 26px 8px rgba(217,70,239,0.55)",
    accent: "#F0ABFC",
    headingGradient: "linear-gradient(90deg, #F472B6, #C084FC, #22D3EE)",
    headingShadow: "0 0 22px rgba(192,132,252,0.6)",
    roleColor: "#E9D5FF",
    primaryBg: "rgba(88,28,135,0.55)",
    primaryText: "#F5E9FF",
    buttonBg: "rgba(30,10,60,0.6)",
    buttonText: "#F5E9FF",
    buttonBorder: "rgba(217,70,239,0.75)",
    buttonShadow: "0 0 16px rgba(217,70,239,0.35)",
    buttonBlur: true,
    buttonIconColor: true,
    headingFont: "oswald",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.5rem",
    ornament: "neon-grid",
    qrLayout: "stack",
    qrTitle: "SCAN QR CODE",
    qrPanel: {
      bg: "#12061F",
      text: "#E9D5FF",
      buttonBg: "linear-gradient(135deg, #A855F7, #EC4899)",
      buttonText: "#FFFFFF",
    },
  },
  {
    id: "clay-3d-pastel",
    name: "Clay 3D Pastel",
    palette: "Pastel 3D + Awan Clay",
    tier: "superpro",
    className: "card-template-superpro template-super-clay",
    background: [
      "radial-gradient(60% 30% at 50% 0%, rgba(255,255,255,0.55) 0%, transparent 70%)",
      "linear-gradient(180deg, #FBDCC8 0%, #F7CDB6 55%, #F3C3AA 100%)",
    ].join(", "),
    text: "#3A4A5A",
    muted: "#6B7A8A",
    ring: "#FFF6EC",
    photoGlow: "0 0 0 6px #FFF6EC, 0 10px 20px rgba(0,0,0,0.12)",
    accent: "#4A9AA8",
    headingColor: "#FFF6EC",
    headingShadow: "0 3px 0 #B5764F, 0 8px 14px rgba(0,0,0,0.18)",
    roleColor: "#4A9AA8",
    primaryBg: "#A8D5A2",
    primaryText: "#2F3A2A",
    buttonBg: "#E7A8D8",
    buttonText: "#3A2A3A",
    buttonBorder: "rgba(58,74,90,0.18)",
    buttonPalette: ["#A8D5A2", "#E7A8D8", "#4A4A55", "#8FD3D8", "#F7C9A8", "#A8C4E8"],
    buttonShadow:
      "inset 0 3px 6px rgba(255,255,255,0.75), inset 0 -4px 8px rgba(0,0,0,0.18), 0 6px 12px rgba(0,0,0,0.12)",
    buttonIconColor: true,
    headingFont: "poppins",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 800,
    radius: "9999px",
    ornament: "clay",
    qrTitle: "SCAN QR",
    qrPanel: {
      bg: "#FFF6EC",
      text: "#3A4A5A",
      buttonBg: "#F7C9A8",
      buttonText: "#3A2A3A",
    },
  },
  {
    id: "chrome-y2k",
    name: "Chrome Y2K",
    palette: "Krom Perak + Bintang Metal",
    tier: "superpro",
    className: "card-template-superpro template-super-chrome",
    background: [
      "radial-gradient(60% 30% at 20% 0%, rgba(255,255,255,0.9) 0%, transparent 70%)",
      "linear-gradient(160deg, #E9E9F2 0%, #C9CBD6 45%, #A9ACBA 100%)",
    ].join(", "),
    text: "#2B2B33",
    muted: "#5A5A66",
    ring: "#E8E8F0",
    photoGlow: "0 0 0 4px #FFFFFF, 0 0 0 9px #C9C9D6, 0 0 24px rgba(180,180,200,0.6)",
    accent: "#3A3A46",
    headingGradient:
      "linear-gradient(180deg, #FFFFFF 0%, #C9CBD6 30%, #8A8D9C 48%, #FFFFFF 62%, #B4B7C4 80%, #6E7180 100%)",
    headingStroke: { color: "#5A5C68", width: 2 },
    roleColor: "#5A5A66",
    primaryBg: "linear-gradient(180deg, #FFFFFF, #D5D7E0 45%, #A9ACBA 100%)",
    primaryText: "#2B2B33",
    buttonBg: "linear-gradient(180deg, #F7F7FB, #D9DBE4 50%, #B6B9C6 100%)",
    buttonText: "#2B2B33",
    buttonBorder: "rgba(255,255,255,0.9)",
    buttonShadow: "inset 0 1px 0 #FFFFFF, 0 4px 10px rgba(0,0,0,0.18)",
    buttonIconColor: true,
    headingFont: "oswald",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "9999px",
    ornament: "chrome",
    qrLayout: "stack",
    qrTitle: "SCAN ME",
    qrPanel: {
      bg: "rgba(255,255,255,0.85)",
      text: "#2B2B33",
      buttonBg: "linear-gradient(180deg, #FFFFFF, #C9CBD6)",
      buttonText: "#2B2B33",
    },
  },
  {
    id: "blur-gradient",
    name: "Blur Gradient",
    palette: "Pink + Oranye + Ungu Lembut",
    tier: "superpro",
    className: "card-template-superpro template-super-blur",
    background: [
      "radial-gradient(60% 34% at 12% 10%, rgba(251,146,60,0.85) 0%, transparent 70%)",
      "radial-gradient(55% 30% at 88% 26%, rgba(244,114,182,0.85) 0%, transparent 70%)",
      "radial-gradient(60% 32% at 20% 92%, rgba(168,85,247,0.85) 0%, transparent 70%)",
      "linear-gradient(160deg, #F472B6 0%, #C084FC 55%, #A855F7 100%)",
    ].join(", "),
    text: "#FFFFFF",
    muted: "rgba(255,255,255,0.85)",
    ring: "#FFFFFF",
    photoGlow: "0 0 0 4px rgba(255,255,255,0.9), 0 10px 24px rgba(120,40,90,0.3)",
    accent: "#FFFFFF",
    headingColor: "#FFFFFF",
    headingShadow: "0 2px 14px rgba(120,40,90,0.35)",
    roleColor: "rgba(255,255,255,0.9)",
    primaryBg: "rgba(255,255,255,0.55)",
    primaryText: "#3A1F3A",
    buttonBg: "rgba(255,255,255,0.35)",
    buttonText: "#3A1F3A",
    buttonBorder: "rgba(255,255,255,0.7)",
    buttonBlur: true,
    buttonIconColor: true,
    headingFont: "montserrat",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 800,
    radius: "0.75rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3A1F3A",
      buttonBg: "linear-gradient(135deg, #F472B6, #A855F7)",
      buttonText: "#FFFFFF",
    },
  },
  // ---- Koleksi WAYANG ----
  {
    id: "rama-shinta",
    name: "Rama Shinta",
    palette: "Pink Peach + Wayang Kulit",
    tier: "superpro",
    className: "card-template-superpro template-super-wayang",
    background: "linear-gradient(180deg, #FFE6DC 0%, #F7C1B4 55%, #E39AA0 100%)",
    backgroundImage: "/images/templates/rama-shinta.webp",
    backgroundImageThumb: "/images/templates/rama-shinta-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,246,240,0.20)",
      border: "rgba(255,255,255,0.64)",
      shadow: "0 12px 30px rgba(90,25,45,0.22)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,246,240,0.62) 0%, rgba(255,246,240,0.42) 55%, rgba(255,246,240,0) 100%)",
    text: "#4A1626",
    muted: "#551C2D",
    ring: "#B03A5B",
    photoGlow: "0 0 0 3px #FFF7F2, 0 0 0 6px #B03A5B, 0 8px 20px rgba(122,30,60,0.28)",
    accent: "#8E2748",
    accentShadow: "0 0 2px #FFF7F2, 0 0 4px #FFF7F2, 0 1px 3px rgba(90,25,45,0.3)",
    headingColor: "#6E1B38",
    headingStroke: { color: "#FFF7F2", width: 2 },
    headingShadow: "0 2px 8px rgba(80,20,40,0.28)",
    roleColor: "#551C2D",
    primaryBg: "#8E2748",
    primaryText: "#FFFFFF",
    primaryBorder: "#FFF7F2",
    primaryShadow: "0 0 0 2px #7A1E3C, 0 8px 18px rgba(90,25,45,0.35)",
    buttonBg: "rgba(255,250,245,0.72)",
    buttonText: "#4A1626",
    buttonBorder: "#8E2748",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(90,25,45,0.28)",
    hoursStyle: { bg: "rgba(255,250,245,0.80)", border: "#8E2748", text: "#4A1626" },
    aboutBg: "rgba(255,250,245,0.90)",
    aboutBorder: "#8E2748",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.9rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#4A1626",
      buttonBg: "#8E2748",
      buttonText: "#FFFFFF",
      border: "#8E2748",
      shadow: "0 8px 18px rgba(90,25,45,0.22)",
    },
  },
  {
    id: "arjuna",
    name: "Arjuna",
    palette: "Navy + Emas Wayang",
    tier: "superpro",
    className: "card-template-superpro template-super-wayang",
    background: "linear-gradient(180deg, #0E1B36 0%, #16294D 55%, #0A1428 100%)",
    backgroundImage: "/images/templates/arjuna.webp",
    backgroundImageThumb: "/images/templates/arjuna-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(8,16,36,0.34)",
      border: "rgba(241,213,138,0.66)",
      shadow: "0 14px 34px rgba(0,0,0,0.42)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(8,16,36,0.66) 0%, rgba(8,16,36,0.45) 55%, rgba(8,16,36,0) 100%)",
    text: "#FFF7E3",
    muted: "#F3E4BC",
    ring: "#D9B45A",
    photoGlow: "0 0 0 3px #081228, 0 0 0 6px #E6C36A, 0 0 22px 6px rgba(230,195,106,0.4)",
    accent: "#F6DC97",
    accentShadow: "0 0 2px #081228, 0 0 4px #081228, 0 1px 3px rgba(0,0,0,0.5)",
    headingColor: "#FBE7B0",
    headingStroke: { color: "#081228", width: 2 },
    headingShadow: "0 2px 10px rgba(0,0,0,0.55)",
    roleColor: "#F3E4BC",
    primaryBg: "linear-gradient(135deg, #E6C36A, #C79A3B)",
    primaryText: "#1B1405",
    primaryBorder: "#081228",
    primaryShadow: "0 0 0 2px #F1D58A, 0 8px 20px rgba(0,0,0,0.45)",
    buttonBg: "rgba(8,16,36,0.74)",
    buttonText: "#FFF7E3",
    buttonBorder: "#E6C36A",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,247,227,0.75), 0 8px 18px rgba(0,0,0,0.4)",
    hoursStyle: { bg: "rgba(8,16,36,0.78)", border: "#E6C36A", text: "#FFF7E3" },
    aboutBg: "rgba(8,16,36,0.88)",
    aboutBorder: "#D9B45A",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "9999px",
    ornament: "gold",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#0C1830",
      text: "#FFF7E3",
      buttonBg: "linear-gradient(135deg, #E6C36A, #C79A3B)",
      buttonText: "#1B1405",
      border: "#D9B45A",
      shadow: "0 10px 22px rgba(0,0,0,0.35)",
    },
  },
  {
    id: "bima-hanoman",
    name: "Bima Hanoman",
    palette: "Krem + Ilustrasi Wayang",
    tier: "superpro",
    className: "card-template-superpro template-super-wayang",
    background: "#FFF8EC",
    backgroundImage: "/images/templates/bima-hanoman.webp",
    backgroundImageThumb: "/images/templates/bima-hanoman-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,250,240,0.26)",
      border: "rgba(255,255,255,0.70)",
      shadow: "0 12px 30px rgba(90,50,15,0.22)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,250,240,0.74) 0%, rgba(255,250,240,0.52) 55%, rgba(255,250,240,0) 100%)",
    text: "#3A2410",
    muted: "#55371C",
    ring: "#B8792B",
    photoGlow: "0 0 0 3px #FFF9EE, 0 0 0 6px #B8792B, 0 8px 20px rgba(90,50,15,0.25)",
    accent: "#6E3A0C",
    accentShadow:
      "0 0 2px #FFF9EE, 0 0 5px #FFF9EE, 0 0 8px rgba(255,249,238,0.85), 0 1px 3px rgba(74,42,16,0.3)",
    headingColor: "#3A200B",
    headingStroke: { color: "#FFF9EE", width: 2 },
    headingShadow: "0 0 8px #FFF9EE, 0 0 12px rgba(255,249,238,0.9), 0 2px 6px rgba(74,42,16,0.3)",
    roleColor: "#55371C",
    primaryBg: "#8A4B12",
    primaryText: "#FFF8EC",
    primaryBorder: "#FFF9EE",
    primaryShadow: "0 0 0 2px #6B3810, 0 8px 18px rgba(70,40,10,0.34)",
    buttonBg: "rgba(255,251,244,0.74)",
    buttonText: "#4A2A10",
    buttonBorder: "#8A4B12",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(70,40,10,0.26)",
    hoursStyle: { bg: "rgba(255,251,244,0.82)", border: "#8A4B12", text: "#3A2410" },
    aboutBg: "rgba(255,251,244,0.90)",
    aboutBorder: "#8A4B12",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.9rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3A2410",
      buttonBg: "#8A4B12",
      buttonText: "#FFF8EC",
      border: "#8A4B12",
      shadow: "0 8px 18px rgba(70,40,10,0.22)",
    },
  },
  {
    id: "gatotkaca",
    name: "Gatotkaca",
    palette: "Cokelat Tua + Emas",
    tier: "superpro",
    className: "card-template-superpro template-super-wayang",
    background: "linear-gradient(180deg, #2B1A0F 0%, #402714 55%, #221209 100%)",
    backgroundImage: "/images/templates/gatotkaca.webp",
    backgroundImageThumb: "/images/templates/gatotkaca-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(24,12,6,0.36)",
      border: "rgba(240,209,135,0.62)",
      shadow: "0 14px 34px rgba(0,0,0,0.42)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(24,12,6,0.68) 0%, rgba(24,12,6,0.46) 55%, rgba(24,12,6,0) 100%)",
    text: "#FFF6E4",
    muted: "#F0DDB8",
    ring: "#D4A84B",
    photoGlow: "0 0 0 3px #1A0D05, 0 0 0 6px #E0B96A, 0 0 22px 6px rgba(224,185,106,0.38)",
    accent: "#F5D992",
    accentShadow: "0 0 2px #1A0D05, 0 0 4px #1A0D05, 0 1px 3px rgba(0,0,0,0.5)",
    headingColor: "#FBE5AE",
    headingStroke: { color: "#1A0D05", width: 2 },
    headingShadow: "0 2px 10px rgba(0,0,0,0.55)",
    roleColor: "#F0DDB8",
    primaryBg: "linear-gradient(135deg, #E8C36B, #C1912F)",
    primaryText: "#221306",
    primaryBorder: "#1A0D05",
    primaryShadow: "0 0 0 2px #F0D187, 0 8px 20px rgba(0,0,0,0.45)",
    buttonBg: "rgba(26,14,7,0.76)",
    buttonText: "#FFF6E4",
    buttonBorder: "#E0B96A",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,246,228,0.75), 0 8px 18px rgba(0,0,0,0.4)",
    hoursStyle: { bg: "rgba(26,14,7,0.80)", border: "#E0B96A", text: "#FFF6E4" },
    aboutBg: "rgba(26,14,7,0.90)",
    aboutBorder: "#D4A84B",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.75rem",
    ornament: "gold",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#24130A",
      text: "#FFF6E4",
      buttonBg: "linear-gradient(135deg, #E8C36B, #C1912F)",
      buttonText: "#221306",
      border: "#D4A84B",
      shadow: "0 10px 22px rgba(0,0,0,0.35)",
    },
  },
  {
    id: "semar",
    name: "Semar",
    palette: "Krem + Batik",
    tier: "superpro",
    className: "card-template-superpro template-super-wayang",
    background: "linear-gradient(180deg, #FBF2E2 0%, #F2E2C8 100%)",
    backgroundImage: "/images/templates/semar.webp",
    backgroundImageThumb: "/images/templates/semar-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,250,240,0.22)",
      border: "rgba(255,255,255,0.64)",
      shadow: "0 12px 30px rgba(95,74,54,0.20)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,250,240,0.64) 0%, rgba(255,250,240,0.44) 55%, rgba(255,250,240,0) 100%)",
    text: "#33251A",
    muted: "#4C3927",
    ring: "#A8794A",
    photoGlow: "0 0 0 3px #FFFBF3, 0 0 0 6px #A8794A, 0 8px 20px rgba(95,74,54,0.25)",
    accent: "#7A4F26",
    accentShadow: "0 0 2px #FFFBF3, 0 0 4px #FFFBF3, 0 1px 3px rgba(63,42,23,0.3)",
    headingColor: "#3F2A17",
    headingStroke: { color: "#FFFBF3", width: 2 },
    headingShadow: "0 2px 8px rgba(63,42,23,0.26)",
    roleColor: "#4C3927",
    primaryBg: "#6B4423",
    primaryText: "#FFF8EC",
    primaryBorder: "#FFFBF3",
    primaryShadow: "0 0 0 2px #4A2E15, 0 8px 18px rgba(60,40,20,0.34)",
    buttonBg: "rgba(255,251,243,0.74)",
    buttonText: "#3B2716",
    buttonBorder: "#6B4423",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(60,40,20,0.26)",
    hoursStyle: { bg: "rgba(255,251,243,0.82)", border: "#6B4423", text: "#33251A" },
    aboutBg: "rgba(255,251,243,0.90)",
    aboutBorder: "#6B4423",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.75rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3B2716",
      buttonBg: "#6B4423",
      buttonText: "#FFF8EC",
      border: "#6B4423",
      shadow: "0 8px 18px rgba(60,40,20,0.22)",
    },
  },
  // ---- Koleksi LOKASI WISATA NUSANTARA ----
  {
    id: "borobudur",
    name: "Borobudur",
    palette: "Sunset + Candi Borobudur",
    tier: "superpro",
    className: "card-template-superpro template-super-wisata",
    background: "linear-gradient(180deg, #F9DEC0 0%, #EFC49A 50%, #D9A47D 100%)",
    backgroundImage: "/images/templates/borobudur.webp",
    backgroundImageThumb: "/images/templates/borobudur-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,247,236,0.22)",
      border: "rgba(255,255,255,0.64)",
      shadow: "0 12px 30px rgba(90,50,20,0.24)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,247,236,0.64) 0%, rgba(255,247,236,0.44) 55%, rgba(255,247,236,0) 100%)",
    text: "#3A2414",
    muted: "#4C311B",
    ring: "#B5651D",
    photoGlow: "0 0 0 3px #FFF8ED, 0 0 0 6px #B5651D, 0 8px 20px rgba(90,50,20,0.26)",
    accent: "#8A4513",
    accentShadow: "0 0 2px #FFF8ED, 0 0 4px #FFF8ED, 0 1px 3px rgba(74,42,18,0.3)",
    headingColor: "#4A2A12",
    headingStroke: { color: "#FFF8ED", width: 2 },
    headingShadow: "0 2px 8px rgba(74,42,18,0.28)",
    roleColor: "#4C311B",
    primaryBg: "#8A4513",
    primaryText: "#FFF7EA",
    primaryBorder: "#FFF8ED",
    primaryShadow: "0 0 0 2px #5E2D0C, 0 8px 18px rgba(70,40,15,0.36)",
    buttonBg: "rgba(255,251,244,0.74)",
    buttonText: "#3A2414",
    buttonBorder: "#8A4513",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(70,40,15,0.28)",
    hoursStyle: { bg: "rgba(255,251,244,0.82)", border: "#8A4513", text: "#3A2414" },
    aboutBg: "rgba(255,251,244,0.90)",
    aboutBorder: "#8A4513",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.75rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3A2414",
      buttonBg: "#8A4513",
      buttonText: "#FFF7EA",
      border: "#8A4513",
      shadow: "0 8px 18px rgba(70,40,15,0.22)",
    },
  },
  {
    id: "danau-toba",
    name: "Danau Toba",
    palette: "Biru Danau + Bukit Hijau",
    tier: "superpro",
    className: "card-template-superpro template-super-wisata",
    background: "linear-gradient(180deg, #DCE8F0 0%, #A9C4D6 50%, #6F93AB 100%)",
    backgroundImage: "/images/templates/danau-toba.webp",
    backgroundImageThumb: "/images/templates/danau-toba-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(244,251,255,0.20)",
      border: "rgba(255,255,255,0.66)",
      shadow: "0 12px 30px rgba(16,41,58,0.24)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(243,250,255,0.64) 0%, rgba(243,250,255,0.44) 55%, rgba(243,250,255,0) 100%)",
    text: "#0F2A3B",
    muted: "#224356",
    ring: "#1F6E8C",
    photoGlow: "0 0 0 3px #F3FAFF, 0 0 0 6px #1F6E8C, 0 8px 20px rgba(16,41,58,0.26)",
    accent: "#16556E",
    accentShadow: "0 0 2px #F3FAFF, 0 0 4px #F3FAFF, 0 1px 3px rgba(16,41,58,0.3)",
    headingColor: "#12344A",
    headingStroke: { color: "#F3FAFF", width: 2 },
    headingShadow: "0 2px 8px rgba(16,41,58,0.28)",
    roleColor: "#224356",
    primaryBg: "#16556E",
    primaryText: "#FFFFFF",
    primaryBorder: "#F3FAFF",
    primaryShadow: "0 0 0 2px #0D3A4E, 0 8px 18px rgba(16,41,58,0.36)",
    buttonBg: "rgba(250,254,255,0.72)",
    buttonText: "#163247",
    buttonBorder: "#16556E",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(16,41,58,0.28)",
    hoursStyle: { bg: "rgba(250,254,255,0.80)", border: "#16556E", text: "#0F2A3B" },
    aboutBg: "rgba(250,254,255,0.90)",
    aboutBorder: "#16556E",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.75rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#10293A",
      buttonBg: "#16556E",
      buttonText: "#FFFFFF",
      border: "#16556E",
      shadow: "0 8px 18px rgba(16,41,58,0.22)",
    },
  },
  {
    id: "bromo",
    name: "Bromo",
    palette: "Pegunungan + Awan Pagi",
    tier: "superpro",
    className: "card-template-superpro template-super-wisata",
    background: "linear-gradient(180deg, #D7E3EE 0%, #F2E2D2 55%, #D3C4BA 100%)",
    backgroundImage: "/images/templates/bromo.webp",
    backgroundImageThumb: "/images/templates/bromo-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,248,235,0.15)",
      border: "rgba(255,252,240,0.66)",
      shadow: "0 12px 30px rgba(10,18,28,0.28)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,250,240,0.62) 0%, rgba(255,250,240,0.42) 55%, rgba(255,250,240,0) 100%)",
    text: "#182534",
    muted: "#233140",
    ring: "#B5653A",
    photoGlow: "0 0 0 3px #FFFCF7, 0 0 0 6px #E8A46E, 0 8px 20px rgba(20,30,45,0.3)",
    accent: "#5A2D12",
    accentShadow: "0 0 2px #FFFCF7, 0 0 4px #FFFCF7, 0 1px 3px rgba(22,35,51,0.3)",
    headingColor: "#162333",
    headingStroke: { color: "#FFFCF7", width: 2 },
    headingShadow: "0 2px 8px rgba(22,35,51,0.28)",
    roleColor: "#233140",
    primaryBg: "#7A3B14",
    primaryText: "#FFFFFF",
    primaryBorder: "#FFFCF7",
    primaryShadow: "0 0 0 2px #2A1408, 0 8px 18px rgba(0,0,0,0.32)",
    buttonBg: "rgba(255,250,240,0.62)",
    buttonText: "#182534",
    buttonBorder: "#4A2410",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(0,0,0,0.3)",
    hoursStyle: { bg: "rgba(255,252,247,0.58)", border: "#4A2410", text: "#182534" },
    aboutBg: "rgba(255,252,247,0.90)",
    aboutBorder: "#4A2410",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.75rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#182534",
      buttonBg: "#7A3B14",
      buttonText: "#FFFFFF",
      border: "#4A2410",
      shadow: "0 10px 22px rgba(0,0,0,0.3)",
    },
  },
  {
    id: "raja-ampat",
    name: "Raja Ampat",
    palette: "Toska + Pantai Tropis",
    tier: "superpro",
    className: "card-template-superpro template-super-wisata",
    background: "linear-gradient(180deg, #E9F6F8 0%, #C2EEF0 50%, #8FD9DD 100%)",
    backgroundImage: "/images/templates/raja-ampat.webp",
    backgroundImageThumb: "/images/templates/raja-ampat-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(238,252,253,0.18)",
      border: "rgba(255,255,255,0.72)",
      shadow: "0 12px 30px rgba(8,50,58,0.24)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(242,252,253,0.66) 0%, rgba(242,252,253,0.46) 55%, rgba(242,252,253,0) 100%)",
    text: "#0E353D",
    muted: "#1D4A53",
    ring: "#0E8C99",
    photoGlow: "0 0 0 3px #F2FCFD, 0 0 0 6px #0E8C99, 0 8px 20px rgba(8,50,58,0.26)",
    accent: "#0B6E7A",
    accentShadow: "0 0 2px #F2FCFD, 0 0 4px #F2FCFD, 0 1px 3px rgba(8,50,58,0.3)",
    headingColor: "#0F3A43",
    headingStroke: { color: "#F2FCFD", width: 2 },
    headingShadow: "0 2px 8px rgba(8,50,58,0.28)",
    roleColor: "#1D4A53",
    primaryBg: "#0B6E7A",
    primaryText: "#FFFFFF",
    primaryBorder: "#F2FCFD",
    primaryShadow: "0 0 0 2px #06505A, 0 8px 18px rgba(8,50,58,0.36)",
    buttonBg: "rgba(245,254,254,0.68)",
    buttonText: "#123A42",
    buttonBorder: "#0B6E7A",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.94), 0 8px 18px rgba(8,50,58,0.28)",
    hoursStyle: { bg: "rgba(245,254,254,0.78)", border: "#0B6E7A", text: "#0E353D" },
    aboutBg: "rgba(245,254,254,0.90)",
    aboutBorder: "#0B6E7A",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "9999px",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#123A42",
      buttonBg: "#0B6E7A",
      buttonText: "#FFFFFF",
      border: "#0B6E7A",
      shadow: "0 8px 18px rgba(8,50,58,0.22)",
    },
  },
  {
    id: "tanah-lot",
    name: "Tanah Lot",
    palette: "Pantai + Pura Bali + Sunset",
    tier: "superpro",
    className: "card-template-superpro template-super-wisata",
    background: "linear-gradient(180deg, #F8CFA6 0%, #E8A46E 55%, #C47C52 100%)",
    backgroundImage: "/images/templates/tanah-lot.webp",
    backgroundImageThumb: "/images/templates/tanah-lot-thumb.webp",
    photoCard: true,
    photoFit: "contain",
    panel: {
      bg: "rgba(255,244,230,0.20)",
      border: "rgba(255,255,255,0.66)",
      shadow: "0 12px 30px rgba(70,30,10,0.26)",
    },
    textGlow:
      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,247,236,0.64) 0%, rgba(255,247,236,0.44) 55%, rgba(255,247,236,0) 100%)",
    text: "#3B1F10",
    muted: "#4E2B17",
    ring: "#A3461A",
    photoGlow: "0 0 0 3px #FFF7EC, 0 0 0 6px #A3461A, 0 8px 20px rgba(70,30,10,0.28)",
    accent: "#7E3110",
    accentShadow: "0 0 2px #FFF7EC, 0 0 4px #FFF7EC, 0 1px 3px rgba(59,31,16,0.3)",
    headingColor: "#4A2311",
    headingStroke: { color: "#FFF7EC", width: 2 },
    headingShadow: "0 2px 8px rgba(59,31,16,0.3)",
    roleColor: "#4E2B17",
    primaryBg: "#7E3110",
    primaryText: "#FFF6EA",
    primaryBorder: "#FFF7EC",
    primaryShadow: "0 0 0 2px #55200A, 0 8px 18px rgba(60,25,8,0.38)",
    buttonBg: "rgba(255,250,244,0.72)",
    buttonText: "#3B1F10",
    buttonBorder: "#7E3110",
    buttonBorderWidth: 3,
    buttonShadow: "0 0 0 2px rgba(255,255,255,0.92), 0 8px 18px rgba(60,25,8,0.3)",
    hoursStyle: { bg: "rgba(255,250,244,0.82)", border: "#7E3110", text: "#3B1F10" },
    aboutBg: "rgba(255,250,244,0.90)",
    aboutBorder: "#7E3110",
    headingFont: "playfair",
    headingCaps: true,
    hideBanner: true,
    headingWeight: 700,
    radius: "0.9rem",
    qrTitle: "Scan QR",
    qrPanel: {
      bg: "#FFFFFF",
      text: "#3B1F10",
      buttonBg: "#7E3110",
      buttonText: "#FFF6EA",
      border: "#7E3110",
      shadow: "0 8px 18px rgba(60,25,8,0.24)",
    },
  },
];

export const DEFAULT_TEMPLATE = MINIMALIST_MATTE;

/** The 4 retired SUPER PRO templates; an old card moves to the closest new design. */
const RETIRED_TEMPLATE_IDS: Record<string, string> = {
  "dark-neon-glass": "cyber-neon-blue",
  "black-gold-vip": "gold-marble",
  "emerald-luxury": "botanical-leaf",
  "kuliner-bold-orange": "clay-3d-pastel",
};

export function getTemplate(id: string): CardTemplate {
  const current = RETIRED_TEMPLATE_IDS[id] ?? id;
  return TEMPLATES.find((t) => t.id === current) ?? DEFAULT_TEMPLATE;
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
