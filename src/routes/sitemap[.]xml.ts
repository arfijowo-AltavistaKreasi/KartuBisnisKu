import { createFileRoute } from "@tanstack/react-router";
import { cardUrl, SITE_URL } from "@/lib/brand";
import { getDB } from "@/lib/d1";

/** Public pages that search engines should index, with their priority. */
const STATIC_PAGES: { path: string; priority: string }[] = [
  { path: "/", priority: "1.0" },
  { path: "/buat", priority: "0.9" },
  { path: "/sampelkartubisnisku", priority: "0.9" },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function entry(loc: string, priority: string, lastmod?: string): string {
  const lines = [`    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
  lines.push(`    <priority>${priority}</priority>`);
  return `  <url>\n${lines.join("\n")}\n  </url>`;
}

interface CardRow {
  slug: string;
  updated_at: string;
}

/** Active public cards, newest first. A failed DB read must not break the sitemap. */
async function activeCards(): Promise<CardRow[]> {
  try {
    const db = await getDB();
    const result = await db
      .prepare(
        `SELECT slug, updated_at FROM public_cards
         WHERE status = 'active'
         ORDER BY updated_at DESC
         LIMIT 5000`,
      )
      .all<CardRow>();
    return result.results ?? [];
  } catch (error) {
    console.error("Sitemap card query failed", error);
    return [];
  }
}

function sitemapXml(cards: CardRow[]): string {
  const urls = [
    ...STATIC_PAGES.map((page) => entry(`${SITE_URL}${page.path}`, page.priority)),
    ...cards.map((card) => entry(cardUrl(card.slug), "0.8", card.updated_at)),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    `  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"`,
    `  xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">`,
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const xml = sitemapXml(await activeCards());
        return new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
