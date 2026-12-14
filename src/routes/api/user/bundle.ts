import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { requestBundleForUser } from "@/lib/auth.server";
import { errorResponse, jsonResponse } from "@/lib/d1";

export const Route = createFileRoute("/api/user/bundle")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const result = await requestBundleForUser(
            request,
            (await request.json()) as Record<string, unknown>,
          );
          return jsonResponse(result);
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
