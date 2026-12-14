# M1 — Foundation, Sandbox Isolation & Seed

> **Milestone:** `M1 — Foundation, Sandbox Isolation & Seed`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-01 — Project Setup, SQLite Schema & Same-Origin Architecture
**Status:** `Done`

### User Story
Sebagai **QA & Developer**, saya ingin aplikasi Space Booking SUT berjalan dalam satu server same-origin (API + Web UI + Swagger UI) dengan skema database terisolasi per `sandbox_id` agar mudah dijalankan lokal maupun dideploy tanpa masalah CORS.

### Business Rules & Edge Cases
- Semua tabel data dinamis (`users`, `spaces`, `vouchers`, `bookings`, `wallet_transactions`, `notifications`) wajib menyertakan kolom `sandbox_id` sebagai bagian dari primary key/unique constraint.
- Format respon error global konsisten dalam JSON: `{ "message": string, "errors"?: Record<string, string[]> }`.
- JSON body malformed pada request `POST`/`PATCH` menghasilkan `422` (atau `400`) dengan pesan error JSON yang konsisten, tidak pernah crash `500`.
- Content negotiation pada `GET /spaces`, `GET /spaces/:id`, dan `GET /bookings` membedakan navigasi browser (`text/html`) vs API call (`application/json` / `*/*`).
- Gambar katalog ruang lokal disajikan dari `GET /images/*` (`.webp`) dengan proteksi *path traversal* (`404`).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** server Space Booking SUT dijalankan pada port konfigurasi (`4000`)
  - **When** tabel SQLite diinisialisasi saat startup
  - **Then** seluruh tabel (`sandboxes`, `users`, `spaces`, `vouchers`, `bookings`, `wallet_transactions`, `notifications`) terbuat otomatis (dan kolom v2.0 bermigrasi idempoten via `ensureColumn`) dengan indeks `sandbox_id` serta WAL mode aktif.
- **Negative / Validation Cases:**
  - **Given** client mengirim body JSON rusak ke endpoint `POST`
  - **When** server mem-parse payload
  - **Then** server mengembalikan status `422` dengan JSON `{ "message": "Format JSON tidak valid." }`.
- **Side Effects:**
  - Startup server bersifat idempotent (dapat direstart berkali-kali tanpa duplikasi tabel).

### Contract Snapshot
- Base URL default lokal: `http://localhost:4000`
- Env opsional: `PORT` (default `4000`), `DATABASE_PATH` (default `./data/sut.sqlite`), `JWT_SECRET`

### QA Testing Notes
- Pastikan tidak ada error CORS saat Web UI memanggil API dari browser Chromium.
- Uji request API memakai `Accept: */*` (default Playwright `APIRequestContext`) dan `Accept: application/json`.

### Completion Note
Implementasi selesai pada `apps/space-booking-sut/src/server/app.ts`, `db.ts`, dan `index.ts` (diperbarui di v2.0.0). SQLite WAL aktif dengan composite PK `(sandbox_id, id/code)` pada `users`, `spaces`, `vouchers`, `bookings`, `wallet_transactions`, dan `notifications`, migrasi idempoten `ensureColumn`, static asset `/images/*` + proteksi *path traversal*, format error JSON konsisten, serta content negotiation same-origin pada `/spaces`, `/spaces/:id`, dan `/bookings`. Terverifikasi di `tests/api.test.ts`.

---

## SUT-02 — System Endpoints (`/health`, `/openapi.json`, `/docs`)
**Status:** `Done`

### User Story
Sebagai **peserta kelas QA (Sesi 0 & Sesi 1)**, saya ingin mengecek kesiapan server lewat `/health` dan mengeksplorasi seluruh kontrak endpoint lewat `/docs` (Swagger UI) & `/openapi.json` agar dapat menyusun Playwright API test pertama dengan percaya diri.

### Business Rules & Edge Cases
- `GET /health`, `GET /openapi.json`, dan `GET /docs` bersifat public (tidak membutuhkan Bearer JWT).
- `/openapi.json` harus valid OpenAPI 3.0.3 dan mendokumentasikan seluruh endpoint, security scheme `bearerAuth`, header parameter `X-Sandbox-Id`, serta schema request/response dan status code error (`401`/`403`/`404`/`409`/`422`).
- `/docs` menyajikan Swagger UI interaktif yang memuat `/openapi.json` secara same-origin.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** server berjalan
  - **When** client memanggil `GET /health`
  - **Then** server mengembalikan `200` dengan body `{ "status": "ok" }`.
  - **When** client memanggil `GET /openapi.json`
  - **Then** server mengembalikan `200` dengan JSON valid berisi `openapi: "3.0.3"` dan seluruh path endpoint SUT.
  - **When** browser membuka `GET /docs`
  - **Then** halaman HTML Swagger UI tampil (`200 text/html`) dan memuat `/openapi.json`.
- **Negative / Validation Cases:**
  - **Given** client memanggil endpoint yang tidak dikenal (misal `GET /tidak-ada`) dengan `Accept: application/json`
  - **When** server memproses request
  - **Then** server mengembalikan `404` dengan JSON `{ "message": "Endpoint tidak ditemukan." }`.
- **Side Effects:**
  - Tidak ada perubahan data pada database.

### Contract Snapshot
- `GET /health` → `200 { "status": "ok" }`
- `GET /openapi.json` → `200 <OpenAPI 3.0.3 JSON>`
- `GET /docs` → `200 text/html`

### QA Testing Notes
- Verifikasi di Sesi 0 pre-flight check bahwa ketiga URL (`/health`, `/openapi.json`, `/docs`) merespon `200` tanpa token auth.

### Completion Note
Implementasi selesai pada `src/server/routes/system.ts` dan `src/server/openapi.ts`. Endpoint `/health`, `/openapi.json` (OpenAPI 3.0.3 lengkap), dan `/docs` (Swagger UI interaktif) serta fallback `404` JSON terverifikasi hijau di `tests/api.test.ts`.

---

## SUT-03 — Sandbox Isolation (`X-Sandbox-Id`) & Deterministic Reset (`POST /testing/reset`)
**Status:** `Done`

### User Story
Sebagai **QA Engineer yang menjalankan test paralel**, saya ingin setiap worker/peserta terisolasi lewat header `X-Sandbox-Id` dan bisa mereset datanya sendiri via `POST /testing/reset` dalam `<100ms` agar test suite tidak pernah flaky atau saling menimpa.

### Business Rules & Edge Cases
- Jika header `X-Sandbox-Id` tidak dikirim atau kosong, nilai default adalah `"default"`.
- Karakter valid `X-Sandbox-Id`: `^[a-zA-Z0-9._-]{1,64}$`; jika tidak valid → `422`.
- Sandbox yang belum pernah diakses akan di-seed otomatis (*lazy auto-seed*) pada request pertama.
- `POST /testing/reset` hanya menghapus dan men-seed ulang baris dengan `sandbox_id` pemanggil (termasuk `wallet_transactions`); data milik sandbox lain (`sb-1` vs `sb-2`) tidak boleh tersentuh sama sekali.
- Data seed deterministik mencakup: 3 akun (`member1@twe.test`, `member2@twe.test`, `approver@twe.test`), entri `INITIAL_CREDIT` (`Rp 1.000.000`) untuk akun `MEMBER`, 12 ruang di 4 kota (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`), dan 5 skenario voucher (`HEMAT20`, `EXPIRED10`, `HABIS50`, `MIN1JT`, plus `TIDAKADA` yang sengaja tidak ada).
- Sandbox worker selain `"default"` yang berusia lebih dari `SANDBOX_TTL_HOURS` (default `24` jam) dibersihkan otomatis oleh `pruneStaleSandboxes`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** sandbox `worker-1` memiliki booking baru dan saldo `member1` sudah berkurang
  - **When** client memanggil `POST /testing/reset` dengan header `X-Sandbox-Id: worker-1`
  - **Then** server mengembalikan `200 { "sandboxId": "worker-1", "reset": true }` dalam `<100ms`, saldo `member1` kembali `1000000`, seluruh booking & notifikasi di `worker-1` bersih, dan kuota `HEMAT20` kembali `5`.
- **Negative / Validation Cases:**
  - **Given** header `X-Sandbox-Id` berisi karakter tidak valid (misal `"bad sandbox/../../"`)
  - **When** client memanggil endpoint mana pun
  - **Then** server mengembalikan `422` dengan pesan error validasi header `X-Sandbox-Id`.
- **Side Effects:**
  - **Given** sandbox `sb-1` dan `sb-2` masing-masing memiliki booking aktif
  - **When** `POST /testing/reset` dipanggil hanya untuk `sb-1`
  - **Then** booking di `sb-1` hilang, sedangkan booking & saldo di `sb-2` tetap utuh 100%.

### Contract Snapshot
- `POST /testing/reset` (Header opsional `X-Sandbox-Id`) → `200 { "sandboxId": "<id>", "reset": true }`

### QA Testing Notes
- Uji dua request paralel ke `sb-1` dan `sb-2` memakai `Promise.all` untuk memastikan nol race condition dan nol kebocoran data lintas sandbox.

### Completion Note
Implementasi selesai pada `src/server/middleware.ts`, `src/server/db.ts`, `src/server/seed.ts`, `src/server/index.ts`, dan `src/server/crypto.ts`. Hash password akun seed di-cache sekali per proses sehingga `POST /testing/reset` berjalan dalam ~1–3ms (<100ms), mencakup 12 ruang di 4 kota + `INITIAL_CREDIT` pada `wallet_transactions` serta pembersihan periodik `pruneStaleSandboxes`. Isolasi konkuren `sb-1` vs `sb-2` dan pruning terverifikasi hijau di `tests/sandbox-parallel.test.ts`.
