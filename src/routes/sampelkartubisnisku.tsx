import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { DEMO_CARDS } from "@/lib/cards";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

const TITLE = "Contoh Kartu Bisnis Digital - KartuBisnisKu";
const DESCRIPTION =
  "Lihat contoh kartu nama digital profesional KartuBisnisKu. Inspirasi desain untuk UMKM, pebisnis, dan profesional Indonesia, dengan fitur Chat WA, Maps, katalog, dan simpan kontak dalam satu klik.";

export const Route = createFileRoute("/sampelkartubisnisku")({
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
  component: SampelKartuBisnisKu,
});

function SampelKartuBisnisKu() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-3xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
          <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            Contoh Kartu Bisnis Digital Profesional
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Temukan inspirasi desain kartu nama digital yang rapi, modern, dan siap dipakai untuk
            bisnis Anda. Setiap contoh menunjukkan bagaimana informasi penting—nama, nomor WhatsApp,
            lokasi, katalog, hingga galeri foto—ditampilkan dalam satu tampilan yang mudah
            dibagikan.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            KartuBisnisKu membantu pelaku UMKM, pebisnis, dan profesional di Indonesia tampil lebih
            meyakinkan di mata pelanggan. Dengan satu link, pelanggan bisa langsung chat WA, lihat
            lokasi Maps, cek katalog, dan menyimpan kontak bisnis tanpa perlu install aplikasi.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Pilih template yang sesuai dengan karakter bisnismu, lalu buat kartumu sendiri dalam
            hitungan menit. Semua contoh di bawah ini bisa kamu buka untuk melihat tampilan kartu
            aslinya.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-labelledby="contoh-h">
          <div className="text-center">
            <h2
              id="contoh-h"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Contoh Kartu
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Ketuk salah satu untuk melihat kartu aslinya.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DEMO_CARDS.map((card) => (
              <Link
                key={card.slug}
                to="/$slug"
                params={{ slug: card.slug }}
                aria-label={`Lihat kartu ${card.businessName}`}
                className="group mx-auto block w-full max-w-sm overflow-hidden rounded-3xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
              >
                <BusinessCard card={card} mode="preview" size="compact" className="h-full" />
              </Link>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              to="/buat"
              search={{ tier: "free" }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-black px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-black active:scale-[0.98]"
            >
              Buat Kartu Gratis
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <ScrollToTopButton className="bottom-5 right-4" />
    </div>
  );
}
