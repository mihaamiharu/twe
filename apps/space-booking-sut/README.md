# TWE Labs — Space Booking SUT (Batch 1 · v2.0.0)

Aplikasi latihan full-stack (**API + Semantic Web UI + Swagger UI**) *same-origin* untuk kelas live **Ngulik Playwright (Batch 1)** dan reusable backend untuk **Ngulik Maestro**. Instance live produksi berjalan di **`https://labs.testingwithekki.com`**.

## Fitur Utama
- **Same-origin single service:** API, Web UI (Bahasa Indonesia), aset foto WebP (`/images/*`), OpenAPI (`2.0.0` di `/openapi.json`), dan Swagger UI (`/docs`) dari satu base URL (`http://localhost:4000` secara lokal).
- **Isolasi Sandbox Anti-Flaky:** Header `X-Sandbox-Id` pada semua endpoint bisnis + sinkronisasi otomatis dengan Web UI (`extraHTTPHeaders` maupun `?sandbox=<id>`) + `POST /testing/reset` (<10ms) + pembersihan periodik sandbox kedaluwarsa (`SANDBOX_TTL_HOURS=24`).
- **4 Modul Inti (v2.0.0):**
  - Auth & RBAC (`MEMBER`, `APPROVER`), registrasi dengan kredit awal `Rp 1.000.000`.
  - Katalog **12 ruang di 4 kota** (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`), filter kategori/multi-fasilitas/kapasitas/tanggal/pencarian, sorting, dan paginasi (`page`/`limit`).
  - Booking + `Keperluan Meeting` & kode `BK-...`, **Pratinjau Voucher (`POST /vouchers/preview`)**, 5 Skenario Voucher DDT, **Wallet Ledger (`GET /wallet/transactions`)**, serta Approval State Machine (`>= Rp 500.000`) & rollback atomik.
  - In-App Notifications (`GET /notifications`, `PATCH /notifications/:id/read`).
- **5 Rute Web UI Semantic HTML:** `/login` & `/register`, `/spaces` (paginasi + foto WebP asli), `/spaces/:id` (Detail Ruang & Cek Ketersediaan Slot), `/bookings` (Detail Modal, Cancel Modal, Panel Notifikasi, & `Riwayat Saldo`), serta `/approvals` (Search bar, Tabel, Detail Modal, & Approve/Reject).
- **Dokumentasi Linear & Matriks 78 Skenario QA:** Tersimpan di [docs/linear/README.md](./docs/linear/README.md) (6 Project Documents termasuk `06 — QA Scenario Matrix`, 6 Milestones, 20 Issues) lengkap dengan script sinkronisasi idempoten `bun run linear:sync`.
- **Starter Repo Playwright Peserta:** Tersedia di [starter-playwright/](./starter-playwright/).

## Menjalankan Secara Lokal

```bash
cd apps/space-booking-sut
bun install
bun run build
bun run start
```

Server aktif di `http://localhost:4000`:
- Health check: `http://localhost:4000/health`
- Swagger UI: `http://localhost:4000/docs`
- OpenAPI 3.0.3: `http://localhost:4000/openapi.json`
- Web UI: `http://localhost:4000/spaces`

## Menjalankan Verifikasi (API, Parallel Sandbox & Hybrid E2E)

```bash
bun run typecheck
bun run test       # 21 test API Suite + Parallel Sandbox Isolation + TTL Pruning
bun run test:e2e   # 7 test Playwright Hybrid E2E (Approve, Reject+Rollback, page.route 500, v2.0 flows)
```

## Sinkronisasi Dokumentasi & Tiket ke Linear

```bash
bun run scripts/sync-linear.ts --dry-run
LINEAR_API_KEY=lin_api_... LINEAR_TEAM_KEY=TWE bun run linear:sync
```

## Akun & Voucher Seed Default (Password: `Password123!`)
- `member1@twe.test` (`MEMBER`, saldo `Rp 1.000.000`)
- `member2@twe.test` (`MEMBER`, saldo `Rp 1.000.000` — uji IDOR `403`)
- `approver@twe.test` (`APPROVER`)
- Voucher DDT: `HEMAT20` (valid 20%, min `Rp 200.000`, kuota 5), `EXPIRED10` (`422`), `HABIS50` (`422`), `MIN1JT` (`422`), `TIDAKADA` (`422`).
