import { createFileRoute } from "@tanstack/react-router";
import { founderSlotsUsed } from "@/lib/auth.server";
import { jsonResponse, workerBindings } from "@/lib/d1";
import { FOUNDER_SLOTS } from "@/lib/templates";

/** Safe numbers for the price section when D1 is empty or unreachable. */
const DEFAULT_META = { founderSlotsUsed: 0, founderSlotsTotal: FOUNDER_SLOTS, aiEnabled: false };

/** True when the Worker has GEMINI_API_KEY, so the AI buttons can stay hidden or explain why. */
async function aiReady(): Promise<boolean> {
  try {
    const env = await workerBindings();
    return Boolean(
      env.Gemini_API_Key_New ||
      env.GEMINI_API_KEY ||
      env.KartuBisnisKu_2 ||
      env.KartuBisnisKu_3 ||
      env.KartuBisnisKu_4 ||
      env.GROQ_API_KEY ||
      env.Groq_API_Key ||
      env.OPENROUTER_API_KEY ||
      env.NVIDIA_API_KEY ||
      env.AI,
    );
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
          return jsonResponse(DEFAULT_META);
        }
      },
    },
  },
});
