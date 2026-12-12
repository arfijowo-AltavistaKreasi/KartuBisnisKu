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
          return errorResponse(error);
        }
      },
      POST: async ({ request }) => {
        try {
          const body = await readJsonBody(request);
          const action = body["action"];
          if (action === "register") return await registerUser(body);
          if (action === "login") return await loginUser(body);
          if (action === "logout") return await logoutUser(request);
          throw new HttpError("Aksi tidak dikenal.", 400);
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
