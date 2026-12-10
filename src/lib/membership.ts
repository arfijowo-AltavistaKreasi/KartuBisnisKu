import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";
import type { EmailStatus, Membership, MembershipStatus } from "./pricing";
import type { PaidTier, Tier } from "./templates";

const COLUMNS =
  "user_id,name,email,tier,status,requested_tier,requested_founder,requested_at,is_founder,expires_at,approval_email_status,reminder_email_status";

interface Row {
  user_id: string;
  name: string;
  email: string;
  tier: string;
  status: string;
  requested_tier: string | null;
  requested_founder: boolean;
  requested_at: string | null;
  is_founder: boolean;
  expires_at: string | null;
  approval_email_status: string | null;
  reminder_email_status: string | null;
}

function toMembership(row: Row): Membership {
  return {
    userId: row.user_id,
    name: row.name,
    email: row.email,
    tier: row.tier as Tier,
    status: row.status as MembershipStatus,
    requestedTier: row.requested_tier as PaidTier | null,
    requestedFounder: row.requested_founder,
    requestedAt: row.requested_at,
    isFounder: row.is_founder,
    expiresAt: row.expires_at,
    approvalEmail: row.approval_email_status as EmailStatus | null,
    reminderEmail: row.reminder_email_status as EmailStatus | null,
  };
}

export const founderSlotsKey = ["founder-slots"] as const;
export const membershipKey = (userId: string) => ["membership", userId] as const;
export const adminMembershipsKey = ["admin-memberships"] as const;

/** How many Founder slots the admin has already activated. */
export function useFounderSlotsUsed() {
  return useQuery({
    queryKey: founderSlotsKey,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("founder_slots_used");
      if (error) throw error;
      return data ?? 0;
    },
  });
}

export function useSessionUser() {
  const { data: session } = lovable.auth.useSession();
  return session?.user ?? null;
}

/** The signed-in user's plan; null when they have none yet (FREE). */
export function useMembership(userId: string | undefined) {
  return useQuery({
    queryKey: membershipKey(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("memberships")
        .select(COLUMNS)
        .eq("user_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      return data ? toMembership(data) : null;
    },
  });
}

/** Only shapes the screen; the database decides what an admin may read or change. */
export function useIsAdmin(userId: string | undefined) {
  return useQuery({
    queryKey: ["is-admin", userId ?? ""],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: userId ?? "",
        _role: "admin",
      });
      if (error) throw error;
      return Boolean(data);
    },
  });
}

/** Marks the user as "Menunggu Verifikasi" for the plan they say they paid for. */
export async function requestUpgrade(tier: PaidTier, name: string, email: string): Promise<void> {
  const { error } = await supabase.rpc("request_upgrade", {
    _tier: tier,
    _name: name,
    _email: email,
  });
  if (error) throw error;
}

export async function listMemberships(): Promise<Membership[]> {
  const { data, error } = await supabase
    .from("memberships")
    .select(COLUMNS)
    .order("requested_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []).map(toMembership);
}
export async function adminSetMembership(
  userId: string,
  tier: string,
  days: number = 365,
): Promise<
  | {
      success: true;
      data: { user_id: string; tier: string; expires_at: string };
    }
  | {
      success: false;
      error: string;
    }
> {
  try {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);
    const data = { user_id: userId, tier: tier, expires_at: expiresAt.toISOString() };
    localStorage.setItem("membership-" + userId, JSON.stringify(data));
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal set membership",
    };
  }
}
