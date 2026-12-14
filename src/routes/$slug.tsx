import { useEffect } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { BusinessCard } from "@/components/BusinessCard";
import { trackCardEvent } from "@/lib/card-store";
import { buildVCard, DEMO_CARDS, type CardData } from "@/lib/cards";
import { getTemplate } from "@/lib/templates";
import { isReservedSlug } from "@/lib/slugs";

const loadCardServer = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    const slug = data as string;
    const { resolveSlugRedirect, loadPublicCard } = await import("@/lib/cards-d1.server");
    const target = await resolveSlugRedirect(slug);
    if (target && target !== slug) return { redirect: target };
    const card = await loadPublicCard(slug);
    return { card };
  });

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    if (isReservedSlug(params.slug)) throw notFound();
    const result = await loadCardServer({ data: params.slug });
    if (result.redirect) {
      throw redirect({ to: "/$slug", params: { slug: result.redirect }, statusCode: 301 });
    }
    if (!result.card) throw notFound();
    return { card: result.card as CardData, slug: params.slug };
  },
  head: ({ loaderData }) => {
    const card = loaderData?.card;
    const title = card
      ? `${card.businessName || card.fullName} - KartuBisnisKu`
      : "Kartu Bisnis Digital - KartuBisnisKu";
    const description =
      card?.description ?? "Chat WA, lihat lokasi, dan simpan kontak bisnis ini dalam 1 klik.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: PublicCardPage,
  notFoundComponent: NotFoundCard,
});

function saveContact(card: CardData) {
  const blob = new Blob([buildVCard(card)], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${card.slug || "kontak"}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function NotFoundCard() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-bold text-foreground">Kartu tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Alamat kartu ini belum terdaftar. Yuk buat kartu bisnismu sendiri.
        </p>
        <Link
          to="/buat"
          className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground"
        >
          Buat Kartu Bisnismu Gratis
        </Link>
      </div>
    </div>
  );
}

function PublicCardPage() {
  const { card, slug } = Route.useLoaderData();
  const demo = DEMO_CARDS.find((c) => c.slug === slug) ?? null;
  const resolvedCard = demo ?? card;

  const fromQr =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("src") === "qr";

  useEffect(() => {
    if (!resolvedCard) return;
    trackCardEvent(slug, "view");
    if (fromQr) trackCardEvent(slug, "qr_scan");
  }, [resolvedCard, slug, fromQr]);

  if (!resolvedCard) {
    return <NotFoundCard />;
  }

  const t = getTemplate(resolvedCard.templateId);

  return (
    <div className="flex min-h-screen justify-center" style={{ background: t.background }}>
      {demo && (
        <Link
          to="/"
          className="fixed left-4 top-4 z-50 inline-flex items-center gap-1 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-zinc-900 shadow-md backdrop-blur"
        >
          ← Kembali ke Halaman Utama
        </Link>
      )}
      <main className="w-full max-w-md">
        <h1 className="sr-only">
          {resolvedCard.businessName || resolvedCard.fullName} - Kartu nama digital KartuBisnisKu
        </h1>
        <BusinessCard
          card={resolvedCard}
          mode="live"
          onSaveContact={() => saveContact(resolvedCard)}
          onAction={(type, label) => trackCardEvent(slug, "click", { button: type, label })}
          className="min-h-screen justify-start"
          {...(resolvedCard.tier === "free"
            ? {
                footer: (
                  <Link
                    to="/buat"
                    className="mt-10 inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold"
                    style={{ borderColor: t.buttonBorder, color: t.text }}
                  >
                    Buat Kartu Seperti Ini - Gratis
                  </Link>
                ),
              }
            : {})}
        />
      </main>
    </div>
  );
}
