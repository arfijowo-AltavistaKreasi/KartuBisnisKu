# Setup Cloudflare Access dan D1

Dashboard admin memakai Cloudflare Access dan database D1 terpisah. Data di D1 adalah metadata
administrasi; perubahan tier, masa berlaku, status kartu, dan preview di dashboard **tidak**
mengubah akun atau kartu live yang masih dikelola aplikasi user.

## 1. Aktifkan Cloudflare Zero Trust Access

1. Masuk ke Cloudflare Dashboard dan buka **Zero Trust**.
2. Selesaikan setup organisasi Zero Trust. Paket Free cukup untuk membuat Access Application.
3. Buka **Access > Applications > Add an application > Self-hosted**.
4. Buat aplikasi untuk hostname `kartubisnisku.my.id` dengan path `/admin*`. Ini melindungi
   entry point admin; permintaan tanpa sesi Access akan diarahkan ke halaman login Cloudflare.
5. Buat aplikasi untuk hostname `kartubisnisku.my.id` dengan path `/dashboard*`. Ini melindungi
   halaman dashboard beserta endpoint API admin di bawah path yang sama.
6. Buat aplikasi untuk hostname `kartubisnisku.my.id` dengan path `/master*`. Ini juga
   melindungi halaman Master dan endpoint API-nya.
7. Untuk masing-masing aplikasi, buat policy **Allow** dengan selector **Emails** yang hanya berisi
   alamat email admin Anda. Jangan gunakan policy `Everyone`.
8. Simpan aplikasi dan salin **Application Audience (AUD) Tag** masing-masing. Worker menerima
   ketiga audience tersebut melalui `CF_ACCESS_AUD` (dipisahkan koma) dan memakai audience aplikasi
   `/admin*` untuk membuat URL login.

Worker juga memverifikasi JWT Access, issuer, audience, masa berlaku, header email, dan daftar email
yang diizinkan. Policy Access saja bukan satu-satunya lapisan otorisasi.

## 2. Buat D1 dan pasang binding

1. Buka **Workers & Pages > D1 SQL Database > Create database**.
2. Beri nama database `DB-kartubisnisku`.
3. Salin **Database ID** dari detail database, lalu ganti
   `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID` di `wrangler.jsonc`.
4. Pastikan binding bernama `DB` mengarah ke database `DB-kartubisnisku`. Binding ini hanya tersedia
   di Worker; browser tidak menerima akses langsung ke D1.
5. Terapkan skema kosong:

   ```sh
   npx wrangler d1 migrations apply DB-kartubisnisku --remote
   ```

   Untuk database lokal, jalankan perintah yang sama dengan `--local`.

## 3. Isi konfigurasi Access

Di Worker **Settings > Variables and Secrets**, isi variabel berikut. Nilai tidak perlu dikirimkan
ke chat atau dimasukkan ke repository:

- `CF_ACCESS_TEAM_DOMAIN`: team domain Access, misalnya `nama-tim.cloudflareaccess.com` tanpa `https://`.
- `CF_ACCESS_AUD`: audience tag ketiga Access Application, dipisahkan dengan koma.
- `CF_ACCESS_ADMIN_AUD`: audience tag khusus aplikasi `/admin*`, dipakai untuk mengarahkan pengguna
  yang belum login ke halaman login Cloudflare Access.
- `CF_ACCESS_ALLOWED_EMAILS`: email admin yang sama dengan policy Access. Beberapa email dapat
  dipisahkan dengan koma.

Atur nilainya sebagai Worker variables/secrets sesuai kebijakan akun Anda. Untuk `.dev.vars` lokal,
salin `.dev.vars.example` menjadi `.dev.vars`, lalu isi nilainya sendiri. File `.dev.vars` diabaikan
oleh Git. Mode localhost hanya menampilkan pesan development dan menolak permintaan API admin.

## 4. Deploy dan verifikasi

Pastikan Cloudflare CLI sudah terautentikasi, lalu jalankan:

```sh
npm run deploy:worker
```

Setelah deploy:

1. Buka `https://kartubisnisku.my.id/admin`, `/dashboard`, dan `/master`.
2. Pastikan Cloudflare Access meminta login dan hanya email yang diizinkan dapat melanjutkan.
3. Coba akses URL Worker/API tanpa sesi Access; halaman harus ditolak dan API tidak boleh membaca
   atau menulis D1.

Database baru mulai kosong. Order, laporan, tiket, broadcast, voucher, dan pengguna harus dicatat
manual dari dashboard. Tombol “Email Terkirim” hanya mengubah status catatan; tombol broadcast hanya
menyimpan pengumuman dan belum mengirimkannya.
