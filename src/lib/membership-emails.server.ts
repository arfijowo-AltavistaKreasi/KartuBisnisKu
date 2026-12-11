import { SITE_URL } from "./brand";
import { approvalEmail, reminderEmail, type EmailContent } from "./email-content";
import { daysLeft, formatDate, offerFor, type EmailStatus } from "./pricing";
import { PLANS, type PaidTier } from "./templates";

const FROM = "KartuBisnisKu <noreply@kartubisnisku.my.id>";
const ACCOUNT_URL = `${SITE_URL}/akun`;
/** The reminder goes out this many days before the plan ends. */
export const REMINDER_DAYS = 3;

/** Sends through the owner's Resend account; false when it could not be handed over. */
async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const resendKey = process.env["RESEND_API_KEY"];
  if (!lovableKey || !resendKey) {
    console.error("Email not sent: LOVABLE_API_KEY or RESEND_API_KEY is not configured");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.error("Email not sent: the user has no valid email address");
    return false;
  }
  try {
    const response = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": resendKey,
      },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject: content.subject,
        text: content.text,
        html: content.html,
      }),
    });
    if (!response.ok) {
      console.error(`Resend request failed [${response.status}]: ${await response.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Resend request failed", error);
    return false;
  }
}

interface PaidRow {
  user_id: string;
  name: string;
  email: string;
  tier: string;
  is_founder: boolean;
  expires_at: string | null;
}

/** "Pembayaran Disetujui": sent right after the admin activates a paid plan, and recorded for the admin list. */
export async function sendApprovalEmail(row: PaidRow): Promise<EmailStatus> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let sent = false;
  if (row.tier !== "free" && row.expires_at) {
    const offer = offerFor(row.tier as PaidTier, row.is_founder);
    sent = await sendEmail(
      row.email.trim(),
      approvalEmail({
        name: row.name.trim() || "Kak",
        plan: PLANS[offer.tier].label,
        price: offer.price,
        expires: formatDate(row.expires_at),
        founder: row.is_founder,
        manageUrl: ACCOUNT_URL,
      }),
    );
  }
  const status: EmailStatus = sent ? "sent" : "failed";
  const { error } = await supabaseAdmin
    .from("memberships")
    .update({ approval_email_status: status, approval_email_at: new Date().toISOString() })
    .eq("user_id", row.user_id);
  if (error) console.error("Could not record the approval email status", error);
  return status;
}

/** "Pengingat Masa Berlaku": one email per plan period, to plans ending within REMINDER_DAYS. */
export async function sendDueReminders(
  now: Date = new Date(),
): Promise<{ sent: number; failed: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const until = new Date(now.getTime() + REMINDER_DAYS * 86_400_000);
  const { data, error } = await supabaseAdmin
    .from("memberships")
    .select("user_id,name,email,expires_at,reminder_for")
    .neq("tier", "free")
    .gt("expires_at", now.toISOString())
    .lte("expires_at", until.toISOString())
    .order("expires_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(`Could not read expiring plans: ${error.message}`);

  const due = (data ?? [])
    .filter(
      (m) =>
        m.expires_at &&
        (!m.reminder_for ||
          new Date(m.reminder_for).getTime() !== new Date(m.expires_at).getTime()),
    )
    .slice(0, 25);
  const result = { sent: 0, failed: 0 };
  for (const m of due) {
    const expires = m.expires_at ?? "";
    const ok = await sendEmail(
      m.email.trim(),
      reminderEmail({
        name: m.name.trim() || "Kak",
        days: daysLeft(expires, now),
        expires: formatDate(expires),
        renewUrl: ACCOUNT_URL,
      }),
    );
    if (ok) result.sent++;
    else result.failed++;
    const { error: saveError } = await supabaseAdmin
      .from("memberships")
      .update({
        reminder_email_status: ok ? "sent" : "failed",
        reminder_email_at: new Date().toISOString(),
        reminder_for: expires,
      })
      .eq("user_id", m.user_id);
    if (saveError) console.error("Could not record the reminder email status", saveError);
  }
  return result;
}
