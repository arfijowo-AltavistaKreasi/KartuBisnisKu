import { createFileRoute } from "@tanstack/react-router";
import { requireSessionUser } from "@/lib/auth.server";
import { publishCardFromRequest } from "@/lib/cards-d1.server";
import { getDB, errorResponse, jsonResponse, readJsonBody } from "@/lib/d1";
import { activeTier } from "@/lib/pricing";
import type { CardData } from "@/lib/cards";

export const Route = createFileRoute("/api/user/card-versions")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireSessionUser(request);
          const url = new URL(request.url);
          const slug = (url.searchParams.get("slug") ?? "").trim();
          if (!slug) throw new Error("Slug kartu wajib diisi.");
          const db = await getDB();
          const owned = await db
            .prepare("SELECT slug FROM public_cards WHERE slug = ? AND owner_id = ?")
            .bind(slug, user.id)
            .first<{ slug: string }>();
          if (!owned) throw new Error("Kartu tidak ditemukan.");
          const rows = await db
            .prepare(
              "SELECT id, data, created_at FROM card_versions WHERE slug = ? ORDER BY created_at DESC LIMIT 20",
            )
            .bind(slug)
            .all<{ id: string; data: string; created_at: string }>();
          const versions = (rows.results ?? []).map((row) => {
            let label = "Versi sebelumnya";
            try {
              const parsed = JSON.parse(row.data) as { businessName?: string; fullName?: string };
              label = (parsed.businessName || parsed.fullName || "Kartu").trim() || label;
            } catch {
              // Keep the fallback label.
            }
            return { id: row.id, createdAt: row.created_at, label };
          });
          return jsonResponse({ versions });
        } catch (error) {
          return errorResponse(error);
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await requireSessionUser(request);
          const body = await readJsonBody(request);
          const slug = typeof body["slug"] === "string" ? body["slug"].trim() : "";
          const versionId = typeof body["versionId"] === "string" ? body["versionId"].trim() : "";
          if (!slug || !versionId) throw new Error("Data pemulihan belum lengkap.");
          const db = await getDB();
          const owned = await db
            .prepare("SELECT slug FROM public_cards WHERE slug = ? AND owner_id = ?")
            .bind(slug, user.id)
            .first<{ slug: string }>();
          if (!owned) throw new Error("Kartu tidak ditemukan.");
          const plan = activeTier({ tier: user.tier, expiresAt: user.expiresAt });
          if (plan === "free")
            throw new Error("Riwayat versi tersedia untuk paket PRO dan SUPER PRO.");
          const version = await db
            .prepare("SELECT data FROM card_versions WHERE id = ? AND slug = ?")
            .bind(versionId, slug)
            .first<{ data: string }>();
          if (!version?.data) throw new Error("Versi tidak ditemukan.");
          let card: CardData;
          try {
            card = JSON.parse(version.data) as CardData;
          } catch {
            throw new Error("Data versi tidak valid.");
          }
          const cookie = request.headers.get("cookie") ?? "";
          const synthetic = new Request(request.url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Cookie: cookie },
            body: JSON.stringify({ card, slug }),
          });
          const result = await publishCardFromRequest(synthetic);
          return jsonResponse({ success: true, ...result });
        } catch (error) {
          return errorResponse(error);
        }
      },
    },
  },
});
