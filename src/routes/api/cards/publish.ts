import { createFileRoute } from "@tanstack/react-router";
import { publishCardFromRequest } from "@/lib/cards-d1.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/cards/publish")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return jsonResponse({ success: true, ...(await publishCardFromRequest(request)) });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
