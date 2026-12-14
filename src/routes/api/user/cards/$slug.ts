import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { deleteMyCard } from "@/lib/cards-d1.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/user/cards/$slug")({
  server: {
    handlers: {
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
