import { SITE_URL } from "./brand";

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function build(
  subject: string,
  paragraphs: string[],
  cta: { intro: string; label: string; url: string },
  closing?: string,
): EmailContent {
  const text = [...paragraphs, `${cta.intro} ${cta.url}`, ...(closing ? [closing] : [])].join(
    "\n\n",
  );
  const p = (line: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1a1a1a">${esc(line).replace(/\n/g, "<br>")}</p>`;
  const html = `<!doctype html><html lang="id"><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif"><div style="max-width:520px;margin:0 auto;padding:28px 24px"><p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#800020">KartuBisnisKu</p>${paragraphs.map(p).join("")}${p(cta.intro)}<p style="margin:0 0 24px"><a href="${esc(cta.url)}" style="display:inline-block;background:#800020;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 24px;border-radius:999px">${esc(cta.label)}</a></p>${closing ? p(closing) : ""}</div></body></html>`;
  return { subject, text, html };
}

export function welcomeEmail(input: {
  name: string;
  email: string;
  /** "17 Desember 2026" */
  joinedAt: string;
  accountUrl: string;
}): EmailContent {
  const name = input.name.trim() || "Pengguna";
  return build(
    "Selamat datang di KartuBisnisKu - Akun Anda sudah aktif",
    [
      `Halo, ${name}!`,
      "Selamat datang di KartuBisnisKu! Akun Anda berhasil dibuat dan sudah aktif.",
      [
        "Detail Akun Anda:",
        `Nama: ${name}`,
        `Email: ${input.email}`,
        `Tanggal Daftar: ${input.joinedAt}`,
      ].join("\n"),
      [
        "Sekarang Anda bisa:",
        "1. Lengkapi profil bisnis Anda",
        "2. Pilih template kartu yang Anda suka",
        `3. Buat KartuBisnisKu di link ini ${SITE_URL}/buat`,
      ].join("\n"),
    ],
    { intro: "Masuk ke akun Anda di sini:", label: "Buka Akun Saya", url: input.accountUrl },
    [
      "Kalau ada pertanyaan, balas saja email ini.",
      "Salam sukses,",
      "Tim KartuBisnisKu",
      SITE_URL,
    ].join("\n"),
  );
}

export function approvalEmail(input: {
  name: string;
  /** "PRO" or "SUPER PRO" */
  plan: string;
  /** "Rp 14.900" */
  price: string;
  /** "10 Desember 2027" */
  expires: string;
  founder: boolean;
  manageUrl: string;
}): EmailContent {
  return build(
    "Pembayaran Disetujui - KartuBisnisKu",
    [
      `Halo ${input.name},`,
      `Pembayaran ${input.plan} Anda ${input.price} sudah disetujui. Kartu Anda aktif sampai ${input.expires}.`,
    ],
    { intro: "Kelola kartu Anda di sini:", label: "Kelola Akun", url: input.manageUrl },
    input.founder
      ? "Terima kasih sudah jadi Founder KartuBisnisKu!"
      : "Terima kasih sudah memakai KartuBisnisKu!",
  );
}

export function reminderEmail(input: {
  name: string;
  days: number;
  expires: string;
  renewUrl: string;
}): EmailContent {
  return build(
    `Kartu Anda akan habis dalam ${input.days} hari - KartuBisnisKu`,
    [`Halo ${input.name},`, `Kartu Anda akan habis dalam ${input.days} hari (${input.expires}).`],
    {
      intro: "Perpanjang sekarang agar link kartu Anda tetap aktif:",
      label: "Perpanjang Sekarang",
      url: input.renewUrl,
    },
  );
}
