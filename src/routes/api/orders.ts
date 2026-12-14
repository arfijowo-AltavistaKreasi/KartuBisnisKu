import { createFileRoute } from "@tanstack/react-router";
import { requestUpgradeForUser } from "@/lib/auth.server";
import { ensureAdminTables } from "@/lib/admin-d1";
import { getDB, errorResponse, jsonResponse, readJsonBody } from "@/lib/d1";

export const Route = createFileRoute("/api/orders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const db = await getDB();
          await ensureAdminTables(db);
          const result = await requestUpgradeForUser(request, await readJsonBody(request));
          return jsonResponse({
            success: true,
            id: result.order.idOrder,
            id_order: result.order.idOrder,
            order: result.order,
          });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
