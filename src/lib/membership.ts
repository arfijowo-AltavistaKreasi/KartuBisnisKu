import { useQuery } from "@tanstack/react-query";
import { apiRequest, postJson } from "./api";
import type { Membership, UpgradeOrderInfo } from "./pricing";
import type { PaidTier } from "./templates";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}

export interface AccountState {
  user: SessionUser | null;
  membership: Membership | null;
  founderUsed: number;
}

export const accountKey = ["account"] as const;
/** Kept so older callers can invalidate the signed-in user's plan by id. */
export const membershipKey = (_userId: string | undefined) => accountKey;

/** The signed-in user, their plan and the Founder slot count, from /api/user/auth. */
export function useAccount() {
  return useQuery({
    queryKey: accountKey,
    queryFn: () => apiRequest<AccountState>("/api/user/auth"),
    staleTime: 15_000,
  });
}

export function useSessionUser(): SessionUser | null {
  return useAccount().data?.user ?? null;
}

/** The signed-in user's plan; null when they have none yet (FREE). */
export function useMembership(userId: string | undefined) {
  const query = useAccount();
  return {
    data: userId ? (query.data?.membership ?? null) : null,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}

function isAdmin(state: AccountState | undefined): boolean {
  return Boolean(state?.user?.isAdmin);
}

export function useIsAdmin(userId: string | undefined) {
  const query = useAccount();
  return {
    data: userId ? isAdmin(query.data) : false,
    isLoading: query.isLoading,
  };
}

/** How many Founder slots the admin has already activated. */
export function useFounderSlotsUsed() {
  return useQuery({
    queryKey: ["founder-slots"],
    queryFn: async () => {
      const meta = await apiRequest<{ founderSlotsUsed: number }>("/api/public/meta");
      return meta.founderSlotsUsed;
    },
    staleTime: 60_000,
    // The slot count drops when the admin activates an order.
    refetchInterval: 60_000,
  });
}

/** Whether the Worker has the AI key; undefined while loading. */
export function useAiEnabled(): boolean | undefined {
  const query = useQuery({
    queryKey: ["ai-enabled"],
    queryFn: async () => {
      const meta = await apiRequest<{ aiEnabled?: boolean }>("/api/public/meta");
      return meta.aiEnabled === true;
    },
    staleTime: 5 * 60_000,
  });
  return query.data;
}

/**
 * Stores the order with status PENDING and marks the user "Menunggu Verifikasi".
 * Returns the order ID that goes into the WhatsApp confirmation.
 */
export async function requestUpgrade(tier: PaidTier, cardSlug?: string): Promise<UpgradeOrderInfo> {
  const state = await postJson<{ order: UpgradeOrderInfo }>("/api/user/upgrade", {
    tier,
    ...(cardSlug ? { cardSlug } : {}),
  });
  return state.order;
}

export async function signOut(): Promise<void> {
  await postJson("/api/user/auth", { action: "logout" });
}
