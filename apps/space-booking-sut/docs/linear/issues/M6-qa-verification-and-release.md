# M6 — QA Verification & Release

> **Milestone:** `M6 — QA Verification & Release`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-18 — API Test Suite & Parallel Sandbox Isolation Test
**Status:** `Done`

### User Story
Sebagai **QA Lead**, saya ingin memiliki API test suite lengkap dan uji isolasi sandbox paralel agar seluruh kontrak HTTP (`200`–`422`), rollback atomik, dan performa reset `<100ms` terverifikasi otomatis.

### Business Rules & Edge Cases
- Wajib mencakup seluruh status code: `200`, `201`, `401`, `403` (RBAC & IDOR), `404`, `409` (double-booking & invalid state transition), `422` (validasi form, 4 skenario voucher gagal, reject tanpa alasan, saldo kurang).
- Wajib memverifikasi 3 efek rollback (saldo wallet, kuota voucher, slot jadwal) baik untuk `Reject` maupun `Cancel`.
- Parallel Sandbox Test: 2 sandbox (`sb-1`, `sb-2`) menjalankan `POST /testing/reset` dan alur booking secara konkuren tanpa saling mengganggu.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** server SUT berjalan
  - **When** menjalankan suite API test (`bun run test`)
  - **Then** seluruh test case lulus 100% hijau dan `POST /testing/reset` selesai di bawah `100ms`.
- **Negative / Validation Cases:**
  - Seluruh negative & security assertions (`401`, `403` RBAC/IDOR, `404`, `409`, `422`) memverifikasi status code **dan** struktur JSON `{ message }` / `{ errors }`.
- **Side Effects:**
  - Suite tidak meninggalkan state kotor pada sandbox default.

### Contract Snapshot
- Command: `bun run test` di `apps/space-booking-sut/`

### QA Testing Notes
- Pastikan setiap test case memverifikasi nilai bisnis (saldo, status, kuota, notifikasi), bukan sekadar `expect(res.status).toBe(200)`.

### Completion Note
Implementasi v2.0.0 selesai pada `tests/api.test.ts` dan `tests/sandbox-parallel.test.ts`. Seluruh **21 test case (473 `expect()` assertions)** mencakup 12 ruang di 4 kota, filter `category` / multi-`facility` / `sort` / `page` & `limit`, `GET /spaces/:id?date=` (`bookedSlots` & SPA HTML), static WebP `/images/spaces/*` + *path traversal* guard, `POST /vouchers/preview`, `bookingCode` (`BK-...`) & `purpose`, `GET /wallet/transactions` (`INITIAL_CREDIT`, `BOOKING_DEBIT`, `BOOKING_REFUND_CANCEL`, `BOOKING_REFUND_REJECT`), `GET /bookings?q=...`, `200`–`422`, rollback saldo/voucher/slot, dan isolasi paralel `sb-1` vs `sb-2` (termasuk `wallet_transactions`) lulus hijau 100% (`POST /testing/reset` < 5ms).

---

## SUT-19 — Playwright Hybrid E2E Smoke Test (API + Web + `page.route` Error 500)
**Status:** `Done`

### User Story
Sebagai **Instruktur & QA**, saya ingin menjalankan Playwright Hybrid E2E smoke test (API seeding + Chromium Web UI) memakai locator produksi realistis agar seluruh skenario live kelas Sesi 3–6 terbukti hijau dan bebas flaky.

### Business Rules & Edge Cases
- Menggunakan custom fixtures dengan isolasi `X-Sandbox-Id` dinamis dan `ctx.dispose()` saat teardown.
- Tanpa `waitForTimeout` dan tanpa XPath/CSS rapuh (menggunakan *scoping* produksi: `getByRole('row').filter(...)`, `getByRole('dialog')`, `getByRole('tab')`, `getByRole('article').filter(...)`).
- Skenario E2E wajib:
  1. Seed booking `>= Rp 500.000` (`PENDING_APPROVAL`) via API sebagai `MEMBER` → login `APPROVER` di Chromium `/approvals` → `Approve` baris tabel + cek tab `Riwayat` → logout via Account Menu → verifikasi status `CONFIRMED` & notifikasi di UI maupun API.
  2. Seed booking `>= Rp 500.000` dengan voucher `HEMAT20` via API → login `APPROVER` → klik `Reject` → uji validasi alasan kosong di dalam `Reject` modal → isi alasan & `Tolak Booking` → verifikasi status `REJECTED`, alasan tampil di `/bookings`, saldo wallet & kuota voucher kembali, slot jadwal bebas.
  3. Intersepsi `page.route()` menyimulasikan HTTP `500` dan empty list pada `GET /spaces` → verifikasi pesan error ramah tampil di `role="alert"` dan empty state di `role="status"`.
  4. Flow Web UI `MEMBER`: buka Booking Drawer di `/spaces` → buat booking → cek Header Notification Bell popover → navigasi ke `/bookings` → tandai dibaca → batalkan via Cancel Confirmation Modal → cek tab `CANCELLED` & refund wallet.
  5. Katalog & Layout v2.0.0: verifikasi `<header>` bersih (`TWE Space` tanpa `Labs`/`API Docs`/`Sandbox:`) vs `<footer>` (`API Docs`, `OpenAPI`, `Sandbox:`), paginasi `Menampilkan 1–6 dari 12 ruang` → halaman 2 (`7–12`), chip `Surabaya`, sorting (`Urutkan`), chip multi-`Fasilitas`, dan foto `.webp` termuat (`naturalWidth > 0`).
  6. Halaman Detail `/spaces/:id`, Voucher Preview & Ledger: navigasi `Lihat Detail`, breadcrumb, `Cek Ketersediaan Slot`, booking langsung dari detail page memakai `Keperluan Meeting` + `Terapkan` (`EXPIRED10` alert & `HEMAT20` preview + evaluasi dinamis peringatan `>= Rp 500.000`), receipt `bookingCode`/`purpose`, modal `Detail` & `Batalkan` di `/bookings`, serta verifikasi ledger `Riwayat Saldo`.
  7. Approvals Search & Detail Modal: search bar `Cari Pengajuan` (`GET /bookings?q=...`) di `/approvals`, `bookingCode` & `purpose` di tabel, modal `Detail Pengajuan Booking`, `Reject` & `Approve`, serta `Refund Penolakan` di `Riwayat Saldo`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** build SUT aktif pada single base URL
  - **When** menjalankan `bun run test:e2e` (`tests/e2e/playwright.config.ts` menjalankan project `chromium`; sementara `starter-playwright/` menjalankan project `api` & `chromium`)
  - **Then** seluruh skenario API & Hybrid E2E lulus hijau.
- **Negative / Validation Cases:**
  - Skenario `Reject` tanpa alasan di modal UI menampilkan validasi error di `dialog.getByRole('alert')` sebelum menerima alasan valid.
  - Skenario `page.route()` 500 menampilkan error ramah tanpa uncaught console crash.
- **Side Effects:**
  - Tidak meninggalkan browser process menggantung atau kebocoran sandbox antar test.

### Contract Snapshot
- Command: `bun run test:e2e` di `apps/space-booking-sut/`

### QA Testing Notes
- Verifikasi bahwa `extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId }` pada browser context menyinkronkan data yang di-seed lewat `memberApi` secara instan.

### Completion Note
Implementasi v2.0.0 selesai pada `tests/e2e/playwright.config.ts`, `fixtures.ts`, dan `hybrid-smoke.spec.ts`. Seluruh **7 test Playwright Chromium paralel** (4 skenario hybrid smoke dasar + 3 skenario v2.0.0: katalog/paginasi/footer, `/spaces/:id` + voucher preview + `Riwayat Saldo`, serta search/detail `/approvals`) lulus hijau 100% tanpa `waitForTimeout` maupun CSS/XPath rapuh.

---

## SUT-20 — Bonus Deliverable: Participant Playwright TypeScript Starter Repo & Deployment Readiness
**Status:** `Done`

### User Story
Sebagai **peserta Ngulik Playwright Batch 1**, saya ingin starter repo Playwright TypeScript yang sudah bersih (project `api` + `chromium`, `.env.example`, GitHub Actions workflow, contoh fixture & DDT JSON) agar siap langsung praktik mulai Sesi 0.

### Business Rules & Edge Cases
- Starter repo hanya memasang `api` + `chromium` (tanpa Firefox/WebKit agar install & CI cepat).
- `.env.example` terdokumentasi jelas dan `.gitignore` melindungi `.env`, `playwright-report/`, `test-results/`.
- GitHub Actions template (`package-lock.json` + `npm ci`) menjalankan project `api` + `chromium` dan mengunggah HTML Report + Trace artifact saat failure.
- Page Object `ApprovalsPage` menggunakan pola produksi (`getByRole('row').filter(...)` dan modal `getByRole('dialog')`).
- Tersedia `Dockerfile` dan panduan deploy single-service untuk SUT.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** starter repo di `apps/space-booking-sut/starter-playwright/` diarahkan ke `BASE_URL=http://localhost:4000`
  - **When** menjalankan suite `api` dan `chromium` dari starter repo
  - **Then** seluruh starter tests (termasuk contoh JSON DDT 5 voucher dan Hybrid E2E) lulus hijau 100%.
- **Negative / Validation Cases:**
  - Tidak ada credential/secret produksi yang ter-commit ke starter repo (hanya kredensial sandbox publik `.env.example`).
- **Side Effects:**
  - Siap di-copy langsung sebagai template GitHub repo peserta.

### Contract Snapshot
- Lokasi: `apps/space-booking-sut/starter-playwright/`
- File wajib: `playwright.config.ts`, `package-lock.json`, `.env.example`, `.github/workflows/playwright.yml`, `fixtures/`, `pages/`, `data/vouchers.json`, `tests/api/`, `tests/web/`

### QA Testing Notes
- Uji starter repo secara langsung terhadap server SUT lokal sebelum menandai M6 selesai.

### Completion Note
Implementasi selesai pada `apps/space-booking-sut/starter-playwright/` (`api` + `chromium`, `package-lock.json`, `.env.example`, GitHub Actions workflow, custom fixtures `ctx.dispose()`, POM tabel/modal pada `ApprovalsPage.ts`, `data/vouchers.json` 5 kombinasi DDT) serta `apps/space-booking-sut/Dockerfile`. Starter repo terverifikasi kompatibel 100% terhadap SUT v2.0.0 (`npx tsc --noEmit` 0 errors dan Playwright suite **8/8 passed**).
