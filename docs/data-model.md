# Data model — Travel Dev

- `users`: `_id`, `email` (unique normalized), `name`, `passwordHash` (bcrypt), `disabled`, `createdAt`, `schemaVersion`.
- `sessions`: `_id` random session ID, `userId`, `expiresAt` (TTL index). JWT dalam cookie merujuk sesi server; logout menghapus sesi.
- `loginLimits`: `_id` email + 15-minute window, `attempts`, `expiresAt` (TTL). Maksimum 10 percobaan per email/window.
- `drafts`: `_id`, `ownerId` (indexed with updatedAt), `version`, `schemaVersion`, `data`, `status` (`draft`/`priced`), server-computed `totals`, `createdAt`, `updatedAt`.
- `data`: informasi klien/perjalanan, pax, currency/rates, markup, itinerary/notes, array items.
- `items`: discriminated union hotel/ferry/transport/golf; stable id, nullable vendorId, snapshot name/prices, quantities, optional module fields. Semua harga nullable dan nonnegative.

Fase 2: `vendors` dengan ownerId/organizationId, type, contact dan corporate rates (currency, weekday/weekend, validFrom/validUntil, route/course/holes). Draft menyimpan snapshot rate; vendorId hanya referensi. Jangan melakukan join ke live corporate price saat menghitung draft historis. Jika multi-organization diperkenalkan, migrasikan scope dengan explicit membership checks; jangan mengganti ownerId berdasarkan input klien.

Full transport rate adalah harga paket seluruh layanan per hari. Transfer rate adalah per trip/unit atau per pax. Golf extras adalah alokasi per pax. Modifikasi definisi billing di masa depan harus menaikkan schemaVersion dan menyertakan migrasi eksplisit.
