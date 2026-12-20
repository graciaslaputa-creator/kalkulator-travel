# Deploy aplikasi dengan akun yang sudah ada

**Target deploy saat ini adalah Vercel:** ikuti [panduan Vercel](deploy-vercel.md). Panduan Netlify di bawah disimpan sebagai referensi.

Konfigurasi Netlify sudah tersedia di `netlify.toml`. Gunakan repository Git, bukan upload folder HTML statis, karena login dan draft memerlukan server Next.js.

1. Import repository ini di Netlify. Gunakan Node.js 22, build command `npm run build:deploy`, publish directory `.next`.
2. Isi environment variables pada pengaturan project hosting, tersedia untuk **Builds dan Functions**:

   | Variabel | Nilai |
   | --- | --- |
   | `MONGODB_URI` | Connection string MongoDB Atlas yang menyimpan akun Anda |
   | `MONGODB_DB` | Nama database yang memiliki koleksi `users` berisi akun Anda |
   | `AUTH_SECRET` | Nilai acak minimal 32 karakter, tetap sama antar-deploy |
   | `APP_URL` | URL HTTPS utama website, misalnya `https://nama-site.netlify.app` |

   Buat `AUTH_SECRET` secara lokal dengan `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`, lalu simpan hasilnya di pengaturan hosting. Jangan gunakan prefix `NEXT_PUBLIC_` untuk konfigurasi ini.

3. Pastikan database user pada URI memiliki akses read/write ke database tersebut, dan Network Access Atlas mengizinkan koneksi hosting.
4. Jalankan deploy. Pemeriksaan konfigurasi akan menyebut nama variabel yang belum benar tanpa mencetak nilainya. Pemeriksaan ini memvalidasi format, bukan konektivitas database.
5. Buka URL yang sama persis dengan `APP_URL`, login memakai akun yang sudah ada, lalu simpan dan buka kembali satu draft. Akun lama tidak perlu dibuat ulang. Password login adalah password asli, bukan `passwordHash` dari MongoDB.

Jika pesan **Permintaan tidak diizinkan** muncul, cocokkan origin URL browser dengan `APP_URL` (protokol, domain, port). Setelah mengubah environment variables atau domain, deploy ulang. Domain preview yang berbeda perlu konfigurasi APP_URL tersendiri dan sebaiknya database pengujian terpisah.

`npm run check:deploy` dapat dijalankan secara lokal setelah environment produksi tersedia. `npm run build` tetap tersedia untuk pemeriksaan build tanpa koneksi database. `npm test` dan `npm run test:integration` memeriksa aplikasi; integration test memakai database sementara khusus pengujian, tidak mengubah database akun Anda.

Untuk Vercel, gunakan [panduan Vercel](deploy-vercel.md) dengan build default `npm run build`. Konfigurasi hosting sebenarnya dan koneksi Atlas tetap harus diverifikasi pada deployment.

Referensi: [Konfigurasi Next.js di Netlify](https://docs.netlify.com/snippets/frameworks/nextjs-config-values/) dan [environment variables Netlify](https://docs.netlify.com/build/frameworks/use-environment-variables-with-frameworks/).
