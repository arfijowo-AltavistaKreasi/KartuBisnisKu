import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BusinessCard } from "@/components/BusinessCard";
import { buildVCard, DEMO_CARDS, loadCard, type CardData } from "@/lib/cards";
import { getTemplate } from "@/lib/templates";

export const Route = createFileRoute("/k/$slug")({
  head: ({ params }) => {
    const demo = DEMO_CARDS.find((c) => c.slug === params.slug);
    const title = demo ? `${demo.businessName} - KartuBisnisKu` : "Kartu Bisnis Digital - KartuBisnisKu";
    const description = demo?.description ?? "Chat WA, lihat lokasi, dan simpan kontak bisnis ini dalam 1 klik.";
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
  // Demo cards are known on the server; cards made on this device are read after load.
  const demo = DEMO_CARDS.find((c) => c.slug === slug) ?? null;
  const [stored, setStored] = useState<CardData | null | undefined>(undefined);

  useEffect(() => {
    setStored(loadCard(slug));
  }, [slug]);

  const card = demo ?? stored;

  if (card === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Memuat kartu...</p>
      </div>
    );
  }

  if (card === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="max-w-sm text-center">
          <h1 className="text-2xl font-bold text-foreground">Kartu tidak ditemukan</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Kartu ini belum ada di perangkat ini. Yuk buat kartu bisnismu sendiri.
          </p>
          <Link
            to="/buat"
            className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground"
          >
            Buat Kartu Gratis
          </Link>
        </div>
      </div>
    );
  }

  const t = getTemplate(card.templateId);

  return (
    <div className="flex min-h-screen justify-center" style={{ background: t.background }}>
      <main className="w-full max-w-md">
        <BusinessCard
          card={card}
          mode="live"
          onSaveContact={() => saveContact(card)}
          className="min-h-screen justify-start"
          footer={
            <div className="mt-10 flex flex-col items-center gap-3" style={{ fontFamily: "var(--font-inter)" }}>
              <Link
                to="/buat"
                className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold"
                style={{ borderColor: t.buttonBorder, color: t.text }}
              >
                Buat Kartu Seperti Ini - Gratis
              </Link>
              <p className="text-xs" style={{ color: t.muted }}>
                Dibuat dengan KartuBisnisKu oleh AltavistaKreasi
              </p>
            </div>
          }
        />
      </main>
    </div>
  );
}
