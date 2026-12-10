import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cardInput, toCard } from "./card-schema";
import { applyTierRules, cardForPlan } from "./cards";
import { fetchPublicCard, insertCard, updateCard } from "./cards.server";
import { activeTier } from "./pricing";
import type { Tier } from "./templates";

/** The card behind a public link, as its owner's plan allows it today. */
export const getPublicCard = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().regex(/^[a-z0-9-]{1,60}$/) }).parse(d))
  .handler(async ({ data }) => fetchPublicCard(data.slug));

/** FREE cards need no account; once published they have no owner and cannot be changed. */
export const publishFreeCard = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ card: cardInput }).parse(d))
  .handler(async ({ data }) => {
    const card = applyTierRules({ ...toCard(data.card), tier: "free" });
    return { slug: await insertCard(card, null) };
  });

/** Creates or updates the signed-in user's one card, within what their active plan allows. */
export const saveMyCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ card: cardInput }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: membership, error } = await context.supabase
      .from("memberships")
      .select("tier,expires_at")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Could not read the plan");
    const plan = activeTier(
      membership ? { tier: membership.tier as Tier, expiresAt: membership.expires_at } : null,
    );
    if (plan === "free") return { ok: false as const, reason: "no-plan" as const };

    const card = cardForPlan(toCard(data.card), plan);
    const { data: existing, error: readError } = await context.supabase
      .from("cards")
      .select("slug")
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (readError) throw new Error("Could not read the card");
    if (existing) {
      await updateCard(existing.slug, card);
      return { ok: true as const, slug: existing.slug };
    }
    return { ok: true as const, slug: await insertCard(card, context.userId) };
  });
