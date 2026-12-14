import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BusinessCard } from "@/components/BusinessCard";
import { apiRequest } from "@/lib/api";
import { trackCardEvent } from "@/lib/card-store";
import { buildVCard, DEMO_CARDS, type CardData } from "@/lib/cards";
import { getTemplate } from "@/lib/templates";

export const Route = createFileRoute("/k/$slug")({
  head: ({ params }) => {
    const demo = DEMO_CARDS.find((c) => c.slug === params.slug);
    const title = demo
      ? `${demo.businessName || demo.fullName} - KartuBisnisKu`
      : "Kartu Bisnis Digital - KartuBisnisKu";
    const description =
      demo?.description ?? "Chat WA, lihat lokasi, dan simpan kontak bisnis ini dalam 1 klik.";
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

function PublicCardPage() {
  const { slug } = Route.useParams();
  const demo = DEMO_CARDS.find((c) => c.slug === slug) ?? null;
  const query = useQuery({
    queryKey: ["public-card", slug],
    enabled: !demo,
    retry: false,
    queryFn: async () => {
      const payload = await apiRequest<{ card: CardData }>(
        `/api/cards/${encodeURIComponent(slug)}`,
      );
      return payload.card;
    },
  });

  const card = demo ?? query.data ?? null;
  // The QR Evergreen link adds ?src=qr, so that visit also counts as a QR scan.
  const fromQr =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("src") === "qr";

  useEffect(() => {
    if (!card) return;
    trackCardEvent(slug, "view");
    if (fromQr) trackCardEvent(slug, "qr_scan");
  }, [card, slug, fromQr]);

  if (!card && query.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Memuat kartu...</p>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="max-w-sm text-center">
          <h1 className="text-2xl font-bold text-foreground">
            {query.isError ? "Kartu tidak tersedia" : "Kartu tidak ditemukan"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {query.isError
              ? query.error instanceof Error
                ? query.error.message
                : "Kartu ini belum bisa dimuat. Coba muat ulang halaman."
              : "Alamat kartu ini belum terdaftar. Yuk buat kartu bisnismu sendiri."}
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

  const t = getTemplate(card.templateId);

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
          {card.businessName || card.fullName} - Kartu nama digital KartuBisnisKu
        </h1>
        <BusinessCard
          card={card}
          mode="live"
          onSaveContact={() => saveContact(card)}
          onAction={(type, label) => trackCardEvent(slug, "click", { button: type, label })}
          className="min-h-screen justify-start"
          {...(card.tier === "free"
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
