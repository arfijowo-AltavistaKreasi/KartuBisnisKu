import { createFileRoute } from "@tanstack/react-router";
import { founderSlotsUsed } from "@/lib/auth.server";
import { jsonResponse } from "@/lib/d1";
import { FOUNDER_SLOTS } from "@/lib/templates";

/** Safe numbers for the price section when D1 is empty or unreachable. */
const DEFAULT_META = { founderSlotsUsed: 0, founderSlotsTotal: FOUNDER_SLOTS };

export const Route = createFileRoute("/api/public/meta")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const used = await founderSlotsUsed();
          return jsonResponse({ founderSlotsUsed: used, founderSlotsTotal: FOUNDER_SLOTS });
        } catch (error) {
          // A visitor must never see a failed request for public price data.
          console.error("Founder slot count unavailable", error);
          return jsonResponse(DEFAULT_META);
        }
      },
    },
  },
});
