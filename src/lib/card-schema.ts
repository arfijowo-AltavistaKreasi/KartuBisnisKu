import { z } from "zod";
import { DESCRIPTION_MAX, EMPTY_CARD, LINK_TYPE_ORDER, type CardData } from "./cards";
import {
  BUTTON_RADII,
  FONTS,
  isSafeThemeColor,
  TIER_ORDER,
  type FontId,
  type Tier,
} from "./templates";

/** Largest compressed photo the server accepts, in bytes. */
export const MAX_PHOTO_BYTES = 350 * 1024;
/** Base64 characters that hold MAX_PHOTO_BYTES, plus room for the data URL prefix. */
export const MAX_PHOTO_CHARS = Math.ceil((MAX_PHOTO_BYTES / 3) * 4) + 64;

/** Bytes a "data:image/jpeg;base64,..." string really carries. */
export function photoBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return 0;
  const base64 = dataUrl.slice(comma + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/** Photos are shrunk in the browser before upload, so a larger value is not one of ours. */
const MEDIA_PATH_PATTERN = /^\/api\/media\/[A-Za-z0-9_-]{8,64}$/;
const photo = z
  .string()
  .max(MAX_PHOTO_CHARS)
  .refine(
    (v) => v === "" || v.startsWith("data:image/jpeg;base64,") || MEDIA_PATH_PATTERN.test(v),
    "Foto tidak valid",
  );

/** A colour or a plain linear-gradient; the same rule the renderer uses. */
const themeColour = z
  .string()
  .max(180)
  .refine((value) => isSafeThemeColor(value), "Warna tema tidak valid");

/** The AI-made card theme, validated strictly before it is stored or rendered. */
export const customThemeSchema = z
  .object({
    themeName: z.string().trim().min(1).max(30),
    cardBg: themeColour,
    bannerBg: themeColour,
    textPrimary: themeColour,
    textSecondary: themeColour,
    buttonBg: themeColour,
    buttonText: themeColour,
    buttonRadius: z.enum(BUTTON_RADII),
    fontFamily: z.string().refine((v): v is FontId => v in FONTS),
  })
  .strict();

/** What the editor may send when publishing or saving a card. */
export const cardInput = z.object({
  tier: z.string().refine((v): v is Tier => (TIER_ORDER as string[]).includes(v)),
  templateId: z.string().max(40),
  font: z.string().refine((v): v is FontId => v in FONTS),
  buttonColor: z.string().regex(/^(#[0-9a-fA-F]{6})?$/),
  fullName: z.string().trim().min(1).max(80),
  businessName: z.string().trim().max(80),
  role: z.string().trim().max(80),
  hours: z.string().trim().max(80),
  description: z.string().max(DESCRIPTION_MAX),
  photo,
  links: z
    .array(
      z.object({
        type: z.enum(LINK_TYPE_ORDER as [string, ...string[]]),
        value: z.string().max(300),
        label: z.string().trim().max(40).optional(),
      }),
    )
    .max(LINK_TYPE_ORDER.length),
  gallery: z.array(photo).max(6),
  qrTarget: z.enum(["wa", "ig", "page"]),
  floatingWa: z.boolean(),
  promo: z.string().max(60),
  customTheme: customThemeSchema,
  expiresAt: z.string().nullable().optional(),
});

export function toCard(input: z.infer<typeof cardInput>): CardData {
  return {
    ...EMPTY_CARD,
    ...(input as Omit<CardData, "slug">),
    expiresAt: input.expiresAt ?? null,
    slug: "",
  };
}
