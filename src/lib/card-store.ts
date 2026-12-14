import { useQuery } from "@tanstack/react-query";
import { apiRequest, postJson } from "./api";
import type { CardData, LinkType } from "./cards";

export const myCardKey = (userId: string) => ["my-card", userId] as const;
export const myCardsKey = (userId: string) => ["my-cards", userId] as const;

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

/** All cards owned by the signed-in user. */
export function useMyCards(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: myCardsKey(userId ?? ""),
    enabled: Boolean(userId) && enabled,
    queryFn: async (): Promise<CardData[]> => {
      const payload = await apiRequest<{ cards: CardData[] }>("/api/user/cards");
      return payload.cards ?? [];
    },
  });
}

export interface CardStatsDay {
  /** Jakarta date, YYYY-MM-DD. */
  date: string;
  views: number;
  qrScans: number;
  clicks: number;
}

export interface CardStats {
  /** All visits since the card was published. */
  viewsTotal: number;
  viewsToday: number;
  viewsWeek: number;
  /** QR Evergreen scans, all time and in the last 7 days. */
  qrScans: number;
  qrScansWeek: number;
  /** Clicks per button in the last 7 days; custom buttons use "custom:<label>". */
  clicks: Record<string, number>;
  /** Seven rows, oldest first. */
  daily: CardStatsDay[];
}

/** PRO and SUPER PRO; the API refuses the FREE plan. */
export function useCardStats(userId: string | undefined, enabled: boolean, slug?: string) {
  return useQuery({
    queryKey: ["card-stats", userId ?? "", slug ?? ""],
    enabled: Boolean(userId) && enabled,
    retry: false,
    queryFn: () =>
      apiRequest<CardStats>(
        slug ? `/api/cards/stats?slug=${encodeURIComponent(slug)}` : "/api/cards/stats",
      ),
  });
}

/**
 * Counts a visit, a button tap or a QR scan for the owner's statistics; never blocks the
 * visitor. Custom buttons send their label too, so the report can name them.
 */
export function trackCardEvent(
  slug: string,
  kind: "view" | "click" | "qr_scan",
  options?: { button?: LinkType; label?: string },
): void {
  void postJson("/api/cards/track", {
    slug,
    kind,
    ...(options?.button ? { button: options.button } : {}),
    ...(options?.label ? { label: options.label } : {}),
  }).catch(() => undefined);
}
