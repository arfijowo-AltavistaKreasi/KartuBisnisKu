import { createFileRoute } from "@tanstack/react-router";
import { deleteMyCard, loadPublicCard } from "@/lib/cards-d1.server";
import { requireSessionUser } from "@/lib/auth.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/cards/$slug")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const card = await loadPublicCard(params.slug);
          if (!card) return jsonResponse({ error: "Kartu tidak ditemukan." }, 404);
          return jsonResponse({ card });
        } catch (error) {
          return errorResponse(error);
        }
      },
      DELETE: async ({ request, params }) => {
        try {
          const user = await requireSessionUser(request);
          await deleteMyCard(user, params.slug);
          return jsonResponse({ success: true });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
