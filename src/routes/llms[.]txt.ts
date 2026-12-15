import { createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/brand";

const LLMS_TXT = `# KartuBisnisKu

> Kartu nama digital dan link-in-bio untuk UMKM Indonesia dari AltavistaKreasi. Satu tautan untuk WhatsApp, lokasi, media sosial, galeri foto, QR code, dan tombol simpan kontak.

## Halaman utama

- [Beranda](${SITE_URL}/): penjelasan produk, paket FREE, PRO, dan SUPER PRO, serta contoh kartu.
- [Buat Kartu](${SITE_URL}/buat): buat kartu nama digital gratis atau pilih paket berbayar.
- [Sitemap](${SITE_URL}/sitemap.xml): daftar halaman dan kartu publik yang aktif.
- [Robots](${SITE_URL}/robots.txt): aturan crawler.

## Fitur kartu publik

- Setiap kartu tampil di ${SITE_URL}/[slug] sebagai halaman HTML ringan.
- Tombol WhatsApp, Google Maps, Instagram, TikTok, Shopee, website, portfolio, LinkedIn, email, dan tombol custom.
- Simpan kontak (.vcf), unduh QR code, dan bagikan kartu.
- Galeri foto persegi, font pilihan, warna tombol, serta 19 template desain.

## Paket

- FREE: 3 template, 3 tombol link, 1 font, 1 foto galeri, watermark KartuBisnisKu.
- PRO: 9 template, 3 tombol reguler + 2 tombol custom, 3 font, 3 foto galeri, tanpa watermark.
- SUPER PRO: 19 template, 8 tombol reguler + 2 tombol custom, 5 font, 6 foto galeri, QR code, tanpa watermark.

## Kontak

- Email: altavista.kreasi@gmail.com
- WhatsApp: https://wa.me/6283178978953
- Instagram: https://www.instagram.com/kartubisnisku
`;

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(LLMS_TXT, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
