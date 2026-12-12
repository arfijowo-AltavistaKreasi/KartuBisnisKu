import { createFileRoute } from "@tanstack/react-router";
import { loadPublicCard } from "@/lib/cards-d1.server";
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
    },
  },
});
