import { createFileRoute } from "@tanstack/react-router";
import { generateCustomTemplate } from "@/lib/ai.server";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/d1";

export const Route = createFileRoute("/api/ai/custom-template")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await readJsonBody(request);
          return jsonResponse(await generateCustomTemplate(request, body));
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
