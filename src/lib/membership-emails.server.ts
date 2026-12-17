import { SITE_URL } from "./brand";
import { approvalEmail, reminderEmail, welcomeEmail, type EmailContent } from "./email-content";
import { getDB, nowIso, workerBindings } from "./d1";
import { daysLeft, formatDate, offerFor, type EmailStatus } from "./pricing";
import { PLANS, type PaidTier } from "./templates";

const FROM = "KartuBisnisKu <noreply@kartubisnisku.my.id>";
const ACCOUNT_URL = `${SITE_URL}/akun`;
/** The reminder goes out this many days before the plan ends. */
export const REMINDER_DAYS = 3;

/** Sends through the owner's Resend account; false when it could not be handed over. */
export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  const bindings = await workerBindings();
  const apiKey = bindings.API_KEY_RESEND || bindings.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Email not sent: API_KEY_RESEND is not configured");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.error("Email not sent: the user has no valid email address");
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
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

/** "Selamat Datang": sent right after a new account is created; failures never block sign-up. */
export async function sendWelcomeEmail(row: {
  name: string;
  email: string;
  createdAt: string;
}): Promise<boolean> {
  return sendEmail(
    row.email.trim(),
    welcomeEmail({
      name: row.name.trim(),
      email: row.email.trim(),
      joinedAt: formatDate(row.createdAt),
      accountUrl: ACCOUNT_URL,
    }),
  );
}

interface PaidRow {
  id: string;
  name: string;
  email: string;
  tier: string;
  is_founder: number;
  expires_at: string | null;
}

/** "Pembayaran Disetujui": sent right after the admin activates a paid plan. */
export async function sendApprovalEmail(row: PaidRow): Promise<EmailStatus> {
  let sent = false;
  if (row.tier !== "free" && row.expires_at) {
    const offer = offerFor(row.tier as PaidTier, Boolean(row.is_founder));
    sent = await sendEmail(
      row.email.trim(),
      approvalEmail({
        name: row.name.trim() || "Kak",
        plan: PLANS[offer.tier].label,
        price: offer.price,
        expires: formatDate(row.expires_at),
        founder: Boolean(row.is_founder),
        manageUrl: ACCOUNT_URL,
      }),
    );
  }
  const status: EmailStatus = sent ? "sent" : "failed";
  const db = await getDB();
  const result = await db
    .prepare("UPDATE card_upgrades SET status = 'approved', updated_at = ? WHERE user_id = ?")
    .bind(nowIso(), row.id)
    .run();
  if (!result.success) console.error("Could not record the approval");
  return status;
}

/** "Pengingat Masa Berlaku": one email per plan period, to plans ending within REMINDER_DAYS. */
export async function sendDueReminders(
  now: Date = new Date(),
): Promise<{ sent: number; failed: number }> {
  const db = await getDB();
  const until = new Date(now.getTime() + REMINDER_DAYS * 86_400_000);
  const rows = await db
    .prepare(
      `SELECT id, name, email, expires_at FROM users
       WHERE tier <> 'free' AND expires_at IS NOT NULL
         AND expires_at > ? AND expires_at <= ?
       ORDER BY expires_at ASC LIMIT 25`,
    )
    .bind(now.toISOString(), until.toISOString())
    .all<{ id: string; name: string; email: string; expires_at: string }>();

  const result = { sent: 0, failed: 0 };
  for (const row of rows.results ?? []) {
    const ok = await sendEmail(
      row.email.trim(),
      reminderEmail({
        name: row.name.trim() || "Kak",
        days: daysLeft(row.expires_at, now),
        expires: formatDate(row.expires_at),
        renewUrl: ACCOUNT_URL,
      }),
    );
    if (ok) result.sent++;
    else result.failed++;
  }
  return result;
}
