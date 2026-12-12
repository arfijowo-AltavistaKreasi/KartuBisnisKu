import { createFileRoute } from "@tanstack/react-router";
import { jsonResponse, workerBindings } from "@/lib/d1";
import { sendDueReminders } from "@/lib/membership-emails.server";

/** Called once a day by the schedule: emails users whose plan ends within 3 days. */
export const Route = createFileRoute("/api/public/jobs/expiry-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { CRON_SECRET } = await workerBindings();
        const header = request.headers.get("authorization") ?? "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : "";
        if (!CRON_SECRET || token !== CRON_SECRET) {
          return jsonResponse({ error: "Akses ditolak." }, 401);
        }
        try {
          return jsonResponse({ success: true, ...(await sendDueReminders()) });
        } catch (error) {
          console.error("Expiry reminders failed", error);
          return jsonResponse({ success: false }, 500);
        }
      },
    },
  },
});
