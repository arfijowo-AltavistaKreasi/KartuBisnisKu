import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { cardStatsOf } from "@/lib/cards-d1.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/cards/stats")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const slug = new URL(request.url).searchParams.get("slug") ?? undefined;
          return jsonResponse(await cardStatsOf(await requireSessionUser(request), slug));
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
