import { createFileRoute } from "@tanstack/react-router";
import { trackCardEvent } from "@/lib/cards-d1.server";
import { errorResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/cards/track")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await trackCardEvent(request);
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
