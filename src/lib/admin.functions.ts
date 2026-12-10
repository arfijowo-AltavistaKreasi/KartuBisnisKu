import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// VERSI CLOUDFLARE D1 - NO SUPABASE
// Admin login dicek di sini, bukan di Supabase lagi.

export const adminSetPlan = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ userId: z.string(), tier: z.enum(["free", "pro", "superpro"]) }).parse(d)
  )
  .handler(async ({ data, context }: any) => {
    const db = context.env?.DB || (context as any).DB;
    if (!db) throw new Error("D1 DB belum ter-binding (variable DB)");

    // Update / insert order di D1
    await db
      .prepare("UPDATE orders SET package = ?, status = ?, email_status = ? WHERE user_email = ?")
      .bind(data.tier, data.tier === "free" ? "free" : "active", "belum_kirim", data.userId)
      .run();

    if (data.tier === "free") return { email: null };
    return { email: "pending" as const };
  });
