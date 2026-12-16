import { useEffect } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { BusinessCard } from "@/components/BusinessCard";
import { trackCardEvent } from "@/lib/card-store";
import { cardUrl, SITE_URL } from "@/lib/brand";
import { buildVCard, DEMO_CARDS, linkHref, normalizeWhatsApp, type CardData } from "@/lib/cards";
import { getTemplate } from "@/lib/templates";
import { isReservedSlug } from "@/lib/slugs";

const loadCardServer = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    const slug = data as string;
    // Demo cards are built in, so they open even when the database is not reachable.
    const demo = DEMO_CARDS.find((card) => card.slug === slug);
    if (demo) return { card: demo };
    const { resolveSlugRedirect, loadPublicCard } = await import("@/lib/cards-d1.server");
    const target = await resolveSlugRedirect(slug);
    if (target && target !== slug) return { redirect: target };
    const card = await loadPublicCard(slug);
    return { card };
  });

/** Absolute image URL for Open Graph; uploaded data URLs cannot be used by crawlers. */
function socialImage(card: CardData): string {
  const photo = card.photo.trim();
  if (/^https?:\/\//i.test(photo)) return photo;
  if (photo.startsWith("/") && !photo.startsWith("//")) return `${SITE_URL}${photo}`;
  return `${SITE_URL}/favicon.png`;
}

/** Schema.org LocalBusiness (or Person) for the public card. */
function cardJsonLd(card: CardData, url: string, image: string): Record<string, unknown> {
  const businessName = card.businessName.trim();
  const ownerName = card.fullName.trim();
  const name = businessName || ownerName;
  const sameAs: string[] = [];
  let telephone = "";
  let email = "";
  for (const link of card.links) {
    const href = linkHref(link, card);
    if (!href) continue;
    if (link.type === "wa") telephone = `+${normalizeWhatsApp(link.value)}`;
    else if (link.type === "email") email = link.value.trim();
    else if (link.type !== "contact" && link.type !== "custom") sameAs.push(href);
  }
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": businessName ? "LocalBusiness" : "Person",
    name,
    description:
      card.description.trim() ||
      `${name}${card.role.trim() ? ` - ${card.role.trim()}` : ""}. Kartu nama digital resmi.`,
    url,
    image,
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(card.hours.trim() ? { openingHours: card.hours.trim() } : {}),
  };
  if (businessName && ownerName) data["founder"] = { "@type": "Person", name: ownerName };
  if (card.role.trim()) data["jobTitle"] = card.role.trim();
  return data;
}

export const Route = createFileRoute("/$slug")({
  // Always read the latest card data from D1, never a stale copy.
  headers: () => ({ "Cache-Control": "no-store" }),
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
    const slug = loaderData?.slug ?? "";
    const url = slug ? cardUrl(slug) : SITE_URL;
    const businessName = card?.businessName.trim() ?? "";
    const ownerName = card?.fullName.trim() ?? "";
    const role = card?.role.trim() ?? "";
    const titleName = card
      ? businessName && ownerName && businessName.toLowerCase() !== ownerName.toLowerCase()
        ? `${businessName} - ${ownerName}`
        : ownerName && role
          ? `${ownerName} - ${role}`
          : ownerName || businessName || role
      : "";
    const title = titleName
      ? `${titleName} | KartuBisnisKu`
      : "Kartu Bisnis Digital | KartuBisnisKu";
    const description = card
      ? card.description.trim() ||
        `Hubungi ${titleName || "bisnis ini"} lewat WhatsApp, lihat lokasi, simpan kontak, dan buka semua link resminya di KartuBisnisKu.`
      : "Chat WA, lihat lokasi, dan simpan kontak bisnis ini dalam 1 klik.";
    const image = card ? socialImage(card) : `${SITE_URL}/favicon.png`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:image", content: image },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: card
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify(cardJsonLd(card, url, image)),
            },
          ]
        : [],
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
          Alamat kartu ini belum terdaftar. Yuk buat kartu bisnis Anda sendiri.
        </p>
        <Link
          to="/buat"
          className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground"
        >
          Buat Kartu Bisnis Anda Gratis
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
  const aboutName = resolvedCard.businessName.trim() || resolvedCard.fullName.trim();
  const aboutRole = resolvedCard.role.trim();
  const aboutHours = resolvedCard.hours.trim();
  const aboutDescription =
    resolvedCard.description.trim() ||
    `${aboutName}${aboutRole ? ` adalah ${aboutRole}` : ""}. Simpan kontak, lihat lokasi, dan buka semua link resmi ${aboutName} di halaman kartu digital ini.`;
  const aboutFooter = (
    <>
      <section
        className="mt-6 w-full rounded-2xl border p-4 text-left"
        style={{ borderColor: t.buttonBorder }}
        aria-labelledby="tentang-kartu"
      >
        <h2 id="tentang-kartu" className="text-sm font-bold" style={{ color: t.accent ?? t.text }}>
          Tentang {aboutName}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: t.muted }}>
          {aboutDescription}
        </p>
        <dl className="mt-2.5 grid gap-1 text-xs" style={{ color: t.text }}>
          {aboutRole && (
            <div>
              <dt className="inline font-semibold">Bidang usaha: </dt>
              <dd className="inline">{aboutRole}</dd>
            </div>
          )}
          {aboutHours && (
            <div>
              <dt className="inline font-semibold">Jam operasional: </dt>
              <dd className="inline">{aboutHours}</dd>
            </div>
          )}
          {resolvedCard.businessName.trim() && resolvedCard.fullName.trim() && (
            <div>
              <dt className="inline font-semibold">Pemilik: </dt>
              <dd className="inline">{resolvedCard.fullName.trim()}</dd>
            </div>
          )}
        </dl>
      </section>
      {resolvedCard.tier === "free" && (
        <Link
          to="/buat"
          className="mt-4 inline-flex min-h-9 items-center rounded-full border px-4 text-xs font-semibold"
          style={{ borderColor: t.buttonBorder, color: t.text }}
        >
          Buat Kartu Seperti Ini - Gratis
        </Link>
      )}
    </>
  );

  return (
    <div
      className="flex min-h-screen justify-center overflow-x-hidden px-4 py-5"
      style={{ background: t.background }}
    >
      {demo && (
        <Link
          to="/"
          className="fixed left-3 top-3 z-50 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-foreground shadow-md backdrop-blur"
        >
          ← Kembali ke Halaman Utama
        </Link>
      )}
      <main className="mx-auto w-full max-w-[420px]">
        <h1 className="sr-only">
          {resolvedCard.businessName || resolvedCard.fullName} - Kartu nama digital KartuBisnisKu
        </h1>
        <BusinessCard
          card={resolvedCard}
          mode="live"
          size="public"
          onSaveContact={() => saveContact(resolvedCard)}
          onAction={(type, label) => trackCardEvent(slug, "click", { button: type, label })}
          className="min-h-[calc(100vh-2.5rem)] w-full justify-start overflow-hidden rounded-3xl shadow-[0_12px_32px_rgba(0,0,0,0.1)]"
          footer={aboutFooter}
        />
      </main>
    </div>
  );
}
