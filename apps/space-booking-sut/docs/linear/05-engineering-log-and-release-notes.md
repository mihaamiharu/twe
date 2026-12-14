# 05 — Engineering Log & Release Notes

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> Dokumen ini mencatat progres kronologis per milestone (`M1` → `M6`), keputusan teknis (*trade-offs*), dan catatan perilaku aplikasi agar QA terbiasa membaca release notes sebelum menjalankan regression testing.

---

## Release `v2.0.0` — Production-Grade Experience

### Konteks Perubahan
Setelah rilis `v1.1.0` sukses memvalidasi alur inti dan realistic locators, versi `v2.0.0` menghadirkan peningkatan menyeluruh pada katalog ruang, fitur pra-booking, transparansi saldo wallet, serta estetika aplikasi SaaS siap produksi tanpa mengorbankan determinisme test maupun kompatibilitas mundur *starter repo*:

1. **Katalog 12 Ruang di 4 Kota & Foto Lokal WebP:**
   - Memperluas seed katalog dari 5 ruang (3 kota) menjadi **12 ruang di 4 kota** (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`) dan 5 kategori (`Meeting Room`, `Creative Studio`, `Boardroom`, `Focus Pod`, `Auditorium`) lengkap dengan atribut `category`, `floor`, `rating`, `reviewCount`, `operatingHours`, `imageUrl`, dan `cancellationPolicy` (`src/server/seed.ts`, `src/server/db.ts`).
   - Menambahkan 12 aset foto lokal `.webp` (`src/client/public/images/spaces/*.webp`) yang disajikan aman oleh `src/server/app.ts` di `/images/*` (prioritas `dist/client/images`, fallback `src/client/public/images`, dan proteksi *path traversal*).
   - `GET /spaces` diperkaya dengan filter `category`, multi-`facility` (dipisah koma maupun query berulang), `sort` (`featured`, `price_asc`, `price_desc`, `capacity_desc`, `rating_desc`), serta paginasi server-side opsional (`page`, `limit`, respon `{ items, total, page, limit, totalPages }`). Tanpa `page`/`limit`, seluruh item yang cocok dikembalikan untuk menjaga kompatibilitas API & starter test.
2. **Halaman Detail Ruang (`/spaces/:id`) & Slot Availability Checker:**
   - `GET /spaces/:id` kini mendukung `?date=YYYY-MM-DD` opsional untuk mengembalikan `bookedSlots` aktif (`422` bila format `date` invalid) serta *content negotiation* `Accept: text/html` agar navigasi langsung ke `/spaces/:id` menyajikan SPA.
   - Menambahkan halaman `src/client/pages/SpaceDetailPage.tsx` dengan `<nav aria-label="Breadcrumb">`, hero foto ruang, metadata lengkap, kebijakan pembatalan, pemilih jadwal interaktif **`Cek Ketersediaan Slot`** (`Tersedia` / `Terisi`), penanganan `404` (`Ruang tidak ditemukan`), dan tombol sticky `Pesan Ruang` menggunakan komponen bersama `BookingDrawer.tsx`.
3. **Pratinjau Voucher (`POST /vouchers/preview`), `bookingCode` & `purpose`:**
   - Menambahkan endpoint `POST /vouchers/preview` (`src/server/routes/vouchers.ts`, `src/server/vouchers.ts`) untuk menyimulasikan validasi 5 skenario DDT dan menghitung `discount`, `totalAmount`, serta `requiresApproval` secara *read-only* tanpa menyentuh kuota voucher atau saldo wallet.
   - Menambahkan `bookingCode` (`BK-XXXXXX`) dan field opsional `purpose` (`Keperluan Meeting`, maks. 200 karakter → `422` bila lebih) pada `POST /bookings`, plus tombol **`Terapkan`** & **`Hapus`** voucher di `BookingDrawer.tsx` beserta evaluasi dinamis peringatan `PENDING_APPROVAL` berdasarkan total bersih efektif.
4. **Wallet Transactions Ledger (`GET /wallet/transactions`) & Pencarian Approval (`GET /bookings?q=`):**
   - Menambahkan tabel `wallet_transactions` dan endpoint `GET /wallet/transactions` (`src/server/routes/wallet.ts`) yang mencatat `INITIAL_CREDIT` (`+1.000.000` saat seed & register), `BOOKING_DEBIT`, `BOOKING_REFUND_CANCEL`, dan `BOOKING_REFUND_REJECT` beserta `balanceAfter`.
   - Menambahkan panel **`Riwayat Saldo`** dan modal **`Detail Booking`** di `/bookings`, serta search bar **`Cari Pengajuan`** (`GET /bookings?q=...`) dan modal **`Detail Pengajuan Booking`** di `/approvals`.
5. **Polish Header/Footer (`Layout.tsx`) & OpenAPI v2.0.0:**
   - Merapikan `<header>` (`TWE Space` bersih tanpa `Labs`, `Sandbox:`, atau `API Docs`) dan memindahkan informasi operasional 4 kota, kebijakan pembatalan, tautan `API Docs`/`OpenAPI`, dan indikator `Sandbox: <id>` ke `<footer>` (`role="contentinfo"`).
   - Memperbarui `src/server/openapi.ts` ke versi `2.0.0` termasuk skema `WalletTransaction` dan `VoucherPreviewResponse`.
6. **Ekspansi QA Test Suite & Sinkronisasi Linear Docs:**
   - Memperluas [tests/api.test.ts](../../tests/api.test.ts) dan [tests/sandbox-parallel.test.ts](../../tests/sandbox-parallel.test.ts) hingga **21 test case (473 `expect()` assertions)** dan [tests/e2e/hybrid-smoke.spec.ts](../../tests/e2e/hybrid-smoke.spec.ts) menjadi **7 skenario Playwright Chromium paralel**.
   - Memverifikasi kompatibilitas penuh `starter-playwright/` (`npx tsc --noEmit` 0 errors dan **8/8 passed** terhadap server v2.0.0), serta menyelaraskan seluruh dokumen `docs/linear/*` dan `issues/M3..M6`.

---

## Release `v1.1.0` — Production UI/UX & Realistic Locator Revamp

### Konteks Perubahan
Setelah review terhadap versi awal (`v1.0.0`), antarmuka Web UI dinilai masih terlalu datar (*wireframe-like*) dan locator sengaja dibuat terlalu "terlalu mudah/sintetis" (misal `aria-label` khusus di tiap kartu dan label tombol yang disederhanakan agar unik). Pada `v1.1.0`, seluruh 4 halaman Web UI ditingkatkan menyerupai aplikasi SaaS produksi nyata tanpa mengubah kontrak backend API sedikit pun:

1. **Design System Editorial & Komponen Produksi (`lucide-react`, `SpaceThumbnail`, `Modal`):**
   - Menambahkan ilustrasi SVG arsitektural lokal per ruang (`src/client/components/SpaceThumbnail.tsx`) tanpa ketergantungan aset eksternal.
   - Menambahkan komponen `Modal` aksesibel (`role="dialog"`, `aria-modal="true"`, backdrop click & `Escape`) untuk varian modal konfirmasi maupun slide-over drawer.
   - Menambahkan animasi shimmer skeleton loader saat `GET /spaces` dimuat serta floating toast `role="status"` untuk feedback aksi global.
2. **Global Navigation Header (`Layout.tsx`, `auth-context.tsx`):**
   - Menambahkan pill saldo wallet untuk `MEMBER`, **Notification Bell Popover** (`{unreadCount} belum dibaca` + aksi cepat `Tandai dibaca` + tautan `Lihat semua`), dan **User Account Menu Dropdown** (avatar inisial, email, role pill, serta tombol `Keluar`).
   - State notifikasi di `AuthContext` diikat ke primitif `user?.id` agar terhindar dari loop re-fetch.
3. **Production Flows per Halaman:**
   - **`/login` & `/register`:** Layout *split-screen* dua kolom lengkap dengan showcase fitur, `<details>` **Lihat akun demo**, tombol show/hide password (`Tampilkan password`), dan teks tautan realistis (`Daftar` / `Masuk`) yang melatih *scoping* navbar vs body.
   - **`/spaces`:** Grid 3 kolom kartu ruang dengan quick city filter chips, tombol `Cari` & `Reset`, tombol identik `Pesan Ruang` di tiap kartu, serta **Slide-Over Booking Drawer** lengkap dengan duration quick chips (`1–4 Jam`) dan layar **Booking Berhasil!** (receipt).
   - **`/bookings`:** KPI summary strip (3 metrik), **Status Filter Tabs** (`Semua`, `Menunggu Approval`, `Terkonfirmasi`, `Ditolak`, `Dibatalkan`), dan **Cancel Confirmation Modal** (`Batalkan booking ini?` → `Ya, Batalkan`) sebelum pembatalan dieksekusi.
   - **`/approvals`:** KPI summary strip, tabs `Perlu Persetujuan` vs `Riwayat`, **Data Table** (`<table>`), serta **Reject Modal** (`Tolak Booking`) dengan validasi alasan wajib di `role="alert"` di dalam modal.
4. **Natural Indonesian Copywriting Polish:**
   - Seluruh copy UI serta pesan error/notifikasi/deskripsi ruang backend (`src/server/seed.ts`, `bookings.ts`, `middleware.ts`, `notifications.ts`) diselaraskan ke Bahasa Indonesia modern yang kasual dan natural (memakai sapaan `"kamu"`, label ringkas, dan tetap mempertahankan kode status/keyword uji DDT).
5. **Penyesuaian Test & Dokumentasi:**
   - Menghapus `aria-label` sintetis pada kartu/baris agar QA berlatih `.filter({ hasText })`, `getByRole('row')`, `getByRole('dialog')`, dan `getByRole('tab')`.
   - Memperbarui [tests/api.test.ts](../../tests/api.test.ts), [tests/e2e/hybrid-smoke.spec.ts](../../tests/e2e/hybrid-smoke.spec.ts), [starter-playwright/pages/ApprovalsPage.ts](../../starter-playwright/pages/ApprovalsPage.ts), [starter-playwright/pages/LoginPage.ts](../../starter-playwright/pages/LoginPage.ts), dan dokumentasi Linear (`03`, `04`, `05`, `M2`, `M5`, `M6`).
6. **Hardening VPS & Deployment Non-Root (`systemd --user` + Cloudflare Tunnel Ready):**
   - Menambahkan konfigurasi `HOST`, `SANDBOX_TTL_HOURS` (`24` jam), graceful shutdown (`SIGINT`/`SIGTERM`), serta pembersihan periodik sandbox worker kedaluwarsa (`pruneStaleSandboxes` di `src/server/db.ts`) agar DB WAL dan memori tetap terjaga.
   - Menambahkan unit systemd user (`deploy/twe-labs-sut.service`, `deploy/twe-labs-tunnel.service`), script `deploy/deploy.sh` (non-root user `dev` dengan database di `~/.local/share/twe-labs/sut.sqlite` dan secret di `~/.config/twe-labs/sut.env`), serta panduan koneksi domain `https://labs.testingwithekki.com` lewat Cloudflare Tunnel & WAF skip rule di [deploy/README.md](../../deploy/README.md).

---

## Release `v1.0.0` (Batch 1 Baseline — Branch `feat/labs-space-booking-sut`)

### Spec-First Baseline
- **Branch:** `feat/labs-space-booking-sut` dibuat dari `main` di repo `twe`.
- **Isolasi dari Web Utama TWE:** SUT ditempatkan sebagai sub-app mandiri di `apps/space-booking-sut/` agar endpoint root (`/health`, `/docs`, `/openapi.json`, `/auth/*`, `/spaces`, `/bookings`, `/approvals`, `/notifications`, `/testing/reset`) disajikan *same-origin* dari satu base URL tanpa bertabrakan dengan route utama `testingwithekki.com`.
- **Linear Sync:** Seluruh 5 Project Documents dan 20 Issues (`M1`–`M6`) ditulis *spec-first* dalam Markdown standar beserta script `scripts/sync-linear.ts` (idempotent GraphQL sync via `LINEAR_API_KEY`).

---

### Milestone 1 — Foundation, Sandbox Isolation & Seed (`Done`)
- **Apa yang dibangun:**
  - Server TypeScript + Hono (`src/server/app.ts`, `src/server/index.ts`) + SQLite WAL (`src/server/db.ts`) dengan composite primary key `(sandbox_id, id/code)` pada seluruh tabel dinamis.
  - Middleware `X-Sandbox-Id` (default `"default"`, validasi regex `422` jika invalid) + *lazy auto-seed* + endpoint `POST /testing/reset`.
  - Endpoint `GET /health`, `GET /openapi.json` (OpenAPI 3.0.3 lengkap), dan `GET /docs` (Swagger UI interaktif same-origin).
- **Keputusan Teknis (*Trade-offs*):**
  - Hash PBKDF2-SHA256 untuk 3 akun seed di-cache satu kali di memori (`getSeedPasswordHash`), sehingga `POST /testing/reset` tereksekusi dalam **~1–3ms** (jauh di bawah batas target `<100ms`).
  - Content negotiation (`wantsHtml`) membedakan navigasi browser (`Sec-Fetch-Dest: document` / `Sec-Fetch-Mode: navigate` / `Accept: text/html`) vs API (`Accept: application/json` / `*/*`) pada path bersama `/spaces` dan `/bookings`.

### Milestone 2 — Auth & RBAC (`Done`)
- **Apa yang dibangun:**
  - `POST /auth/register` (`201`, role terkunci `MEMBER`, saldo awal `Rp 1.000.000`, email duplikat case-insensitive `409`, validasi `422`), `POST /auth/login` (`200`, gagal `401`), dan `GET /auth/me` (`200` saldo terbaru dari DB).
  - JWT HS256 (`src/server/jwt.ts`) menyertakan claim `sandboxId`; middleware `requireAuth` menolak token lintas sandbox dengan `401`.
  - Middleware `requireRole` memastikan `401` selalu dievaluasi sebelum `403`.

### Milestone 3 — Spaces Catalog & Booking Engine (`Done`)
- **Apa yang dibangun:**
  - `GET /spaces` mendukung filter `city`, `minCapacity`, `date` (melampirkan `bookedSlots` aktif), dan `q` (`422` jika parameter invalid), plus `GET /spaces/:id` (`404` jika tidak ada).
  - `POST /bookings` khusus `MEMBER` (`APPROVER` → `403`) dengan validasi tanggal masa lalu, `endTime <= startTime`, kapasitas ruang (`422`), space tidak ada (`404`), dan **anti double-booking (`409`)** untuk rentang bersinggungan (slot berurutan `09:00–11:00` + `11:00–13:00` diizinkan).
  - `GET /bookings` & `GET /bookings/:id` dengan proteksi **IDOR (`403`)** bila `MEMBER` mengakses booking milik `MEMBER` lain.
  - `POST /bookings/:id/cancel` (dan alias `PATCH`) khusus owner `MEMBER` dengan rollback atomik wallet + kuota voucher + pembebasan slot + notifikasi.

### Milestone 4 — Voucher, Wallet, Approval Flow & Notifications (`Done`)
- **Apa yang dibangun:**
  - Validasi 5 skenario voucher DDT (`HEMAT20` valid 20%, `EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`) dan pemotongan saldo + kuota secara atomik dalam transaksi SQLite.
  - Threshold approval `>= Rp 500.000` (berdasarkan `totalAmount` bersih setelah diskon): otomatis `PENDING_APPROVAL` dan memicu notifikasi ke `MEMBER` maupun `APPROVER`.
  - `POST /bookings/:id/approve` & `POST /bookings/:id/reject` khusus `APPROVER` (`MEMBER` → `403`, status bukan `PENDING_APPROVAL` → `409`, `reason` kosong/whitespace → `422`), dengan rollback penuh wallet + kuota voucher + slot saat `Reject`.
  - `GET /notifications` (`{ items, unreadCount }`) & `PATCH /notifications/:id/read` dengan proteksi kepemilikan (`403` IDOR, `404` tidak ada).

### Milestone 5 — Semantic Web UI (4 Pages) (`Done`)
- **Apa yang dibangun:**
  - 4 halaman React + Vite berbahasa Indonesia: `/login` & `/register`, `/spaces`, `/bookings`, dan `/approvals`.
  - Sinkronisasi `X-Sandbox-Id` API ↔ Web UI mendukung Playwright `extraHTTPHeaders` (melalui `<meta name="twe-sandbox-id">`) serta `?sandbox=<id>` di URL.

### Milestone 6 — QA Verification, Starter Repo & Release (`Done`)
- **Hasil Verifikasi Awal (`v1.0.0`) + Hardening (Swarm Review):**
  - `bun run typecheck`: **0 errors**.
  - `bun run test` (API Suite + Parallel Sandbox Isolation): **13 passed, 0 failed (184 assertions)**.
  - **Concurrent Register `409` Guard (`src/server/routes/auth.ts`):** Menangkap `SQLITE_CONSTRAINT_UNIQUE` untuk mengembalikan `409` pada registrasi duplikat konkuren.
  - **Starter Repo (`starter-playwright/`):** Starter Playwright TypeScript (`api` + `chromium`, `package-lock.json`, GitHub Actions workflow, custom fixtures dengan `ctx.dispose()`, POM, `data/vouchers.json`).
