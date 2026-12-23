# Data model — Travel Dev

- `users`: `_id`, `email` (unique normalized), `name`, `passwordHash` (bcrypt), `disabled`, `createdAt`, `schemaVersion`.
- `sessions`: `_id` random session ID, `userId`, `expiresAt` (TTL index). JWT dalam cookie merujuk sesi server; logout menghapus sesi.
- `loginLimits`: `_id` email + 15-minute window, `attempts`, `expiresAt` (TTL). Maksimum 10 percobaan per email/window.
- `drafts`: `_id`, `ownerId` (indexed with updatedAt), `version`, `schemaVersion`, `data`, `status` (`draft`/`priced`), server-computed `totals`, `createdAt`, `updatedAt`.
- `data`: informasi klien/perjalanan, pax, currency/rates, markup, itinerary/notes, array items.
- `items`: discriminated union hotel/ferry/transport/golf; stable id, nullable vendorId, snapshot name/prices, quantities, optional module fields. Semua harga nullable dan nonnegative.

Fase 2: `vendors` dengan ownerId/organizationId, type, contact dan corporate rates (currency, weekday/weekend, validFrom/validUntil, route/course/holes). Draft menyimpan snapshot rate; vendorId hanya referensi. Jangan melakukan join ke live corporate price saat menghitung draft historis. Jika multi-organization diperkenalkan, migrasikan scope dengan explicit membership checks; jangan mengganti ownerId berdasarkan input klien.

Full transport rate adalah harga paket seluruh layanan per hari. Transfer rate adalah per mobil per hari atau per pax per hari, dikalikan jumlah mobil/pax dan hari. Golf extras adalah alokasi per pax. Modifikasi definisi billing di masa depan harus menaikkan schemaVersion dan menyertakan migrasi eksplisit.

Schema draft v2 menambahkan hari sebagai pengali transfer. `migrateDraft` mengubah draft v1 (termasuk tanpa schemaVersion) ke v2 dengan hari transfer = 1 agar total lama tetap sama; hari Full Include tetap dipertahankan. Migrasi dijalankan saat membuka draft, menghitung, dan memvalidasi penyimpanan. Penyimpanan berikutnya menulis versi 2.

Opsi harga jual: `pricingMethod` (`markup` default untuk kompatibilitas draft lama, atau `grossUp`), `markup` (0–100), `margin` (0–99,99; default 15). Field tambahan ini tidak mengubah perhitungan draft lama; gross up digunakan hanya bila dipilih secara eksplisit. Persentase diterapkan ke modal tiap komponen sebelum konversi dan pembulatan mata uang.

Pada gross up, `marginMode` bernilai `global` (bawaan) atau `component`. Dalam mode komponen, prioritas dari tertinggi adalah `items[].marginOverride`, `categoryMargins[type]`, lalu `margin` global. Nilai kosong mengikuti tingkat berikutnya dan 0 berarti tanpa margin. Margin aktual dihitung dari laba dibagi total jual dalam IDR setelah pembulatan. Pengaturan akun `users.pricingDefaults` berlaku untuk paket baru dan tidak menyertakan margin khusus item. Draft yang dibuka tetap memakai pengaturan tersimpan.
