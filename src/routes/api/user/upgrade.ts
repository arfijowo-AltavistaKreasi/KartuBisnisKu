import { createFileRoute } from "@tanstack/react-router";
import { accountState, requestUpgradeForUser } from "@/lib/auth.server";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/d1";

export const Route = createFileRoute("/api/user/upgrade")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { order } = await requestUpgradeForUser(request, await readJsonBody(request));
          return jsonResponse({ ...(await accountState(request)), order });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
