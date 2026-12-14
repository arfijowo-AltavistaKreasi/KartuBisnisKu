import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { deleteMyCardFromRequest, myCardOf, saveMyCard } from "@/lib/cards-d1.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/user/card")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireSessionUser(request);
          return jsonResponse({ card: await myCardOf(user) });
        } catch (error) {
          return errorResponse(error);
        }
      },
      POST: async ({ request }) => {
        try {
          return jsonResponse(await saveMyCard(request));
        } catch (error) {
          return errorResponse(error);
        }
      },
      DELETE: async ({ request }) => {
        try {
          await deleteMyCardFromRequest(request);
          return jsonResponse({ success: true });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
