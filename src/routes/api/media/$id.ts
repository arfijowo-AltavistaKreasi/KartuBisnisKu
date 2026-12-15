import { createFileRoute } from "@tanstack/react-router";
import { errorResponse } from "@/lib/d1";
import { serveMedia } from "@/lib/media.server";

export const Route = createFileRoute("/api/media/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          return await serveMedia(params.id);
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
