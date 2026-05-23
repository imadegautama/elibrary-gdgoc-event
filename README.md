# 📚 E-Library REST API

> Sebuah repository yang dibuat dalam studi kasus event **GDGOC (Google Developer Student Clubs / Google Developer Groups On Campus) Primakara**.

Proyek ini adalah sistem backend API untuk perpustakaan digital modern yang dibangun menggunakan arsitektur serverless/edge computing. API ini didesain agar cepat, scalable, dan efisien dengan memanfaatkan ekosistem Cloudflare.

## 🚀 Tech Stack

- **Framework:** [Hono](https://hono.dev/) - Framework web ultra-cepat untuk Edge environments.
- **Compute:** [Cloudflare Workers](https://workers.cloudflare.com/)
- **Database:** [Cloudflare D1](https://developers.cloudflare.com/d1/) - Serverless SQLite.
- **Storage:** [Cloudflare R2](https://developers.cloudflare.com/r2/) - Penyimpanan objek (S3-compatible) untuk gambar/cover buku.
- **Validation & Docs:** Zod & `@hono/zod-openapi` (Otomatisasi Swagger UI).
- **Testing:** Vitest

## ✨ Fitur Utama

- **Authentication & Authorization**: Registrasi, Login, dan manajemen hak akses (Admin vs Member) menggunakan JWT secara aman.
- **Katalog Buku & Kategori**: API CRUD lengkap untuk manajemen data penulis, kategori, dan buku.
- **Sistem Peminjaman (Borrowing)**: Peminjaman buku terotomatisasi yang memotong stok secara real-time.
- **Penalti Keterlambatan (Fines)**: Sistem denda otomatis menggunakan **Cloudflare Cron Triggers** (`scheduled` events) yang menghitung keterlambatan secara otomatis.
- **Manajemen File**: Upload dan download aset/file gambar langsung ke Cloudflare R2.
- **Live API Documentation**: Dokumentasi OpenAPI interaktif menggunakan Swagger UI.

## 🛠️ Cara Menjalankan di Lokal (Local Development)

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database Lokal (D1)

Jalankan migrasi skema tabel untuk membuat database SQLite di lingkungan lokal:

```bash
npm run db:migrate:local
```

_(Opsional)_ Jika ingin menambahkan akun admin langsung via terminal:

```bash
node seed_admin.cjs
```

### 3. Jalankan Server Dev

```bash
npm run dev
```

Server akan berjalan di `http://localhost:8787`.
Anda bisa langsung mengakses dokumentasi interaktif Swagger UI di: **`http://localhost:8787/ui`**

## ☁️ Deployment ke Cloudflare

1. Login ke akun Cloudflare Anda via Wrangler:
   ```bash
   npx wrangler login
   ```
2. Buat resource D1 dan R2 di Cloudflare:
   ```bash
   npx wrangler d1 create elibrary-db
   npx wrangler r2 bucket create elibrary-storage
   ```
   _(Jangan lupa mengupdate `database_id` di file `wrangler.toml` Anda dengan ID yang didapat dari perintah di atas)_
3. Migrasi skema database ke production:
   ```bash
   npm run db:migrate:remote
   ```
4. Upload rahasia (JWT Secret) ke production:
   ```bash
   npx wrangler secret put JWT_SECRET
   ```
5. Deploy project:
   ```bash
   npm run deploy
   ```

---
