# WeRent Backend

API backend untuk **Product Detail Page WeRent**: katalog produk sewa dan ringkasan ulasan (jumlah review & keseluruhan fit). Dibangun dengan [NestJS](https://docs.nestjs.com) 11 dan [Prisma](https://www.prisma.io) 7 di atas PostgreSQL (Supabase), dan dideploy di Render.

> Cakupan **Team 1 — Number of Review & Overall Fitting**. Rating, teks komentar, dan media ulasan adalah bagian Team 2 dan sengaja tidak dimasukkan ke skema ini.

## Fitur

- **Katalog produk** — daftar produk dengan paginasi (terbaru lebih dulu) dan detail produk.
- **Ringkasan review** — jumlah review, distribusi fit feedback (`RUNS_SMALL` / `TRUE_TO_SIZE` / `RUNS_LARGE`) dengan persentase dua desimal yang selalu berjumlah tepat `100.00`, serta `overallFit`.
- **Tulis ulasan** — buat review baru dan ubah fit feedback (endpoint publik; autentikasi belum diimplementasikan).
- **Update real-time** — stream Server-Sent Events saat ringkasan review berubah.
- **Dokumentasi API otomatis** — Swagger UI di `/docs`, OpenAPI JSON di `/docs-json`.
- **CORS yang bisa diatur** — origin frontend yang diizinkan dikontrol lewat `CORS_ORIGINS`.

## Teknologi

| Komponen        | Teknologi                                                 |
| --------------- | --------------------------------------------------------- |
| Runtime         | Node.js `^22.12.0`, TypeScript 5                          |
| Framework       | NestJS 11 (Express)                                       |
| Database        | PostgreSQL (Supabase) via Prisma 7 + `@prisma/adapter-pg` |
| Validasi        | class-validator + class-transformer                       |
| Dokumentasi API | @nestjs/swagger (OpenAPI)                                 |
| Testing         | Jest + Supertest                                          |
| Kualitas kode   | ESLint 9 + Prettier                                       |

## Endpoint

Base URL tanpa prefix dan tanpa segmen versi: path mulai dari root (`/products`, bukan `/api/products`). Respons berupa JSON, kecuali `GET /` (plain text) dan stream SSE. Semua endpoint publik; header `Authorization` (jika dikirim) diabaikan.

| Method  | Endpoint                                     | Keterangan                                                                                       |
| ------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GET`   | `/`                                          | Greeting default NestJS (`Hello World!`)                                                         |
| `GET`   | `/products?page=1&limit=20`                  | Daftar produk, terbaru dulu, dengan meta paginasi. `page` ≥ 1 dan `limit` 1–50, selain itu `400` |
| `GET`   | `/products/:id`                              | Detail produk. `400` jika `id` bukan UUID, `404` jika produk tidak ada                           |
| `GET`   | `/products/:productId/review-summary`        | Ringkasan review produk. `404` jika produk tidak ada                                             |
| `GET`   | `/products/:productId/review-summary/events` | Stream SSE update ringkasan review                                                               |
| `POST`  | `/products/:productId/reviews`               | Buat review (body `{ "fitFeedback": ... }`), memicu event ringkasan. `201`                       |
| `PATCH` | `/products/:productId/reviews/:reviewId`     | Ubah fit feedback review; event hanya diterbitkan jika nilai berubah                             |
| `GET`   | `/docs` · `/docs-json`                       | Swagger UI · OpenAPI JSON                                                                        |

Error memakai bentuk standar NestJS:

```json
{
  "statusCode": 404,
  "message": "Product … was not found",
  "error": "Not Found"
}
```

### Logika ringkasan review

- `reviewCount` menghitung **semua** review produk, termasuk yang tanpa fit feedback.
- `fitSummary.totalResponses` hanya menghitung review **dengan** fit feedback, jadi bisa lebih kecil dari `reviewCount`.
- Persentase dihitung hanya dengan bilangan bulat (metode _largest-remainder_, satuan 0.01%), sehingga totalnya **tepat** `100.00` dan deterministik. Remainder yang seri dipecahkan dengan urutan `RUNS_SMALL` → `TRUE_TO_SIZE` → `RUNS_LARGE`.
- `overallFit`: opsi dengan count terbanyak; seri → `MIXED`; tanpa respons fit → `null`.

Contoh respons (produk demo `…003` — 7 review, 1 tanpa fit feedback):

```json
{
  "productId": "00000000-0000-4000-a000-000000000003",
  "reviewCount": 7,
  "fitSummary": {
    "totalResponses": 6,
    "overallFit": "TRUE_TO_SIZE",
    "distribution": {
      "RUNS_SMALL": { "count": 1, "percentage": 16.67 },
      "TRUE_TO_SIZE": { "count": 4, "percentage": 66.67 },
      "RUNS_LARGE": { "count": 1, "percentage": 16.66 }
    }
  }
}
```

Aturan lengkap (pembulatan, kasus seri, skema respons/error, dan detail SSE) ada di [`docs/api.md`](docs/api.md).

### SSE update ringkasan

Client berlangganan lewat `GET /products/:productId/review-summary/events`. Setiap write yang berhasil (`POST` review, atau `PATCH` yang mengubah nilai) menerbitkan event:

```
event: review-summary.updated
data: {"productId":"…"}
```

Frontend cukup mengambil ulang `GET /review-summary` saat menerima event ini.

## Model data

![ERD model data](docs/assets/backend-data-model-erd.svg)

- **Product** — `id` (UUID), `name`, `description`, `rentalPrice` (rupiah utuh untuk satu kali sewa selama `rentalDurationDays` hari), `rentalDurationDays`, `imageUrl`, `createdAt`.
- **Review** — `id` (UUID), `productId` → `Product.id` (kolom foreign key terindeks), `fitFeedback` (`RUNS_SMALL` \| `TRUE_TO_SIZE` \| `RUNS_LARGE`, **nullable**), `createdAt`.

## Memulai

### Prasyarat

- Node.js `^22.12.0`
- PostgreSQL (lokal, atau Supabase — lihat [`docs/database.md`](docs/database.md))

### 1. Install dependencies

```bash
npm install
```

### 2. Konfigurasi environment

Salin `.env.example` menjadi `.env`, lalu isi:

| Variabel       | Keterangan                                                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`         | Port lokal; `.env.example` memakai `3001` (frontend Next.js memakai 3000). Fallback `3000` jika tidak di-set.                                                                             |
| `DATABASE_URL` | Koneksi runtime. Di Supabase gunakan **session pooler** URL (port 5432).                                                                                                                  |
| `DIRECT_URL`   | Opsional, khusus Prisma CLI untuk migrasi (koneksi langsung/session pooler, port 5432 — transaction pooler port 6543 tidak cocok untuk migrasi). Jika kosong, CLI memakai `DATABASE_URL`. |
| `CORS_ORIGINS` | Origin frontend yang diizinkan, dipisah koma, exact match tanpa wildcard (mis. `http://localhost:3000`). Kosong = request lintas origin dari browser diblokir.                            |

`.env` dimuat dengan `process.loadEnvFile()` (variabel yang sudah ada di shell tidak ditimpa) dan **tidak pernah di-commit**.

### 3. Generate Prisma Client & terapkan migrasi

Prisma Client di-generate ke `generated/prisma/` (folder ini di-gitignore, jadi wajib di-generate ulang setelah clone). File konfigurasi bernama `prisma7.config.ts`, sehingga setiap perintah Prisma CLI membutuhkan `--config prisma7.config.ts`:

```bash
npx prisma generate --config prisma7.config.ts          # generate client
npx prisma migrate status --config prisma7.config.ts    # cek status migrasi (read-only)
npx prisma migrate deploy --config prisma7.config.ts    # terapkan migrasi (menulis ke DB)
```

> ⚠️ Untuk database bersama (Supabase) gunakan **hanya** `migrate deploy` — perintah ini tidak pernah me-reset data. Jangan jalankan `migrate dev`, `db push`, atau `migrate reset` ke database bersama karena bisa menghapus data.

### 4. Isi data demo (opsional)

Seed mengisi 6 produk demo + 34 review demo (dari fixture, mencakup semua skenario ringkasan: dominan `RUNS_SMALL`, `TRUE_TO_SIZE`, `RUNS_LARGE`, `MIXED`, dan tanpa fit feedback) sekaligus melengkapi detail produknya. Mode default **dry run** (hanya baca, menampilkan rencana insert); ID demo tetap sehingga idempotent; tidak pernah menimpa detail yang sudah terisi dan tidak pernah menghapus data.

```bash
npm run seed               # dry run, read-only
npm run seed -- --apply    # tulis data demo (database bersama: minta persetujuan dulu)
```

### 5. Jalankan aplikasi

```bash
npm run start:dev      # development, watch mode
npm run start          # normal
npm run start:prod     # production (node dist/src/main)
```

Lalu buka:

- API: `http://localhost:<PORT>/products`
- Swagger UI: `http://localhost:<PORT>/docs`

### 6. Testing & kualitas kode

```bash
npm run test           # unit test (Jest)
npm run test:e2e       # e2e test (Supertest)
npm run test:cov       # coverage
npm run lint           # ESLint (dengan --fix)
npm run format         # Prettier
```

## Struktur proyek

```
├── docs/                          # Dokumentasi tim
│   ├── api.md                     # Referensi endpoint + aturan pembulatan persentase
│   ├── database.md                # Skema, keamanan RLS Supabase, migrasi, seed
│   ├── frontend-integration.md    # Panduan integrasi frontend (base URL, CORS)
│   └── assets/                    # Diagram ERD (PNG/SVG)
├── prisma/
│   ├── schema.prisma              # Model Product, Review, enum FitFeedback
│   ├── migrations/                # SQL migrasi
│   ├── seed.ts                    # Seed demo (dry run default, --apply untuk menulis)
│   └── generated/                 # Prisma Client hasil generate (tidak di-commit)
├── src/
│   ├── main.ts                    # Bootstrap: load .env, CORS, Swagger, listen PORT
│   ├── app.controller.ts          # GET / (greeting)
│   ├── prisma/                    # PrismaModule + PrismaService (adapter pg)
│   ├── products/                  # ProductsModule: controller, service, repository, swagger
│   └── reviews/                   # ReviewsModule: controller, service, repository,
│                                  #   fit-summary (perhitungan distribusi),
│                                  #   review-events.service (SSE), DTO
└── test/                          # E2E test (jest-e2e.json)
```

## Deployment

| Bagian   | Layanan                                           | Catatan                                                                                                                                                                                                                 |
| -------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | Render → `https://we-rent-backend.onrender.com`   | Render men-set `PORT` sendiri. Paket free tidur saat idle: request pertama setelah quiet period bisa lambat — tampilkan loading state, jangan dianggap error.                                                           |
| Database | Supabase                                          | `DATABASE_URL` = session pooler; `DIRECT_URL` untuk migrasi. RLS diaktifkan **tanpa policy** dan privilege `anon`/`authenticated` dicabut: Data API Supabase tidak bisa membaca tabel, data hanya dilayani backend ini. |
| Frontend | Vercel → `https://we-rent-frontend-pi.vercel.app` | Set `CORS_ORIGINS` di Render ke URL Vercel tersebut; URL preview Vercel juga harus ditambahkan eksplisit (tidak ada wildcard).                                                                                          |

Panduan lengkap integrasi frontend (base URL, CORS, polling, variabel per sisi): [`docs/frontend-integration.md`](docs/frontend-integration.md).

## Dokumentasi lanjutan

- [`docs/api.md`](docs/api.md) — referensi lengkap endpoint, skema respons/error, aturan pembulatan persentase & overall fit, dan detail stream SSE.
- [`docs/database.md`](docs/database.md) — variabel environment, skema, keamanan tabel (RLS/privilege Supabase), serta prosedur migrasi & seed yang aman untuk database bersama.
- [`docs/frontend-integration.md`](docs/frontend-integration.md) — base URL produksi/lokal, CORS, dan hal yang perlu disiapkan tim frontend.
