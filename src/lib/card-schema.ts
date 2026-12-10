import { z } from "zod";
import { DESCRIPTION_MAX, EMPTY_CARD, LINK_TYPE_ORDER, type CardData } from "./cards";
import { FONTS, TIER_ORDER, type FontId, type Tier } from "./templates";

/** Photos are shrunk in the browser before upload, so a larger value is not one of ours. */
const photo = z
  .string()
  .max(400_000)
  .refine((v) => v === "" || v.startsWith("data:image/jpeg;base64,"), "Foto tidak valid");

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
      }),
    )
    .max(LINK_TYPE_ORDER.length),
  gallery: z.array(photo).max(4),
  qrTarget: z.enum(["wa", "ig", "page"]),
  floatingWa: z.boolean(),
  promo: z.string().max(60),
});

export function toCard(input: z.infer<typeof cardInput>): CardData {
  return { ...EMPTY_CARD, ...(input as Omit<CardData, "slug">), slug: "" };
}
