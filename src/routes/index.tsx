import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Contact,
  Crown,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  ShoppingBag,
} from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PlanPrice, Promo58Badge, PromoCountdown, PromoTerms } from "@/components/Promo";
import {
  BRAND_EMAIL,
  BRAND_INSTAGRAM_URL,
  BRAND_SLOGAN,
  BRAND_WA_LABEL,
  BRAND_WA_NUMBER,
} from "@/lib/brand";
import { DEMO_CARDS } from "@/lib/cards";
import { FREE_PERKS, PLAN_DURATION, PLANS } from "@/lib/templates";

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

const INSTAGRAM_URL = BRAND_INSTAGRAM_URL;
const WA_URL = `https://wa.me/${BRAND_WA_NUMBER}`;

const BENEFITS = [
  { icon: MessageCircle, label: "Chat WA" },
  { icon: ShoppingBag, label: "Lihat Katalog" },
  { icon: MapPin, label: "Lihat Lokasi" },
  { icon: Contact, label: "Simpan Kontak" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Apa itu KartuBisnisKu?",
    a: "Kartu nama digital berbasis web dari AltavistaKreasi yang memudahkan pelanggan menghubungi WhatsApp, melihat lokasi Maps, mengecek katalog/sosmed, hingga menyimpan kontak bisnismu dalam satu klik tanpa perlu install aplikasi.",
  },
  {
    q: "Apakah paket FREE benar-benar gratis selamanya?",
    a: "Ya, paket FREE gratis selamanya tanpa biaya bulanan atau tahunan. Namun, kartu paket FREE tidak dapat diedit setelah diterbitkan (terkunci) dan hanya mendukung 2 template dasar.",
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
    q: "Apa bedanya QR Code biasa dengan QR Evergreen di paket berbayar?",
    a: "QR Evergreen mengarah ke link permanen kartumu (kartubisnisku.my.id/k/namabisnis). Artinya, jika suatu saat kamu mengganti nomor WA, foto, atau desain kartu di halaman Kelola Akun, QR Code yang sudah terlanjur dicetak di kemasan atau spanduk tidak perlu diganti.",
  },
  {
    q: "Apakah pilihan template kartu akan bertambah di masa depan?",
    a: "Ya, tim AltavistaKreasi akan terus menambahkan desain template baru secara berkala untuk semua tingkatan paket (FREE, PRO, maupun SUPER PRO).",
  },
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
              Link in Bio-nya <span className="text-primary">Bisnis Indonesia</span>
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

        <section className="mx-auto max-w-6xl px-5 pb-16" aria-labelledby="contoh">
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
        </section>

        <section className="bg-muted/40 py-16" aria-labelledby="harga">
          <div className="mx-auto max-w-6xl px-5">
            <div className="text-center">
              <h2
                id="harga"
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                Pilih Paket Sesuai Kebutuhanmu
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Mulai gratis selamanya, lalu naik ke PRO atau SUPER PRO saat bisnismu butuh lebih
                banyak tombol, template, dan QR Evergreen.
              </p>
            </div>

            <div className="mx-auto mt-8 grid max-w-md gap-4 sm:max-w-none sm:grid-cols-3">
              <article className="flex flex-col gap-4 rounded-2xl border-2 border-border bg-card p-5">
                <div>
                  <h3 className="text-base font-extrabold uppercase tracking-wide text-foreground">
                    FREE
                  </h3>
                  <p className="mt-1 text-2xl font-extrabold text-primary">GRATIS SELAMANYA</p>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">
                    Tanpa biaya bulanan atau tahunan
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">{FREE_PERKS}</p>
                <Link
                  to="/buat"
                  className="mt-auto inline-flex h-12 items-center justify-center rounded-full border-2 border-primary px-5 text-base font-bold text-primary transition-colors hover:bg-primary/5"
                >
                  Buat Kartu Gratis
                </Link>
              </article>

              {(["pro", "superpro"] as const).map((tier) => (
                <article
                  key={tier}
                  className="flex flex-col gap-4 rounded-2xl border-2 border-primary bg-card p-5 shadow-card"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold uppercase tracking-wide text-foreground">
                        {PLANS[tier].label}
                      </h3>
                      {tier === "superpro" && (
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                          Terlengkap
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <PlanPrice tier={tier} />
                    </div>
                    <p className="mt-1 text-xs font-semibold text-gold-foreground">
                      Harga khusus 58 pengguna pertama
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">{PLANS[tier].perks}</p>
                  <Link
                    to="/buat"
                    className="mt-auto inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Pilih {PLANS[tier].label}
                  </Link>
                </article>
              ))}
            </div>

            <div className="mx-auto mt-6 grid max-w-3xl gap-3">
              <PromoCountdown />
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gold/15 px-3 py-2 text-sm font-semibold text-gold-foreground">
                <Promo58Badge />
                <span>Harga PROMO58: PRO Rp 14.900/tahun dan SUPER PRO Rp 24.900/tahun.</span>
              </div>
              <PromoTerms />
              <p className="rounded-xl border border-dashed border-border bg-background p-3 text-sm text-muted-foreground">
                Ke depan, AltavistaKreasi akan menambah pilihan Template KartuBisnisKu untuk semua
                Tier (FREE, PRO, &amp; SUPER PRO), jadi kartumu bisa tampil makin segar.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-16" aria-labelledby="faq">
          <h2
            id="faq"
            className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Pertanyaan yang Sering Ditanyakan
          </h2>
          <Accordion
            type="single"
            collapsible
            className="mt-6 rounded-2xl border border-border bg-card px-4"
          >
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

          <div
            className="mt-8 rounded-2xl border-2 border-gold bg-card p-5"
            aria-labelledby="kontak"
          >
            <h2 id="kontak" className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Crown className="size-5 shrink-0 text-gold-foreground" aria-hidden />
              Kontak Kami
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tim AltavistaKreasi siap membantu pertanyaan soal paket, pembayaran, atau kartu kamu.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <a
                href={`mailto:${BRAND_EMAIL}`}
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/50"
              >
                <Mail className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 break-all">{BRAND_EMAIL}</span>
              </a>
              <a
                href={WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 text-sm font-bold text-white transition-colors hover:bg-green-800"
              >
                <MessageCircle className="size-5 shrink-0" aria-hidden />
                <span className="min-w-0">Chat WhatsApp: {BRAND_WA_LABEL}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-gold bg-primary px-5 py-8 text-center text-sm text-primary-foreground/80">
        <p className="text-sm font-semibold text-gold">{BRAND_SLOGAN}</p>
        <p className="mt-2">
          KartuBisnisKu oleh <span className="font-semibold text-gold">AltavistaKreasi</span>
        </p>
        <p className="mt-1 text-xs text-primary-foreground/70">
          {PLAN_DURATION} per paket berbayar &middot; PROMO58 berlaku sampai 28 Februari 2027
        </p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram KartuBisnisKu"
            className="inline-flex size-12 items-center justify-center rounded-full border border-gold/60 text-gold transition-colors hover:bg-gold hover:text-gold-foreground"
          >
            <Instagram className="size-6" aria-hidden />
          </a>
          <a
            href={`mailto:${BRAND_EMAIL}`}
            aria-label={`Email ${BRAND_EMAIL}`}
            className="inline-flex size-12 items-center justify-center rounded-full border border-gold/60 text-gold transition-colors hover:bg-gold hover:text-gold-foreground"
          >
            <Mail className="size-6" aria-hidden />
          </a>
        </div>
      </footer>
    </div>
  );
}
