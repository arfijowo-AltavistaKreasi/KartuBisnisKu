import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { sendDueReminders } from "@/lib/membership-emails.server";

/** Called once a day by the schedule: emails users whose plan ends within 3 days. */
export const Route = createFileRoute("/api/public/jobs/expiry-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        try {
          return Response.json({ success: true, ...(await sendDueReminders()) });
        } catch (error) {
          console.error("Expiry reminders failed", error);
          return Response.json({ success: false }, { status: 500 });
        }
      },
    },
  },
});
