import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Contact, Instagram, MapPin, MessageCircle, ShoppingBag } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { BRAND_INSTAGRAM_URL } from "@/lib/brand";
import { DEMO_CARDS } from "@/lib/cards";

const TITLE = "KartuBisnisKu - Satu Link Untuk Semua Bisnismu";
const DESCRIPTION =
  "Ganti kartu nama kertas dengan KartuBisnisKu. Pelanggan bisa Chat WA, Lihat Katalog, Lihat Lokasi, dan Simpan Kontakmu dalam 1 klik.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const INSTAGRAM_URL = BRAND_INSTAGRAM_URL;

const BENEFITS = [
  { icon: MessageCircle, label: "Chat WA" },
  { icon: ShoppingBag, label: "Lihat Katalog" },
  { icon: MapPin, label: "Lihat Lokasi" },
  { icon: Contact, label: "Simpan Kontak" },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent),transparent)]"
          />
          <div className="relative mx-auto max-w-3xl px-5 pb-14 pt-12 text-center sm:pt-20">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-secondary-foreground">
              <span className="size-2 rounded-full bg-gold" aria-hidden />
              Kartu Nama Digital untuk UMKM Indonesia
            </p>
            <h1 className="mt-6 text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
              Satu Link Untuk <span className="text-primary">Semua Bisnismu</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ganti kartu nama kertas dengan KartuBisnisKu. Pelanggan bisa langsung Chat WA, Lihat
              Katalog, Lihat Lokasi, dan Simpan Kontakmu dalam 1 klik.
            </p>
            <div className="mt-8">
              <Link
                to="/buat"
                className="inline-flex h-16 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground shadow-cta transition-transform hover:bg-primary/90 active:scale-[0.98]"
              >
                Buat Kartu Gratis
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              <p className="mt-3 text-sm text-muted-foreground">
                Gratis, jadi dalam 2 menit. Tanpa install aplikasi.
              </p>
            </div>
            <ul className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-2 sm:max-w-none sm:grid-cols-4">
              {BENEFITS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-3 text-sm font-medium text-foreground"
                >
                  <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20" aria-labelledby="contoh">
          <div className="text-center">
            <h2
              id="contoh"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Contoh Kartu
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Ketuk salah satu untuk melihat kartu aslinya.
            </p>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_CARDS.map((card) => (
              <Link
                key={card.slug}
                to="/k/$slug"
                params={{ slug: card.slug }}
                aria-label={`Lihat kartu ${card.businessName}`}
                className="group mx-auto block w-full max-w-sm overflow-hidden rounded-[2rem] border border-border shadow-card transition-transform hover:-translate-y-1"
              >
                <BusinessCard card={card} mode="preview" size="compact" className="h-full" />
              </Link>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link
              to="/buat"
              className="inline-flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-bold text-primary-foreground shadow-cta transition-transform hover:bg-primary/90 active:scale-[0.98]"
            >
              Buat Kartu Gratis
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t-2 border-gold bg-primary px-5 py-8 text-center text-sm text-primary-foreground/80">
        <p>
          KartuBisnisKu oleh <span className="font-semibold text-gold">AltavistaKreasi</span>
        </p>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram KartuBisnisKu"
          className="mt-4 inline-flex size-12 items-center justify-center rounded-full border border-gold/60 text-gold transition-colors hover:bg-gold hover:text-gold-foreground"
        >
          <Instagram className="size-6" aria-hidden />
        </a>
      </footer>
    </div>
  );
}
