import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseStoredCard, type CardData, type LinkType } from "./cards";

export const myCardKey = (userId: string) => ["my-card", userId] as const;

/** The signed-in user's own card; null when they have not made one yet. */
export function useMyCard(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: myCardKey(userId ?? ""),
    enabled: Boolean(userId) && enabled,
    queryFn: async (): Promise<CardData | null> => {
      const { data, error } = await supabase
        .from("cards")
        .select("slug,data")
        .eq("owner_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      if (!data || !data.data || typeof data.data !== "object" || Array.isArray(data.data))
        return null;
      return { ...parseStoredCard(data.data as Record<string, unknown>), slug: data.slug };
    },
  });
}

export interface CardStats {
  viewsToday: number;
  viewsWeek: number;
  /** Clicks per button in the last 7 days. */
  clicks: Partial<Record<LinkType, number>>;
}

/** SUPER PRO only; the database refuses other plans. */
export function useCardStats(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["card-stats", userId ?? ""],
    enabled: Boolean(userId) && enabled,
    queryFn: async (): Promise<CardStats> => {
      const { data, error } = await supabase.rpc("my_card_stats");
      if (error) throw error;
      const row = data && typeof data === "object" && !Array.isArray(data) ? data : {};
      const clicks = row["clicks"];
      return {
        viewsToday: Number(row["views_today"] ?? 0),
        viewsWeek: Number(row["views_week"] ?? 0),
        clicks:
          clicks && typeof clicks === "object" && !Array.isArray(clicks)
            ? (clicks as Partial<Record<LinkType, number>>)
            : {},
      };
    },
  });
}

/** Counts a visit or a button tap for the owner's statistics; never blocks the visitor. */
export function trackCardEvent(slug: string, kind: "view" | "click", button?: LinkType): void {
  void supabase
    .rpc("track_card_event", { _slug: slug, _kind: kind, ...(button ? { _button: button } : {}) })
    .then(
      () => undefined,
      () => undefined,
    );
}
