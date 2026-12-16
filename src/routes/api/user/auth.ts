import { createFileRoute } from "@tanstack/react-router";
import { accountState, loginUser, logoutUser, registerUser } from "@/lib/auth.server";
import { errorResponse, HttpError, jsonResponse, readJsonBody } from "@/lib/d1";

export const Route = createFileRoute("/api/user/auth")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return jsonResponse(await accountState(request));
        } catch (error) {
          // A signed-out visitor or an empty database is not an error: answer as a guest.
          console.error("Account state unavailable", error);
          return jsonResponse({ user: null, membership: null, founderUsed: 0 });
        }
      },
      POST: async ({ request }) => {
        try {
          const body = await readJsonBody(request);
          const action = body["action"];
          if (action === "register") return await registerUser(request, body);
          if (action === "login") return await loginUser(request, body);
          if (action === "logout") return await logoutUser(request);
          throw new HttpError("Aksi tidak dikenal.", 400);
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
