import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  cardForPlan,
  DEMO_CARDS,
  freeSlug,
  parseStoredCard,
  slugBase,
  type CardData,
} from "./cards";
import { TIER_ORDER, type Tier } from "./templates";

/** Reads public data as a visitor; the database decides what a visitor may see. */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";
  return createClient<Database>(process.env["SUPABASE_URL"] ?? "", key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function toCardJson(card: CardData): NonNullable<Json> {
  const parsed: unknown = JSON.parse(JSON.stringify(card));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Card data must be a JSON object.");
  }
  return parsed as NonNullable<Json>;
}

/** The card as visitors see it today, or null when no card has that address. */
export async function fetchPublicCard(slug: string): Promise<CardData | null> {
  const { data, error } = await publicClient().rpc("public_card", { _slug: slug });
  if (error) throw new Error(`Could not load card: ${error.message}`);
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const raw = data["data"];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const tier = data["tier"];
  const allowed: Tier = (TIER_ORDER as string[]).includes(String(tier)) ? (tier as Tier) : "free";
  return cardForPlan({ ...parseStoredCard(raw as Record<string, unknown>), slug }, allowed);
}

/** Stores a new card under a free address and returns that address. */
export async function insertCard(card: CardData, ownerId: string | null): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const base = slugBase(card);
  const { data: rows, error } = await supabaseAdmin
    .from("cards")
    .select("slug")
    .or(`slug.eq.${base},slug.like.${base}-%`)
    .limit(1000);
  if (error) throw new Error(`Could not check card addresses: ${error.message}`);
  const taken = new Set([...DEMO_CARDS.map((c) => c.slug), ...(rows ?? []).map((r) => r.slug)]);
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = freeSlug(base, (s) => taken.has(s));
    const { error: insertError } = await supabaseAdmin
      .from("cards")
      .insert({ slug, owner_id: ownerId, data: toCardJson({ ...card, slug }) });
    if (!insertError) return slug;
    // Someone took the address in between: try the next one.
    if (insertError.code !== "23505")
      throw new Error(`Could not save card: ${insertError.message}`);
    taken.add(slug);
  }
  throw new Error("Could not find a free card address");
}

export async function updateCard(slug: string, card: CardData): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("cards")
    .update({ data: toCardJson({ ...card, slug }), updated_at: new Date().toISOString() })
    .eq("slug", slug);
  if (error) throw new Error(`Could not save card: ${error.message}`);
}
