import { createFileRoute } from "@tanstack/react-router";
import { generateCopy } from "@/lib/ai.server";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/d1";

export const Route = createFileRoute("/api/ai/copywrite")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await readJsonBody(request);
          return jsonResponse(await generateCopy(request, body));
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
