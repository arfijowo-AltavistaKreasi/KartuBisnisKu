import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { DEMO_CARDS } from "@/lib/cards";
import { cardUrl, SITE_URL } from "@/lib/brand";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

const TITLE = "Contoh Kartu Nama Digital Profesional & UMKM | KartuBisnisKu";
const DESCRIPTION =
  "Lihat contoh desain kartu nama digital profesional untuk UMKM, bisnis, dan personal branding di KartuBisnisKu, termasuk template Wayang dan wisata Nusantara. Praktis dibagikan via WhatsApp dan QR Code.";
const CANONICAL = `${SITE_URL}/sampelkartubisnisku`;
const OG_IMAGE = `${SITE_URL}/images/og-sampel-kartu.jpg`;
const OG_IMAGE_ALT =
  "Contoh kartu nama digital KartuBisnisKu dengan template Arjuna, Borobudur, dan Raja Ampat";

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${CANONICAL}#webpage`,
      url: CANONICAL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "id-ID",
      isPartOf: { "@type": "WebSite", name: "KartuBisnisKu", url: SITE_URL },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: DEMO_CARDS.map((card, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: cardUrl(card.slug),
          name: `${card.businessName} - ${card.role}`,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Contoh Kartu", item: CANONICAL },
      ],
    },
  ],
};

export const Route = createFileRoute("/sampelkartubisnisku")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: CANONICAL },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: OG_IMAGE_ALT },
      { property: "og:locale", content: "id_ID" },
      { property: "og:site_name", content: "KartuBisnisKu" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: CANONICAL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(JSON_LD) }],
  }),
  component: SampelKartuBisnisKu,
});

function SampelKartuBisnisKu() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content">
        <section className="mx-auto max-w-3xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
          <h1 className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
            Contoh Kartu Nama Digital Profesional &amp; UMKM
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-sm">
            Temukan inspirasi desain kartu nama digital yang rapi, modern, dan siap dipakai untuk
            bisnis Anda. Setiap contoh menunjukkan bagaimana informasi penting—nama, nomor WhatsApp,
            lokasi, katalog, hingga galeri foto—ditampilkan dalam satu tampilan yang mudah
            dibagikan.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            KartuBisnisKu membantu pelaku UMKM, pebisnis, dan profesional di Indonesia tampil lebih
            meyakinkan di mata pelanggan. Dengan satu link, pelanggan bisa langsung chat WA, lihat
            lokasi Maps, cek katalog, dan menyimpan kontak bisnis tanpa perlu install aplikasi.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Pilih template yang sesuai dengan karakter bisnis Anda, dari gaya minimalis, koleksi
            Wayang, hingga lokasi wisata Nusantara seperti Borobudur dan Raja Ampat. Lalu buat kartu
            Anda sendiri dalam hitungan menit. Semua contoh di bawah ini bisa Anda buka untuk
            melihat tampilan kartu aslinya.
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
