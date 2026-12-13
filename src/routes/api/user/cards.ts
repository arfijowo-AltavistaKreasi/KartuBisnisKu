import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { myCardsOf } from "@/lib/cards-d1.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/user/cards")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireSessionUser(request);
          return jsonResponse({ cards: await myCardsOf(user) });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
