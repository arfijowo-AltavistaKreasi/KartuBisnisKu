import { createFileRoute } from "@tanstack/react-router";
import { founderSlotsUsed } from "@/lib/auth.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/public/meta")({
  server: {
    handlers: {
      GET: async () => {
        try {
          return jsonResponse({ founderUsed: await founderSlotsUsed() });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
