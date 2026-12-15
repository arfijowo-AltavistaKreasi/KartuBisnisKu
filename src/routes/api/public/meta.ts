import { createFileRoute } from "@tanstack/react-router";
import { hasAiConfig } from "@/lib/ai.server";
import { founderSlotsUsed } from "@/lib/auth.server";
import { jsonResponse, workerBindings } from "@/lib/d1";
import { FOUNDER_SLOTS } from "@/lib/templates";

/** Safe numbers for the price section when D1 is empty or unreachable. */
const DEFAULT_META = { founderSlotsUsed: 0, founderSlotsTotal: FOUNDER_SLOTS, aiEnabled: false };

/** True when the Worker has GEMINI_API_KEY, so the AI buttons can stay hidden or explain why. */
async function aiReady(): Promise<boolean> {
  try {
    const env = await workerBindings();
    return hasAiConfig(env);
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/public/meta")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const [used, aiEnabled] = await Promise.all([founderSlotsUsed(), aiReady()]);
          return jsonResponse({
            founderSlotsUsed: used,
            founderSlotsTotal: FOUNDER_SLOTS,
            aiEnabled,
          });
        } catch (error) {
          // A visitor must never see a failed request for public price data.
          console.error("Founder slot count unavailable", error);
          // Keep the AI status accurate even when the Founder count query fails.
          return jsonResponse({ ...DEFAULT_META, aiEnabled: await aiReady() });
        }
      },
    },
  },
});
