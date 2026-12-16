import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Contact,
  Images,
  Mail,
  MapPin,
  MessageCircle,
  QrCode,
  ShoppingBag,
  Store,
} from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Promo58Badge, PromoCountdown, PromoTerms } from "@/components/Promo";
import { formatRupiah } from "@/lib/pricing";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { BRAND_EMAIL, BRAND_SLOGAN, BRAND_WA_LABEL, BRAND_WA_NUMBER } from "@/lib/brand";
import { DEMO_CARDS } from "@/lib/cards";
import { FREE_PERKS, PLAN_DURATION, PLANS } from "@/lib/templates";
import { cn } from "@/lib/utils";

const TITLE = `KartuBisnisKu - ${BRAND_SLOGAN}`;
const DESCRIPTION = `${BRAND_SLOGAN}. Kartu nama digital dari AltavistaKreasi: pelanggan bisa Chat WA, lihat Maps, cek katalog, dan simpan kontakmu dalam 1 klik. Paket FREE gratis selamanya.`;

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

const WA_URL = `https://wa.me/${BRAND_WA_NUMBER}`;

const BENEFITS = [
  {
    icon: MessageCircle,
    label: "Chat WA",
    note: "Pelanggan langsung tersambung.",
    tone: "bg-accent text-primary",
  },
  {
    icon: ShoppingBag,
    label: "Lihat Katalog",
    note: "Pamerkan produk tanpa ribet.",
    tone: "bg-accent text-gold-foreground",
  },
  {
    icon: MapPin,
    label: "Lihat Lokasi",
    note: "Maps terbuka dalam 1 ketukan.",
    tone: "bg-muted text-primary",
  },
  {
    icon: Contact,
    label: "Simpan Kontak",
    note: "Nomor masuk ke HP pelanggan.",
    tone: "bg-muted text-primary",
  },
  {
    icon: Images,
    label: "Galeri Foto",
    note: "Pamerkan sampai 6 foto produk.",
    tone: "bg-muted text-primary",
  },
  {
    icon: QrCode,
    label: "QR Code",
    note: "Scan kartu, profilmu langsung terbuka.",
    tone: "bg-muted text-foreground",
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Apa itu KartuBisnisKu?",
    a: "Kartu Nama Digital asli Indonesia, produk dari AltavistaKreasi, yang berfungsi menggantikan Kartu Nama model lama. Berfungsi untuk memudahkan pelanggan menghubungi WhatsApp & Sosmed, melihat lokasi Maps, mengecek Katalog Produk, hingga menyimpan Kontak Bisnis dalam satu klik, proses pembuatan kartu digital tidak sampai 10 menit, dan tidak perlu install aplikasi.",
  },
  {
    q: "Apakah paket FREE benar-benar gratis selamanya?",
    a: "Ya, paket FREE gratis selamanya tanpa biaya bulanan atau tahunan. Namun, kartu paket FREE tidak dapat diedit setelah diterbitkan (terkunci) dan hanya mendukung 3 template dasar.",
  },
  {
    q: "Apa itu PROMO58 dan sampai kapan berlakunya?",
    a: "PROMO58 adalah harga spesial peluncuran untuk 58 pengguna pertama (Founder). Kamu bisa mendapatkan paket PRO hanya Rp 14.900/tahun (harga normal Rp 29.000/tahun) dan SUPER PRO hanya Rp 24.900/tahun (harga normal Rp 49.000/tahun) selama slot kuota 58 masih tersedia hingga 28 Februari 2027.",
  },
  {
    q: "Apakah harga PRO dan SUPER PRO dibayar per bulan atau per tahun?",
    a: "Semua paket berbayar (PRO & SUPER PRO) dibayar per tahun (1 kali bayar untuk masa aktif 365 hari penuh), bukan biaya langganan bulanan.",
  },
  {
    q: "Apa bedanya QR Code biasa dengan QR Code Khusus yang Bisa Diubah Isinya Kapan Saja?",
    a: "QR Code Khusus yang Bisa Diubah Isinya Kapan Saja hanya ada di paket SUPER PRO. QR ini mengarah ke link permanen kartumu (kartubisnisku.my.id/k/namabisnis). Artinya, jika suatu saat kamu mengganti nomor WA, foto, atau desain kartu di halaman Kelola Akun, QR Code yang sudah terlanjur dicetak di kemasan atau spanduk tidak perlu diganti. Paket PRO mendapat tombol link, 9 template, galeri 3 foto, dan warna tombol, tanpa QR.",
  },
  {
    q: "Apakah pilihan template kartu akan bertambah di masa depan?",
    a: "Ya, tim AltavistaKreasi akan terus menambahkan desain template baru secara berkala untuk semua tingkatan paket (FREE, PRO, maupun SUPER PRO).",
  },
  {
    q: "Siapa saja yang cocok menggunakan kartu nama digital KartuBisnisKu?",
    a: "KartuBisnisKu dirancang fleksibel untuk berbagai profesi dan skala usaha di Indonesia—mulai dari pelaku UMKM, pemilik kafe & kuliner, fotografer, makeup artist (MUA), content creator, influencer, tim sales & marketing, hingga tenaga profesional seperti dokter, konsultan, dan pengacara. Sebagai produk asli karya anak bangsa, tampilannya disesuaikan dengan kebiasaan pelanggan Indonesia yang mengutamakan kemudahan akses WhatsApp dan lokasi Maps dalam satu klik.",
  },
];

const CTA_DARK =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-black active:scale-[0.98]";
const CTA_SECONDARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-border/90 bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.98]";
const SURFACE =
  "rounded-3xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)]";

function Index() {
  const [showPromoTerms, setShowPromoTerms] = useState(false);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-3xl px-5 pb-12 pt-12 text-center sm:pt-16">
          <p className="mx-auto inline-flex min-h-[36px] items-center gap-2 rounded-full border border-black/[0.06] bg-white px-4 py-1.5 text-xs font-semibold text-muted-foreground shadow-xs min-[390px]:min-h-[23px] sm:min-h-[27px] lg:min-h-[30px]">
            <span className="size-2 rounded-full bg-primary" aria-hidden />
            Kartu Nama Digital untuk UMKM, Bisnis, dan Jasa Freelance Indonesia.
          </p>
          <h1 className="mt-6 min-h-[122px] text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground min-[360px]:min-h-[91px] sm:min-h-[141px] lg:min-h-[156px]">
            Kartu Nama Digital <span className="text-primary">asli Indonesia</span> dengan Link in
            Bio dan QR Code.
          </h1>
          <p className="mx-auto mt-5 min-h-[61px] max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:min-h-[80px] sm:text-lg lg:min-h-[88px]">
            Ganti kartu nama kertas dengan KartuBisnisKu.
            <br />
            Pelanggan bisa langsung Chat WA, Lihat Katalog, Lihat Lokasi, dan Simpan Kontakmu dalam
            1 klik.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/buat"
              search={{ tier: "free" }}
              className={cn(CTA_DARK, "w-full max-w-xs px-6 text-base sm:w-auto")}
            >
              Buat Kartu Gratis
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a
              href="#contoh"
              className={cn(CTA_SECONDARY, "w-full max-w-xs px-6 text-base sm:w-auto")}
            >
              Lihat Contoh Kartu
            </a>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            GRATIS, kurang dari 10 menit langsung jadi, tanpa ribet!
            <br />
            Tidak perlu install aplikasi.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-8" aria-label="Promo PROMO58">
          <div className="grid gap-3">
            <PromoCountdown className="rounded-3xl" />
            <div className="rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-gold-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Promo58Badge />
                <span className="text-sm font-bold text-gold-foreground">
                  PRO Rp 14.900/tahun &middot; SUPER PRO Rp 24.900/tahun
                </span>
                <Link
                  to="/buat"
                  search={{ tier: "pro" }}
                  className="inline-flex shrink-0 items-center justify-center rounded-full bg-black px-4 py-1.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-black/80 active:scale-[0.98]"
                >
                  Klaim Promo
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoTerms((v) => !v)}
                className="mt-2 text-xs font-semibold text-gold-foreground underline underline-offset-2"
              >
                Lihat Syarat Promo
              </button>
              {showPromoTerms && <PromoTerms className="mt-2" />}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-16" aria-label="Fitur utama">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {BENEFITS.map(({ icon: Icon, label, note, tone }) => (
              <div key={label} className={cn(SURFACE, "p-4 sm:p-5")}>
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-2xl sm:size-11",
                    tone,
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">{label}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-12" aria-labelledby="langkah-h">
          <div className="text-center">
            <h2
              id="langkah-h"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Cara Buat Kartu dalam 3 Menit
            </h2>
          </div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            <li className="rounded-2xl border border-black/[0.06] bg-white p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <span className="text-2xl font-extrabold text-primary">1</span>
              <p className="mt-1 text-sm font-semibold text-foreground">Isi Nama &amp; Nomor WA</p>
            </li>
            <li className="rounded-2xl border border-black/[0.06] bg-white p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <span className="text-2xl font-extrabold text-primary">2</span>
              <p className="mt-1 text-sm font-semibold text-foreground">Pilih Desain</p>
            </li>
            <li className="rounded-2xl border border-black/[0.06] bg-white p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <span className="text-2xl font-extrabold text-primary">3</span>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Bagikan Link ke Pelanggan
              </p>
            </li>
          </ol>
        </section>

        <section id="contoh" className="mx-auto max-w-6xl px-5 pb-16" aria-labelledby="contoh-h">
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
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-16" aria-labelledby="harga">
          <div className="text-center">
            <h2
              id="harga"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Pilih Paket Sesuai Kebutuhanmu
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Kalau Anda ingin yang praktis &amp; Gratis Selamanya, pilih Paket FREE.
              <br />
              Kalau Anda butuh Kartu Nama Digital yang lebih komplit dan fleksibel, bisa upgrade
              paket PRO atau SUPER PRO yang dilengkapi dengan QR Code.
            </p>
          </div>

          <div className="mx-auto mt-8 grid max-w-md grid-cols-1 gap-5 md:max-w-none md:grid-cols-3">
            <article className={cn(SURFACE, "flex flex-col gap-4 p-5")}>
              <div>
                <h3 className="text-base font-extrabold uppercase tracking-wide text-foreground">
                  • FREE •
                </h3>
                <p className="mt-1 text-2xl font-extrabold text-[#6B0F2A]">100% GRATIS SELAMANYA</p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{FREE_PERKS}</p>
              <Link to="/buat" search={{ tier: "free" }} className={cn(CTA_SECONDARY, "mt-auto")}>
                Buat Kartu Gratis
              </Link>
            </article>

            {(["pro", "superpro"] as const).map((tier) => {
              const featured = tier === "superpro";
              const badgeLabel = tier === "pro" ? "Paling Hemat" : "Paling Komplit";
              return (
                <article
                  key={tier}
                  className={cn(
                    SURFACE,
                    "relative flex flex-col gap-4 p-5",
                    featured && "ring-2 ring-ring",
                  )}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold uppercase tracking-wide text-foreground">
                        • {PLANS[tier].label} •
                      </h3>
                      <span className="rounded-full bg-[#6B0F2A] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                        {badgeLabel}
                      </span>
                    </div>
                    <div className="mt-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-medium text-muted-foreground">Reguler</span>
                        <s className="text-sm font-medium text-muted-foreground">
                          {formatRupiah(PLANS[tier].normalPrice)}
                        </s>
                        <span className="inline-flex shrink-0 items-center rounded-md bg-[#6B0F2A] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                          PROMO58
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                        <span className="text-2xl font-extrabold tabular-nums leading-none text-[#6B0F2A]">
                          {formatRupiah(PLANS[tier].founderPrice)}
                        </span>
                        <span className="text-sm font-semibold text-muted-foreground">
                          / {PLAN_DURATION}
                        </span>
                      </p>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-primary">
                      Promo Khusus 58 Pengguna Pertama
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {PLANS[tier].perks}
                  </p>
                  <Link
                    to="/buat"
                    search={{ tier }}
                    className={cn(featured ? CTA_DARK : CTA_SECONDARY, "mt-auto")}
                  >
                    Pilih {PLANS[tier].label}
                  </Link>
                </article>
              );
            })}
          </div>

          <p
            className={cn(
              SURFACE,
              "mx-auto mt-6 max-w-3xl p-4 text-sm leading-relaxed text-muted-foreground",
            )}
          >
            Sekarang ada 19 template untuk semua Tier (FREE, PRO, &amp; SUPER PRO). AltavistaKreasi
            menambah desain baru secara berkala, jadi kartumu bisa tampil makin segar.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-16" aria-labelledby="faq">
          <h2
            id="faq"
            className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Pertanyaan yang Sering Ditanyakan
          </h2>
          <Accordion type="single" collapsible className={cn(SURFACE, "mt-6 px-4")}>
            {FAQ.map((item, index) => (
              <AccordionItem key={item.q} value={`faq-${index}`} className="last:border-b-0">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className={cn(SURFACE, "mt-8 p-5")} aria-labelledby="kontak">
            <h2 id="kontak" className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Store className="size-5 shrink-0 text-primary" aria-hidden />
              Kontak Kami
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tim AltavistaKreasi siap membantu pertanyaan soal paket, pembayaran, atau kartu kamu.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <a href={`mailto:${BRAND_EMAIL}`} className={cn(CTA_SECONDARY, "min-h-[44px]")}>
                <Mail className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-all">{BRAND_EMAIL}</span>
              </a>
              <a
                href={WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-800 active:scale-[0.98]"
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0">Chat WhatsApp: {BRAND_WA_LABEL}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70 px-5 py-8 text-center">
        <p className="text-sm font-semibold text-foreground">{BRAND_SLOGAN}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          KartuBisnisKu oleh <span className="font-semibold text-foreground">AltavistaKreasi</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {PLAN_DURATION} per paket berbayar &middot; PROMO58 berlaku sampai 28 Februari 2027
        </p>
      </footer>
      <ScrollToTopButton className="bottom-5 right-4" />
    </div>
  );
}
