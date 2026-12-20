# Travel Dev — Fase 1

Aplikasi internal JavaScript / Next.js, Tailwind CSS, dan MongoDB Atlas. Menggantikan prototype TravelDesk. Tidak ada subscription, paywall, atau prank pada aplikasi baru.

Target deploy saat ini: **Vercel**. Ikuti [panduan deploy Vercel](docs/deploy-vercel.md).

## Menjalankan

1. Gunakan Node.js 22 atau lebih baru.
2. `npm ci`
3. Salin `.env.example` menjadi `.env.local`, isi variabelnya secara lokal:
   - `MONGODB_URI`: connection string Atlas, dengan user database khusus aplikasi.
   - `MONGODB_DB`: contoh `travel_dev`.
   - `AUTH_SECRET`: rahasia acak minimal 32 karakter. Buat sendiri dengan `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`.
   - `APP_URL`: URL aplikasi, contoh `http://127.0.0.1:3000` untuk lokal. Harus cocok dengan origin browser (localhost dan 127.0.0.1 berbeda).
4. `npm run create-user` untuk membuat akun internal. Password diminta melalui prompt, tidak lewat argumen CLI. Script juga membuat index database.
5. `npm run dev`, buka `http://127.0.0.1:3000`.

Tidak ada akun default atau bypass login. Jika environment belum diisi, halaman login menampilkan informasi konfigurasi dan menonaktifkan login. File env tidak boleh dibagikan atau dikomit. `.env.example` hanya berisi nama variabel kosong.

## Fitur

- Login akun internal; cookie HttpOnly, Secure pada produksi, SameSite=Lax, sesi server 8 jam, pencabutan sesi saat logout.
- Semua query draft dibatasi pemilik akun. API tidak menerima ownerId/status/total dari klien sebagai sumber kebenaran.
- Simpan, buka, revisi, cari, dan hapus draft. Harga/vendor boleh kosong atau 0; tidak ada validasi mandatory pada nama vendor. Save manual, indikator belum tersimpan, dan peringatan sebelum meninggalkan perubahan.
- Harga kosong/0 ditandai `Belum ada harga`; jumlah kosong/0 ditandai belum lengkap. Draft tidak lengkap tetap dapat disimpan dan diexport, namun total berlabel sementara.
- Hotel: tarif weekday/weekend terpisah; tarif terpilih × kamar × malam.
- Ferry: default 2-way, tarif PP × pax, tanpa perkalian 2 tambahan. Pilihan 1-way dan rute pelabuhan dari versi sebelumnya dipertahankan.
- Golf: weekday/weekend, holes, pax; caddie/buggy/insurance opsional. Tambahan diisi **per pax**, total dikalikan jumlah pax. Untuk buggy yang dipakai berdua, masukkan alokasi biaya per pax.
- Transport transfer: tarif rute per mobil per hari × jumlah mobil × hari atau tarif per pax per hari × pax × hari. Untuk transfer satu kali, isi 1 hari.
- Transport Full Include: **tarif paket seluruh layanan per hari × hari**. Mencakup mobil, driver, BBM, parkir, air mineral. Jumlah mobil tidak dikalikan lagi. Kapasitas adalah keterangan.
- Modal di IDR; harga jual IDR/SGD/MYR; kurs manual. Harga jual tiap komponen dibulatkan sesuai mata uang, lalu dijumlah. Harga final per pax = total jual ÷ pax paket; bukan input modal terpisah.
- Preview Ringkas/Detail menampilkan **harga jual**, bukan HPP. Hotel, ferry, transport dan golf jika digunakan. Teks yang ditulis pengguna tidak diterjemahkan otomatis.
- Excel `.xlsx` dan CSV berisi HPP + harga jual; PDF berisi HPP dan halaman penawaran. Export internal memuat modal/profit, jangan langsung mengirim seluruh file internal ke pelanggan. Gunakan Copy Text untuk klien.
- PDF menggunakan font Latin bawaan (Indonesia/English); nama dengan karakter non-Latin memerlukan font tambahan pada pengembangan berikutnya.

## Deploy Netlify

Panduan lengkap untuk memakai akun yang sudah ada: [docs/deploy.md](docs/deploy.md).

1. Push repository ke GitHub tanpa file env. `.gitignore` sudah mencakup `.env`, `.env.local`, dan `.env*.local`.
2. Import repository di Netlify. Build: `npm run build:deploy`; publish: `.next`; Node 22. `netlify.toml` disediakan. Next.js runtime Netlify menangani App Router dan API Node, bukan static export.
3. Isi empat environment variables dari `.env.example` melalui dashboard Netlify. `APP_URL` adalah URL HTTPS site Netlify. Jangan gunakan awalan `NEXT_PUBLIC_` untuk rahasia.
4. Atur MongoDB Atlas Database Access untuk user aplikasi dan izin read/write hanya pada database aplikasi. Sesuai PRD, Network Access dapat memakai `0.0.0.0/0` untuk server Netlify dengan IP dinamis. Ini membuka jalur jaringan dari semua IP, jadi tetap wajib password kuat, TLS, user terbatas, dan jangan membagikan URI. Pengaturan Atlas tidak diubah oleh kode ini.
5. Gunakan database Atlas yang menyimpan akun Anda; akun yang sudah ada tidak perlu dibuat ulang. Untuk database baru saja, jalankan provisioning akun dari lokal. Deploy/redeploy, lalu uji login dan simpan draft pada deployment.
6. Bila URL berubah, ubah APP_URL. URL deploy preview yang berbeda memerlukan APP_URL sesuai context preview.

## Migrasi Vercel

Ikuti [panduan deploy Vercel](docs/deploy-vercel.md). Import repository sebagai Next.js, gunakan build default `npm run build`, dan tambahkan environment variables yang sama. Ubah APP_URL ke domain Vercel, lalu redeploy. MongoDB/schema tidak perlu dipindahkan. Tidak ada API Netlify khusus yang dipakai.

Dokumentasi acuan: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/), [MongoDB connection pool](https://www.mongodb.com/docs/drivers/node/current/connect/mongoclient/).

## Verifikasi

- `npm test`: rumus komponen, status draft, kurs/per pax, output klien, validasi, scope akun, CSV.
- `npm run build`: build produksi.
- `npm run test:integration`: sesudah build, menjalankan MongoDB sementara dan server Next.js localhost; uji login, otorisasi per akun, save/reload, update conflict, logout, dan rate limit. Memerlukan izin menjalankan proses lokal/port, dan unduhan MongoDB test binary pada pemakaian pertama. Tidak memakai Atlas pengguna.

Webpack dipakai eksplisit untuk build/dev agar tidak bergantung pada proses lokal Turbopack. Untuk review visual dengan data fiktif, setelah build jalankan `node tests/preview.mjs`; fixture ini menggunakan database sementara dan menampilkan akun uji di terminal. Hentikan dengan Ctrl+C; data uji tidak disimpan ke Atlas.

## Skema / Fase 2

Lihat `docs/data-model.md`. Setiap item sudah memiliki `vendorId` nullable untuk penambahan List Vendor/corporate price. Fase 1 tidak menampilkan menu vendor palsu. Draft memiliki `schemaVersion`, `version` untuk optimistic locking, dan snapshot harga sehingga harga historis tidak berubah ketika vendor diperbarui nanti.

Prototype HTML sebelumnya diarsipkan dalam `legacy/`, bukan aplikasi produksi. Mulai aplikasi baru melalui `npm run dev`, bukan membuka file HTML lama. Kredensial Atlas dan akun hosting belum disertakan; deployment online harus dilakukan setelah environment diisi.

Harga jual dapat dipilih per paket: **Markup** = modal × (1 + markup / 100), atau **Gross up** = modal ÷ (1 − margin / 100). Contoh modal Rp1.000.000 pada 20%: markup Rp1.200.000; gross up Rp1.250.000. Margin gross up 0–99,99%. Harga modal tetap diisi di komponen; subtotal jual, profit, penawaran dan ekspor mengikuti metode yang dipilih. Draft lama tetap memakai markup.
