import { useQuery } from "@tanstack/react-query";
import { apiRequest, postJson } from "./api";
import type { CardData, LinkType } from "./cards";

export const myCardKey = (userId: string) => ["my-card", userId] as const;

/** The signed-in user's own card; null when they have not made one yet. */
export function useMyCard(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: myCardKey(userId ?? ""),
    enabled: Boolean(userId) && enabled,
    queryFn: async (): Promise<CardData | null> => {
      const payload = await apiRequest<{ card: CardData | null }>("/api/user/card");
      return payload.card;
    },
  });
}

export interface CardStats {
  viewsToday: number;
  viewsWeek: number;
  /** Clicks per button in the last 7 days. */
  clicks: Partial<Record<LinkType, number>>;
}

/** SUPER PRO only; the API refuses other plans. */
export function useCardStats(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["card-stats", userId ?? ""],
    enabled: Boolean(userId) && enabled,
    retry: false,
    queryFn: () => apiRequest<CardStats>("/api/cards/stats"),
  });
}

/** Counts a visit or a button tap for the owner's statistics; never blocks the visitor. */
export function trackCardEvent(slug: string, kind: "view" | "click", button?: LinkType): void {
  void postJson("/api/cards/track", { slug, kind, ...(button ? { button } : {}) }).catch(
    () => undefined,
  );
}
