# Deploy ke Vercel

Proyek sudah menggunakan Next.js. Vercel mendeteksi framework ini secara otomatis; tidak perlu plugin Netlify atau konfigurasi output manual.

1. Buka https://vercel.com/new dan masuk dengan GitHub.
2. Import repository `graciaslaputa-creator/kalkulator-travel`.
3. Pastikan Framework Preset adalah **Next.js** dan Root Directory adalah root repository. Biarkan Build Command memakai `npm run build` dan Output Directory pada default. Jangan memilih static export.
4. Di Environment Variables, isi `MONGODB_URI`, `MONGODB_DB`, dan `AUTH_SECRET` menggunakan nilai database dan rahasia aplikasi yang sudah disiapkan. Pilih environment Production. Akun yang sudah ada tetap digunakan jika database sama; jangan membuat ulang akun.
5. Klik Deploy. Setelah selesai, salin domain utama project dari Settings → Domains.
6. Di Settings → Environment Variables, tambahkan `APP_URL` dengan URL HTTPS domain Vercel tersebut. Jangan gunakan alamat Netlify lama. Kemudian Redeploy deployment produksi agar nilai baru diterapkan.
7. Buka domain yang sama dengan APP_URL, login, simpan satu draft, dan buka kembali draft tersebut.

Jika belum mempunyai nilai environment: `MONGODB_URI` berasal dari Atlas → Connect → Drivers (ganti placeholder password database), `MONGODB_DB` adalah nama database yang berisi koleksi users, dan `AUTH_SECRET` adalah nilai acak minimal 32 karakter. Nilai ini tidak dimasukkan ke repository atau chat. MongoDB Atlas harus mengizinkan koneksi dari hosting dengan user database berizin read/write pada database aplikasi.

Build dapat berhasil sebelum environment lengkap, tetapi login baru bisa digunakan setelah database dan autentikasi dikonfigurasi. `npm run check:deploy` adalah pemeriksaan format opsional setelah keempat variabel terisi; build awal tidak perlu menunggu nama domain diketahui. Preview deployment memerlukan konfigurasi origin yang sesuai dan sebaiknya database pengujian terpisah.

Pindah hosting tidak otomatis menghapus proyek Netlify atau menghentikan auto-deploy-nya. Kelola proyek lama secara terpisah setelah website Vercel terverifikasi.

Referensi: https://vercel.com/docs/frameworks/full-stack/nextjs dan https://vercel.com/docs/environment-variables
