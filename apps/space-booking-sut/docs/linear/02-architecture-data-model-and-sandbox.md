# 02 — Architecture, Data Model & Sandbox Isolation

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> **Lokasi Kode:** `apps/space-booking-sut/` (sub-app mandiri pada branch `feat/labs-space-booking-sut`)

---

## 1. Ringkasan Arsitektur & Stack

| Layer | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Backend API & Server** | **TypeScript + Hono** (runtime Bun) | Sangat ringan, standar Web Fetch API (`Request`/`Response`), bawaan JWT HS256 (`hono/jwt`), mudah dijalankan lokal maupun dikemas ke Docker container. |
| **OpenAPI & Swagger UI** | Spec OpenAPI 3.0.3 (`/openapi.json`) + Swagger UI (`/docs`) | Referensi interaktif Sesi 1 untuk eksplorasi endpoint tanpa tool eksternal. |
| **Frontend Web UI** | **React 19 + Vite + React Router** | Minimalis, semantic HTML ketat, cepat di-build, disajikan *same-origin* oleh server Hono. |
| **Database** | **SQLite (`bun:sqlite`)** dengan WAL mode & transaksi atomik | Zero external setup, `POST /testing/reset` berjalan dalam `<10ms`, aman untuk transaksi atomik wallet + voucher + booking. |
| **Deployment** | VPS non-root (`systemd --user`) + Cloudflare Tunnel (`https://labs.testingwithekki.com`) & `Dockerfile` | Satu base URL melayani API, Web UI, WebP lokal (`/images/*`), `/openapi.json`, dan `/docs` tanpa CORS. |

### Same-Origin Content Negotiation (`GET /spaces`, `GET /spaces/:id` & `GET /bookings`) + Static WebP Assets
Karena `/spaces`, `/spaces/:id`, dan `/bookings` digunakan baik sebagai endpoint API (`GET /spaces`, `GET /spaces/:id`, `GET /bookings`) maupun route Web UI (Katalog Ruang, Detail Ruang, dan Booking Saya), server menerapkan *content negotiation* deterministik:
- **Request Browser Navigation** (`Sec-Fetch-Mode: navigate`, `Sec-Fetch-Dest: document`, atau header `Accept` mengandung `text/html` tanpa `application/json`) → mengembalikan SPA `index.html` (`200 text/html`).
- **Request API** (`Accept: application/json`, `Accept: */*`, Playwright `APIRequestContext`, `curl`, Swagger UI, dan `fetch()` dari React SPA yang mengirim `Accept: application/json`) → mengembalikan respon JSON API.
- **Static Space Images (`/images/*`):** Server melayani gambar `.webp` lokal (`GET /images/spaces/<id>.webp`) dengan prioritas `dist/client/images` lalu fallback `src/client/public/images`, lengkap dengan proteksi *path traversal* (`path.resolve` boundary + null-byte guard → `404`).

---

## 2. Skema Database & Relasi (SQLite)

Seluruh tabel data dinamis memiliki kolom `sandbox_id` sebagai bagian dari **Composite Primary Key** dan **Unique Constraint**, sehingga dua sandbox berbeda (`sb-1` dan `sb-2`) dapat memiliki ID ruang, email akun, dan kode voucher deterministik yang sama persis tanpa bentrok.

### Tabel `users`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `id` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, id)` |
| `name` | `TEXT` | `NOT NULL` | Nama lengkap user |
| `email` | `TEXT` | `NOT NULL` | `UNIQUE (sandbox_id, email)` (lowercase) |
| `password_hash` | `TEXT` | `NOT NULL` | Hash PBKDF2-SHA256 (`pbkdf2$<saltHex>$<hashHex>`) |
| `role` | `TEXT` | `CHECK (role IN ('MEMBER', 'APPROVER'))` | Role RBAC |
| `wallet_balance` | `INTEGER` | `NOT NULL DEFAULT 1000000` | Saldo dalam Rupiah (integer) |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

### Tabel `spaces`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `id` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, id)` |
| `display_order` | `INTEGER` | `NOT NULL DEFAULT 0` | Urutan default (`sort=featured`) |
| `name` | `TEXT` | `NOT NULL` | Nama ruang |
| `city` | `TEXT` | `NOT NULL` | Kota (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`) |
| `address` | `TEXT` | `NOT NULL` | Alamat singkat ruang |
| `capacity` | `INTEGER` | `NOT NULL` | Kapasitas maksimal peserta (`4`–`20`) |
| `hourly_rate` | `INTEGER` | `NOT NULL` | Tarif per jam dalam Rupiah |
| `facilities` | `TEXT` | `NOT NULL` | JSON array string fasilitas |
| `description` | `TEXT` | `NOT NULL` | Deskripsi ruang |
| `category` | `TEXT` | `NOT NULL DEFAULT 'Meeting Room'` | Kategori ruang (5 tipe) |
| `floor` | `TEXT` | `NOT NULL DEFAULT 'Lantai 1'` | Info lantai/lokasi |
| `rating` | `REAL` | `NOT NULL DEFAULT 4.8` | Rating ruang (`4.7`–`4.9`) |
| `review_count` | `INTEGER` | `NOT NULL DEFAULT 20` | Jumlah ulasan |
| `operating_hours` | `TEXT` | `NOT NULL DEFAULT '08:00–21:00 WIB'` | Jam operasional |
| `image_url` | `TEXT` | `NOT NULL DEFAULT ''` | Path foto WebP (`/images/spaces/<id>.webp`) |
| `cancellation_policy` | `TEXT` | `NOT NULL` | Ringkasan kebijakan pembatalan |

### Tabel `vouchers`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `code` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, code)` (UPPERCASE) |
| `type` | `TEXT` | `CHECK (type IN ('PERCENT', 'FIXED'))` | Jenis diskon |
| `value` | `INTEGER` | `NOT NULL` | Persentase (`20`) atau nominal Rupiah (`50000`) |
| `min_spend` | `INTEGER` | `NOT NULL` | Subtotal minimal sebelum diskon |
| `quota` | `INTEGER` | `NOT NULL` | Sisa kuota pemakaian |
| `expires_at` | `TEXT` | `NOT NULL` | Batas berlaku ISO-8601 |

### Tabel `bookings`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `id` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, id)` |
| `booking_code` | `TEXT` | `NOT NULL DEFAULT ''` | Kode booking singkat (`BK-XXXXXX`) |
| `space_id` | `TEXT` | `NOT NULL` | Referensi ke `spaces(sandbox_id, id)` |
| `user_id` | `TEXT` | `NOT NULL` | Pemilik booking (`MEMBER`) |
| `date` | `TEXT` | `NOT NULL` | Tanggal booking (`YYYY-MM-DD`) |
| `start_time` | `TEXT` | `NOT NULL` | Jam mulai (`HH:MM`) |
| `end_time` | `TEXT` | `NOT NULL` | Jam selesai (`HH:MM`) |
| `attendees` | `INTEGER` | `NOT NULL` | Jumlah peserta |
| `purpose` | `TEXT` | `NULL` | Keperluan meeting opsional (maks. 200 karakter) |
| `subtotal` | `INTEGER` | `NOT NULL` | Tarif sebelum diskon |
| `discount` | `INTEGER` | `NOT NULL DEFAULT 0` | Nominal diskon voucher |
| `total_amount` | `INTEGER` | `NOT NULL` | Nominal bersih dipotong dari wallet |
| `voucher_code` | `TEXT` | `NULL` | Kode voucher yang dipakai (jika ada) |
| `status` | `TEXT` | `CHECK (status IN ('PENDING_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED'))` | Status booking |
| `rejection_reason` | `TEXT` | `NULL` | Diisi saat status `REJECTED` |
| `approved_by` | `TEXT` | `NULL` | ID `APPROVER` yang menyetujui/menolak |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

### Tabel `wallet_transactions`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `id` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, id)` (`wtx-...`) |
| `user_id` | `TEXT` | `NOT NULL` | Pemilik mutasi wallet |
| `booking_id` | `TEXT` | `NULL` | ID booking terkait (`NULL` pada `INITIAL_CREDIT`) |
| `type` | `TEXT` | `CHECK (type IN ('INITIAL_CREDIT', 'BOOKING_DEBIT', 'BOOKING_REFUND_CANCEL', 'BOOKING_REFUND_REJECT'))` | Jenis mutasi saldo |
| `amount` | `INTEGER` | `NOT NULL` | Nominal mutasi bertanda (`+` kredit, `-` debit) |
| `balance_after` | `INTEGER` | `NOT NULL` | Saldo setelah transaksi berjalan |
| `description` | `TEXT` | `NOT NULL` | Deskripsi mutasi (memuat `bookingCode` & nama ruang) |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

*(Tabel `spaces` dan `bookings` juga dilengkapi migrasi idempoten `ensureColumn` di `src/server/db.ts` untuk upgrade aman database SQLite v1.x yang sudah ada di disk.)*

### Tabel `notifications`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `sandbox_id` | `TEXT` | `NOT NULL` | Identifier sandbox isolasi |
| `id` | `TEXT` | `NOT NULL` | `PRIMARY KEY (sandbox_id, id)` |
| `user_id` | `TEXT` | `NOT NULL` | Penerima notifikasi |
| `booking_id` | `TEXT` | `NULL` | ID booking terkait |
| `type` | `TEXT` | `NOT NULL` | Tipe event notifikasi |
| `title` | `TEXT` | `NOT NULL` | Judul singkat notifikasi |
| `message` | `TEXT` | `NOT NULL` | Detail pesan (termasuk alasan reject) |
| `is_read` | `INTEGER` | `NOT NULL DEFAULT 0` | `0` = belum dibaca, `1` = sudah dibaca |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

### Tabel `sandboxes`
Menyimpan daftar `sandbox_id` yang sudah di-seed (`PRIMARY KEY (sandbox_id)`), sehingga akses pertama ke sandbox baru langsung men-seed data deterministik otomatis (*lazy auto-seed*) tanpa error tabel kosong.

---

## 3. Alur Auth JWT & Isolasi `X-Sandbox-Id`

### Alur JWT (`Authorization: Bearer <token>`)
1. Client memanggil `POST /auth/login` dengan `{ email, password }` dan header opsional `X-Sandbox-Id`.
2. Server memverifikasi password dan menandatangani JWT HS256 dengan payload `{ sub, email, role, sandboxId, iat, exp }`.
3. Pada setiap endpoint terproteksi, middleware auth:
   - Memeriksa header `Authorization: Bearer <token>`. Jika tidak ada/format salah/signature invalid/expired → **`401`**.
   - Memastikan `payload.sandboxId === requestSandboxId` dan user masih ada di tabel `users` pada sandbox tersebut. Jika tidak cocok → **`401`**.
   - Menyuntikkan objek `authUser` (termasuk `walletBalance` terbaru dari DB) ke request context.

### Cara Kerja `X-Sandbox-Id` (API ↔ Web UI Hybrid Sync)
1. **Default:** Jika header `X-Sandbox-Id` tidak dikirim atau kosong, server menggunakan `"default"`. Karakter diizinkan: alfanumerik, `-`, `_`, `.` (maks. 64 karakter; di-trim).
2. **Playwright `extraHTTPHeaders`:** Ketika Playwright membuat browser context dengan `extraHTTPHeaders: { 'X-Sandbox-Id': 'worker-1' }`, browser otomatis mengirim header ini di setiap navigasi halaman maupun `fetch()` ke API. Server juga menyisipkan `<meta name="twe-sandbox-id" content="worker-1">` pada HTML respons dan frontend **tidak menimpa** header tersebut dengan `"default"`.
3. **Query Parameter `?sandbox=<id>`:** Ketika pengguna membuka URL seperti `/spaces?sandbox=peserta-1`, frontend menyimpan `peserta-1` ke `sessionStorage` saja (tanpa `localStorage`, agar sandbox tidak bocor antar tab browser maupun bentrok dengan Playwright `storageState` + `extraHTTPHeaders`) lalu melampirkan header `X-Sandbox-Id: peserta-1` pada setiap request `fetch()`.
4. **`POST /testing/reset`:** Menghapus data dari tabel `wallet_transactions`, `notifications`, `bookings`, `vouchers`, `spaces`, `users` **hanya untuk `WHERE sandbox_id = ?`** dalam satu transaksi SQLite, lalu men-seed ulang data awal deterministik (termasuk mutasi `INITIAL_CREDIT` untuk akun `MEMBER`) dalam `<100ms`. Sandbox pekerja selain `"default"` yang kedaluwarsa (`SANDBOX_TTL_HOURS`, default 24 jam) dibersihkan periodik oleh `pruneStaleSandboxes`.

---

## 4. Seed Data Deterministik Default

### A. 3 Akun Default (Password semua akun: `Password123!`)
| ID | Nama | Email | Password | Role | Saldo Awal | Kegunaan QA |
| :--- | :--- | :--- | :--- | :--- | ---: | :--- |
| `user-member-1` | Budi Santoso | `member1@twe.test` | `Password123!` | `MEMBER` | `Rp 1.000.000` | Pemesan utama (happy path, voucher, cancel) |
| `user-member-2` | Siti Rahma | `member2@twe.test` | `Password123!` | `MEMBER` | `Rp 1.000.000` | Uji **IDOR `403`** pada booking & notifikasi milik `member1` |
| `user-approver-1` | Andi Wijaya | `approver@twe.test` | `Password123!` | `APPROVER` | `Rp 0` | Uji RBAC `403`, Approve, dan Reject di `/approvals` |

### B. 12 Ruang Meeting & Coworking (4 Kota)
| Order | ID | Nama Ruang | Kota | Kategori | Lantai | Kapasitas | Tarif / Jam | Rating (Ulasan) | Contoh Skenario QA |
| :---: | :--- | :--- | :--- | :--- | :--- | ---: | ---: | :---: | :--- |
| `1` | `space-jkt-merdeka` | Ruang Merdeka | Jakarta | `Meeting Room` | `Lantai 12` | `6` | `Rp 150.000` | `4.8 (32)` | 2 jam = `Rp 300.000` (`CONFIRMED`); 4 jam = `Rp 600.000` (`PENDING_APPROVAL`, jadi `Rp 480.000` pakai `HEMAT20`) |
| `2` | `space-jkt-sudirman` | Auditorium Sudirman | Jakarta | `Auditorium` | `Lantai 3 · Main Hall` | `20` | `Rp 350.000` | `4.9 (48)` | 2 jam = `Rp 700.000` (`PENDING_APPROVAL`); 3 jam = `Rp 1.050.000` (uji `MIN1JT` / saldo kurang) |
| `3` | `space-bdg-dago` | Studio Dago | Bandung | `Creative Studio` | `Lantai 2` | `8` | `Rp 120.000` | `4.8 (26)` | 2 jam = `Rp 240.000` (`CONFIRMED`, lolos `minSpend` `HEMAT20`) |
| `4` | `space-bdg-braga` | Boardroom Braga | Bandung | `Boardroom` | `Lantai 5` | `12` | `Rp 250.000` | `4.9 (31)` | 2 jam = `Rp 500.000` (tepat di batas `>= 500.000` → `PENDING_APPROVAL`) |
| `5` | `space-jog-malioboro` | Pod Malioboro | Yogyakarta | `Focus Pod` | `Lantai 2` | `4` | `Rp 80.000` | `4.7 (24)` | 1 jam = `Rp 80.000` (tarif terendah; di bawah `minSpend` `HEMAT20` `200.000`) |
| `6` | `space-sby-tunjungan` | Boardroom Tunjungan | Surabaya | `Boardroom` | `Lantai 15` | `14` | `Rp 280.000` | `4.9 (33)` | Halaman 1 item ke-6 (`Surabaya`), fasilitas lengkap 5 item |
| `7` | `space-jkt-kemang` | Creative Loft Kemang | Jakarta | `Creative Studio` | `Lt. 3 · South Wing` | `8` | `Rp 180.000` | `4.9 (35)` | Halaman 2 item pertama, filter `Whiteboard` + `Smart TV` |
| `8` | `space-jkt-scbd` | Focus Pod SCBD | Jakarta | `Focus Pod` | `Lantai 18` | `4` | `Rp 110.000` | `4.7 (29)` | Halaman 2, fasilitas `Soundproof` |
| `9` | `space-bdg-riau` | Ruang Riau | Bandung | `Meeting Room` | `Lantai 2` | `6` | `Rp 135.000` | `4.8 (23)` | Halaman 2, filter `Whiteboard` + `Smart TV` |
| `10` | `space-jog-palagan` | Paviliun Palagan | Yogyakarta | `Meeting Room` | `Lt. 1 · Courtyard` | `10` | `Rp 160.000` | `4.9 (27)` | Halaman 2, filter `Whiteboard` + `Smart TV` |
| `11` | `space-jog-prawirotaman` | Studio Prawirotaman | Yogyakarta | `Creative Studio` | `Lt. 2 · Terrace` | `8` | `Rp 130.000` | `4.8 (19)` | Halaman 2, kategori `Creative Studio` |
| `12` | `space-sby-pakuwon` | Ruang Pakuwon | Surabaya | `Meeting Room` | `Lantai 9` | `6` | `Rp 145.000` | `4.7 (21)` | Halaman 2 item terakhir (`Surabaya`, `Soundproof`) |

### C. 5 Skenario Voucher (Mendukung Data-Driven Testing JSON)
| Kode | Tipe & Nilai | `minSpend` | `quota` | `expiresAt` | Hasil Ekspektasi |
| :--- | :--- | ---: | ---: | :--- | :--- |
| `HEMAT20` | `PERCENT` `20%` | `Rp 200.000` | `5` | `2099-12-31T23:59:59.000Z` | **Valid (`201`)** — diskon 20%, kuota berkurang 1 |
| `EXPIRED10` | `PERCENT` `10%` | `Rp 100.000` | `10` | `2020-01-01T00:00:00.000Z` | **Gagal (`422`)** — voucher sudah kedaluwarsa |
| `HABIS50` | `FIXED` `Rp 50.000` | `Rp 100.000` | `0` | `2099-12-31T23:59:59.000Z` | **Gagal (`422`)** — kuota voucher sudah habis |
| `MIN1JT` | `FIXED` `Rp 100.000` | `Rp 1.000.000` | `5` | `2099-12-31T23:59:59.000Z` | **Gagal (`422`)** jika `subtotal < 1.000.000` |
| `TIDAKADA` | *(tidak ada di DB)* | — | — | — | **Gagal (`422`)** — kode voucher tidak ditemukan |
