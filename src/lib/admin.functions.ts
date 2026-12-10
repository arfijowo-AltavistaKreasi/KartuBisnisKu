import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendApprovalEmail } from "./membership-emails.server";

/**
 * Admin only (the database function refuses everyone else): a paid plan becomes active for one
 * year from now and the "Pembayaran Disetujui" email goes out; "free" removes the plan.
 */
export const adminSetPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ userId: z.string().uuid(), tier: z.enum(["free", "pro", "superpro"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_set_membership", {
      _user_id: data.userId,
      _tier: data.tier,
    });
    if (error) {
      console.error("admin_set_membership failed", error);
      throw new Error("Paket gagal diubah");
    }
    if (data.tier === "free") return { email: null };

    const { data: row, error: readError } = await context.supabase
      .from("memberships")
      .select("user_id,name,email,tier,is_founder,expires_at")
      .eq("user_id", data.userId)
      .maybeSingle();
    if (readError || !row) {
      console.error("Could not read the activated plan", readError);
      return { email: "failed" as const };
    }
    return { email: await sendApprovalEmail(row) };
  });
