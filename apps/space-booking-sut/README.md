# TWE Labs — Space Booking SUT (Batch 1)

Aplikasi latihan full-stack (**API + Semantic Web UI + Swagger UI**) *same-origin* untuk kelas live **Ngulik Playwright (Batch 1)** dan reusable backend untuk **Ngulik Maestro**.

## Fitur Utama
- **Same-origin single service:** API, Web UI (Bahasa Indonesia), OpenAPI (`/openapi.json`), dan Swagger UI (`/docs`) dari satu base URL (`http://localhost:4000`).
- **Isolasi Sandbox Anti-Flaky:** Header `X-Sandbox-Id` pada semua endpoint bisnis + sinkronisasi otomatis dengan Web UI (`extraHTTPHeaders` maupun `?sandbox=<id>`) + `POST /testing/reset` (<10ms).
- **4 Modul Inti:** Auth & RBAC (`MEMBER`, `APPROVER`), Katalog Ruang, Booking + 5 Skenario Voucher DDT + Wallet + Approval State Machine (`>= Rp 500.000`), dan In-App Notifications.
- **4 Halaman Web UI Semantic HTML:** `/login` & `/register`, `/spaces`, `/bookings`, `/approvals`.
- **Dokumentasi Linear Spec-First:** Tersimpan di [docs/linear/README.md](./docs/linear/README.md) lengkap dengan script sinkronisasi `bun run linear:sync`.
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
bun run test       # API Suite + Parallel Sandbox Isolation (sb-1 vs sb-2)
bun run test:e2e   # Playwright Hybrid E2E (Approve, Reject+Rollback, page.route 500)
```

## Sinkronisasi Dokumentasi & Tiket ke Linear

```bash
LINEAR_API_KEY=lin_api_... LINEAR_TEAM_KEY=TWE bun run linear:sync
```

## Akun & Voucher Seed Default (Password: `Password123!`)
- `member1@twe.test` (`MEMBER`, saldo `Rp 1.000.000`)
- `member2@twe.test` (`MEMBER`, saldo `Rp 1.000.000` — uji IDOR `403`)
- `approver@twe.test` (`APPROVER`)
- Voucher DDT: `HEMAT20` (valid 20%, min `Rp 200.000`, kuota 5), `EXPIRED10` (`422`), `HABIS50` (`422`), `MIN1JT` (`422`), `TIDAKADA` (`422`).
