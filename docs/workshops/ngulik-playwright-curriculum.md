# Ngulik Playwright — Locked Cohort Blueprint (Batch 1)

> **Program:** **Ngulik Playwright** — _Dari QA Manual ke API & Web Automation (Hybrid)_  
> **Bahasa & URL:** **Khusus Bahasa Indonesia** (`/id/kelas/playwright`; route `/en` dinonaktifkan)  
> **Series:** `Ngulik Playwright (API + Web)` (8 Sesi) → `Ngulik Maestro (Mobile)` _(Coming Soon · Pendaftaran terpisah)_  
> **Format:** Full Online Live Cohort · **8 Sesi (@90 menit, 1× seminggu / 8 minggu)** + **Sesi 0 (30 menit Pre-Flight Setup)** · **Target Mulai: Pertengahan Januari**  
> **Batch 1 Capacity:** **5 Peserta** (Small-Group Mentoring · full support & PR review langsung)  
> **Tuition:** **Rp 0 (Gratis)** — _Deposit komitmen Rp 500.000 bersifat fleksibel/tidak wajib (kembali 100% setelah lulus Final Project; boleh ajukan tanpa deposit beserta alasannya)_

---

## 1. Transparent Policy, Deposit, Attendance & Prerequisites

1. **Tuition Fee = Rp 0 (Zero Profit):** Program ini gratis untuk membantu QA manual dan junior QA beralih ke API & Web automation dengan standar industri (didukung pre-work di TestingWithEkki). Penyelenggara tidak mengambil keuntungan apa pun dari peserta.
2. **Commitment Deposit = Rp 500.000 (Fleksibel & 100% Refundable):** Deposit bersifat **opsional / tidak wajib**—dibayarkan sebelum kelas dimulai bagi yang bersedia sebagai penjaga komitmen, dengan aturan transparan berikut:
   - **Bebas Ajukan Tanpa Deposit:** Kalau calon peserta sedang terkendala secara finansial, cukup pilih opsi belum bisa deposit dan tuliskan alasannya di form pendaftaran. Kandidat tetap ikut kurasi 5 kursi secara adil berdasarkan motivasi, kesiapan, dan Pre-Work Gate.
   - **Syarat Kehadiran:** Minimal hadir di **6 dari 8 sesi live** (konfirmasi sebelumnya jika berhalangan + tetap mengerjakan PR checkpoint sesi tersebut).
   - **Grace Period Revisi:** Jika pada Demo Day Sesi 8 masih ada 1 kriteria minor yang kurang, tersedia **72 jam (3 hari)** masa revisi untuk melengkapinya.
   - **SLA Pengembalian Dana:** Deposit ditransfer kembali **100% penuh maksimal 3 hari kerja** setelah peserta dinyatakan lulus Final Project.
   - **Aturan Dana Hangus:** Apabila peserta yang menyetor deposit mengundurkan diri di tengah jalan atau tidak lulus melewati masa grace period, deposit dianggap **hangus (tidak dikembalikan)**.
3. **Mandatory AI Subscription (~$20 · Langganan Mandiri & Tool Seragam):** Peserta berlangganan langsung ke akun masing-masing (penyelenggara tidak mengambil biaya atau komisi apa pun). **Jangan berlangganan sebelum pengumuman resmi**—Ekki akan menentukan **1 provider AI yang sama** sebelum Sesi 4 agar semua 5 peserta memakai workflow & tool seragam di kelas. Karena jadwal **1× seminggu** dan Sesi 1–3 belum menggunakan AI code generation, **cukup 1 bulan langganan aktif (~$20)** menjelang **Minggu 4 / Sesi 4** untuk mencakup Sesi 4 hingga Sesi 8.
4. **Alur Pendaftaran & Kurasi 5 Kursi (`/admin/workshops`):**
   - Pendaftar mengisi form aplikasi di `/id/kelas/playwright` (tersimpan di tabel `workshop_applications`: kontak, pengalaman QA/coding, motivasi, preferensi deposit + alasan jika mengajukan bebas deposit, dan komitmen jadwal/AI).
   - Kurasi di `/admin/workshops` mengikuti alur **`APPLIED` → `SHORTLISTED` → Pre-Work Gate 48 jam** (2 tantangan ringan di `/practice`) **→ `CONFIRMED` (5 peserta) / `WAITLISTED` (prioritas Batch 2)**.

---

## 2. Pedagogy: API & Web Fundamentals → Hybrid Superpower → AI Speed-Up

Tantangan terbesar QA manual yang baru transisi ke coding saat belajar Playwright adalah dua hal sekaligus: belum terbayang bentuk HTTP request/response di balik layar, dan sering mengandalkan `waitForTimeout` atau selector rapuh di UI. Program ini membiasakan pemahaman HTTP & REST API (dengan referensi dokumentasi `/docs` di Sesi 1), penguasaan locator & auto-waiting di Web UI, **Hybrid Superpower (API seeding + Web verification)**, serta kebijakan AI 3 fase bertahap:

### 3-Phase AI Policy

- **Fase 1 — Sesi 1 s.d. 3 (Tulis Sendiri · Tanpa Generate Kode AI):** AI hanya dipakai sebagai _kamus / penjelas konsep_ ("Jelaskan arti status `409 Conflict` ini" atau "Kenapa `getByRole` lebih stabil daripada class CSS?"). Peserta menulis sendiri request Playwright (`request.get/post`), assertion, dan locator UI agar mental model HTTP + DOM kokoh.
- **Fase 2 — Sesi 4 s.d. 5 (AI as Tutor · "Read Before Run"):** Saat menulis helper TypeScript, Page Object Model (POM) minimalis, dan custom multi-role fixtures (`memberApi`, `approverApi`), AI boleh membantu menjelaskan error atau men-draft potongan kode kecil dengan syarat **Read Before Run** (peserta wajib menjelaskan fungsi tiap baris sebelum menjalankan `npx playwright test`).
- **Fase 3 — Sesi 6 s.d. 7 (AI Speed-Up + Audit Git Diff):** Setelah fondasi matang, peserta memakai AI untuk mempercepat ekspansi negative/IDOR cases dan data-driven JSON, serta triase failure log CI—lalu **mengaudit Git diff hasil AI** untuk membuang XPath/CSS rapuh, `waitForTimeout`, dan assertion yang dangkal.

### 90-Minute Live Session Anatomy (`I Do → We Do → You Do`)

| Menit   | Aktivitas                       | Detail                                                                                                                                        |
| :------ | :------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| `00–05` | **Recap & Hook**                | Cek PR sesi sebelumnya + tunjukkan masalah nyata yang akan diotomatisasi hari ini.                                                            |
| `05–25` | **Konsep + Live Demo (`I Do`)** | 1 konsep inti dengan analogi sederhana, live coding dengan font besar (min. 16–18pt) + sengaja memunculkan error untuk demonstrasi debugging. |
| `25–50` | **Praktik Bareng (`We Do`)**    | 5 peserta mengikuti step-by-step dengan _chat/voice check_ berkala agar tidak ada yang tertinggal >2 menit.                                   |
| `50–55` | **Short Break**                 | Istirahat mata 5 menit & Q&A ringan.                                                                                                          |
| `55–75` | **Mini Challenge (`You Do`)**   | Peserta mengerjakan 1 skenario mandiri di VS Code, lalu 1–2 peserta share screen.                                                             |
| `75–90` | **Debrief, Q&A & PR Ringan**    | Bahas solusi bersih, tanya jawab terbuka, dan jelaskan PR 15–30 menit sebelum sesi berikutnya.                                                |

---

## 3. Pre-Work Matrix Using TestingWithEkki Resources

Peserta mengerjakan pelajaran (`/learn`) dan latihan interaktif (`/practice`) yang sudah tersedia di TestingWithEkki secara merata sebelum tiap sesi live agar sesi 90 menit fokus praktik Playwright:

| Sebelum Sesi   | Materi TWE (`/learn`)                                                                   | Latihan Interaktif TWE (`/practice`)                                | Tujuan di Ngulik Playwright                                                                        |
| :------------- | :-------------------------------------------------------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------- |
| **Pra-Sesi 1** | `universal-mindset`, `automation-candidate-selection`, `javascript-fundamentals-for-qa` | `js-if-else-logic`                                                  | Mental model QA automation, memilih kandidat test bernilai, dan dasar logika JS.                   |
| **Pra-Sesi 2** | `test-design-for-automation`, `async-await-basics`, `projects-configuration`            | `async-await-basics`                                                | Merancang positive/negative/boundary test, paham `async/await`, dan config project Playwright.     |
| **Pra-Sesi 3** | `html-element-anatomy`, `playwright-locator-strategy`, `assertions-verify`              | `pw-get-by-role`, `pw-get-by-label`, `pw-to-be-visible`             | Membaca anatomi HTML, memilih semantic locator tahan banting, dan web-first assertions.            |
| **Pra-Sesi 4** | `typescript-for-qa`, `page-object-model`, `playwright-actionability`                    | `ts-interfaces-basics`, `pom-login-basics`                          | Bekal TypeScript untuk helper, POM minimalis tanpa menyembunyikan assertion, dan actionability UI. |
| **Pra-Sesi 5** | `test-fixtures`, `test-isolation-and-data`                                              | `async-parallel-execution`, `pw-api-request-recovery`               | Lifecycle custom fixtures, isolasi data antar worker, dan memanfaatkan API di skenario UI.         |
| **Pra-Sesi 6** | `debugging-flaky-tests`                                                                 | `js-array-methods`, `pw-action-outcome-sync`, `pw-debug-flaky-test` | Sinkronisasi hasil tanpa sleep, mengolah data array, dan menstabilkan test flaky.                  |
| **Pra-Sesi 7** | `ci-reports-cross-browser`, `ci-feedback-policy`                                        | —                                                                   | Reproducibility di CI, manajemen secrets, serta membaca HTML Report & Trace artifact.              |

---

## 4. Locked 8-Session Hybrid Curriculum (+ Session 0)

### Sesi 0 — Pre-Flight Setup _(30 menit Live Install Check — Wajib kecuali lulus self-check mandiri)_

- Install Node.js 22+, VS Code, Git, lalu clone **starter repo Playwright khusus API + Chromium** (bukan `npm init playwright@latest` mentah yang mengunduh 3 browser dan menjalankan setiap API test 3×).
- Verifikasi akses repo GitHub pribadi, akun TestingWithEkki, dan cek konektivitas ke `GET /health`, dokumentasi API (`/docs`), serta **Web UI SUT**.
- Peserta yang sudah lolos checklist self-check mandiri sebelum hari-H cukup kirim screenshot bukti verifikasi; peserta lain wajib hadir di sesi 30 menit ini agar Sesi 1 tidak tersita troubleshooting environment.

---

### Minggu 1–2 — Fondasi API, Auth Chaining & Negative Cases _(Fase 1 AI: Tulis Sendiri)_

#### Sesi 1: Dasar HTTP & Test Playwright API Pertama + `.env` Config _(Checkpoint: `sesi-1`)_

- **Goal:** QA manual paham bentuk HTTP request/response, mengecek endpoint di dokumentasi API, dan menjalankan test Playwright API pertamanya dengan config bersih.
- **Topik:**
  1. Bedanya ngetes UI vs langsung di layer API + anatomi HTTP (`GET`, `POST`, `PATCH`, `DELETE`, Path/Query Params, Headers, JSON Body, Status Code).
  2. **Eksplorasi Dokumentasi API:** Cek singkat endpoint di `/docs` (Swagger) untuk daftar ruang (`GET /spaces`) dan login (`POST /auth/login`).
  3. **Playwright API Pertama & Starter Config:** Ubah request tersebut menjadi `test('...', async ({ request }) => { ... })`, pakai `baseURL`, `extraHTTPHeaders` (`X-Sandbox-Id`), dan amankan URL/credential di `.env` + `.gitignore` lewat starter repo.
- **Output Live:** 2 test Playwright API pertama hijau lewat terminal (`npx playwright test --project=api`).
- **PR (15–20 mnt):** Simpan akun `MEMBER` & `APPROVER` di `.env` dan tambah 2 test filter `GET /spaces` + login check.

#### Sesi 2: Auth Chaining (`Authorization: Bearer`), Meaningful Assertions, Negative Cases & Git Dasar _(Checkpoint: `sesi-2`)_

- **Goal:** Menghindari jebakan `expect(res.status()).toBe(200)`, merangkai token login ke request terproteksi, dan mulai commit rapi ke GitHub.
- **Topik:**
  1. **Auth Chaining:** Ambil JWT dari `POST /auth/login` dan kirim header `Authorization: Bearer <token>` ke endpoint terproteksi (`POST /bookings`, `GET /bookings/:id`).
  2. **Meaningful Assertions & Negative Cases:** Validasi aturan bisnis serta skenario negatif: gagal auth (`401`), RBAC (`403`), item tidak ada (`404`), double-booking (`409`), validasi payload (`422`), dan IDOR (`403`), dirapikan dengan `test.step()`.
  3. **Dasar Git untuk QA:** `git status`, `add`, `commit`, `push`, dan memeriksa `git diff` sebelum push agar zero secret bocor.
- **Output Live:** Minimal 5 skenario API (positive + negative + auth chaining) berjalan hijau & ter-push rapi ke repo GitHub peserta.
- **PR (20 mnt):** Tambah 3 negative/boundary test untuk booking/voucher (misal kapasitas berlebih, tanggal lampau, atau voucher tidak valid).

---

### Minggu 3–4 — Fondasi Web UI, POM Minimalis & Trace Viewer _(Fase 1 → Fase 2 AI)_

#### Sesi 3: Playwright Web Pertama — Semantic Locators & Auto-Waiting _(Checkpoint: `sesi-3`)_

- **Goal:** Menguasai interaksi browser Chromium di Playwright tanpa XPath rapuh dan tanpa `waitForTimeout`.
- **Topik:**
  1. Memahami **Auto-Waiting** dan **Semantic Locators** (`getByRole`, `getByLabel`, `getByText`) berbekal pre-work `/learn/playwright-locator-strategy`.
  2. **Web-First Assertions:** Membedakan assertion pasif vs auto-retrying (`toBeVisible`, `toHaveText`, `toHaveURL`, `toBeDisabled`).
  3. **Live UI Flow (Fase 1 · Tulis Sendiri):** Otomatiskan login `MEMBER` dan pembuatan booking ruang di Web UI hingga tampil di daftar "Booking Saya".
- **Output Live:** 2 test Web UI di project `chromium` berjalan stabil tanpa `waitForTimeout`.
- **PR (20 mnt):** Tambah test UI validasi error form booking (misal tanggal tidak valid / voucher error tampil di UI).

#### Sesi 4: JS/TS Secukupnya, POM Minimalis & Trace Viewer _(Checkpoint: `sesi-4`)_

- **Goal:** Mengekstrak helper dan Page Object secukupnya tanpa over-engineering, serta mahir mendiagnosis failure UI dengan Trace Viewer.
- **Topik:**
  1. **JS/TS Secukupnya:** `const/let`, interface JSON, array methods (`.find()`, `.some()`), dan `async/await` untuk membuat helper bersih (`loginAs()`, `createBookingPayload()`).
  2. **POM Minimalis:** Membungkus locator & aksi berulang (halaman Booking & Dashboard Approver) tanpa menyembunyikan assertion bisnis di dalam Page Object.
  3. **Debugging dengan Trace Viewer & UI Mode:** Menganalisis DOM snapshot, network tab, dan action log saat test UI gagal.
  4. **Mulai Fase 2 (AI sebagai Tutor):** Gunakan AI untuk menjelaskan error TypeScript atau men-draft helper/POM kecil, sambil dibiasakan membaca dan memahami tiap baris sebelum menjalankan test.
- **Output Live:** Helper auth/payload + 1 Page Object minimalis + bukti inspeksi gagal/lulus di Trace Viewer.
- **PR (25 mnt):** Refactor flow login & booking Sesi 3 memakai POM minimalis dengan assertion tetap eksplisit di file `.spec.ts`.

---

### Minggu 5–6 — Hybrid Superpower (API + Web) & AI Speed-Up _(Fase 2 → Fase 3 AI)_

#### Sesi 5: Custom Multi-Role Fixtures & Hybrid E2E Flow (API Seeding + Web UI) _(Checkpoint: `sesi-5`)_

- **Goal:** Menggunakan _hybrid superpower_ Playwright (`test.extend()`) untuk seeding data lewat API dan verifikasi alur bisnis lintas role di Web UI.
- **Topik:**
  1. **Custom Multi-Role Fixtures:** Membuat `memberApi` dan `approverApi` (`APIRequestContext` terpisah per role) menggunakan `test.extend()`, lengkap dengan cleanup wajib **`await ctx.dispose()`** di teardown.
  2. **Isolasi Sandbox Anti-Flaky:** Menjelaskan mengapa reset database bersama dengan banyak worker bentrok—mulai dengan `workers: 1` lalu naikkan ke **`X-Sandbox-Id` dinamis per worker (`testInfo.parallelIndex` / UUID)** + `POST /testing/reset`.
  3. **Hybrid E2E Flow:** Seed booking bernilai tinggi via `memberApi` (<100ms, status `PENDING_APPROVAL`) → login sebagai `APPROVER` di Web UI → klik **Approve** → verifikasi status `CONFIRMED` & notifikasi di UI maupun API.
- **Output Live:** 1 full Hybrid E2E multi-role approval flow dengan custom fixtures berjalan hijau paralel.
- **PR (30 mnt):** Buat Hybrid flow kedua: seed via `memberApi` → `APPROVER` klik **Reject** dengan alasan di UI → verifikasi rollback saldo/kuota & notifikasi.

#### Sesi 6: Network Interception (`page.route` / `waitForResponse`), JSON DDT & AI Audit Diff _(Checkpoint: `sesi-6`)_

- **Goal:** Mengontrol komunikasi browser-API untuk skenario sulit diuji, menjalankan Data-Driven Testing JSON, dan menggunakan AI secara disiplin.
- **Topik:**
  1. **Network Interception:** Menggunakan `page.waitForResponse()` untuk sinkronisasi aksi UI dengan respon API, serta `page.route()` untuk menyimulasikan API error `500` / empty state di UI tanpa merusak database.
  2. **Data-Driven Testing (JSON):** Loop matriks skenario voucher/boundary dari file `.json` (minimal 5 kombinasi: valid, expired, kuota habis, minSpend, kode tidak dikenal). _(Format CSV & HMAC webhook dijadikan materi bonus.)_
  3. **Fase 3 (AI Speed-Up + Audit Git Diff):** Memakai AI untuk mempercepat ekspansi negative/IDOR test cases & data JSON, lalu **mengaudit Git diff** untuk membuang XPath/CSS rapuh, `waitForTimeout`, dan assertion palsu.
- **Output Live:** 1 test network interception (`page.route` / `waitForResponse`) + 1 suite JSON DDT + bukti audit diff kode AI.
- **PR (30 mnt):** Pakai AI untuk menambah 5 variasi negative/IDOR cases (API + UI), audit seluruh diff, lalu commit.

---

### Minggu 7–8 — CI/CD, Review Proyek & Final Project Demo Day

#### Sesi 7: GitHub Actions CI, Report/Trace & Bedah Error _(Checkpoint: `sesi-7`)_

- **Goal:** Menjalankan seluruh Playwright suite (API + Chromium) otomatis di GitHub Actions, membaca Trace artifact saat error, dan merapikan proyek untuk Demo Day.
- **Topik:**
  1. **GitHub Actions CI (berbasis template starter repo):** Setup workflow `api` + `chromium` (tanpa install Firefox/WebKit agar cepat), inject `.env` lewat GitHub Secrets, serta upload **Playwright HTML Report** & **Trace on failure** artifact.
  2. **AI Triage Failure Logs:** Memakai AI untuk membaca trace & error diff CI guna membedakan bug aplikasi vs bug script test.
  3. **Stabilitas Suite & Briefing Final Project:** Cek flakiness di CI serta review 4 kriteria rubrik penilaian & aturan refund 100% deposit Rp 500.000.
- **Output Live:** GitHub Actions hijau dengan HTML Report & Trace artifact + struktur repo siap Demo Day Sesi 8.

#### Sesi 8: Final Project Demo Day & Penilaian Refund Deposit _(5 Peserta × 15 Menit · Checkpoint: `sesi-8`)_

- **Format Slot per Peserta (15 Menit):**
  1. **7 menit:** Demo repo GitHub, alur test API + Web + Hybrid, serta GitHub Actions + HTML Report hijau.
  2. **5 menit:** Cek pemahaman (_comprehension check_ — peserta menjelaskan fixture `ctx.dispose()`, POM, assertion API/UI, serta 2–3 perbaikan nyata atas draft buatan AI).
  3. **3 menit:** Feedback langsung dari Ekki & konfirmasi kelulusan + **refund 100% deposit komitmen Rp 500.000** (maks. 3 hari kerja).
- **Bridge ke Batch Berikutnya:** Preview singkat seri berikutnya **Ngulik Maestro (Mobile Automation)** _(Coming Soon — pendaftaran dibuka terpisah)_ menggunakan backend SUT yang sama.

---

## 5. Final Project Evaluation Rubric (Syarat Refund 100% Rp 500.000)

Deposit komitmen Rp 500.000 dikembalikan 100% apabila peserta memenuhi 4 kriteria objektif berikut (dengan syarat kehadiran min. 6/8 sesi dan grace period revisi 72 jam jika ada 1 kekurangan minor saat Demo Day):

1. **Kebersihan & Struktur Repo:** Project Playwright TypeScript rapi (`tests/api/`, `tests/web/`, `fixtures/`, `pages/`, `data/`, `playwright.config.ts`), memakai `.env`, dan **nol secret/token bocor ke Git**.
2. **Cakupan Test Suite Hybrid Minimal:**
   - Minimal **1 Hybrid E2E Multi-Role Flow** menggunakan custom fixtures (`memberApi`, `approverApi` dengan `ctx.dispose()` & isolasi `X-Sandbox-Id`) untuk seed Booking via API → Approve/Reject di Web UI → verifikasi state & notifikasi.
   - Minimal **1 Network Interception Test** memakai `page.route()` atau `page.waitForResponse()`.
   - Minimal **1 Data-Driven Suite (JSON)** dengan minimal 5 kombinasi skenario.
   - Minimal **5 Negative / Security Cases (API & UI)** mencakup `401`, RBAC `403`, double-booking `409`, validasi `422`, dan IDOR `403`.
3. **CI, HTML Report & Trace Hijau:** Workflow GitHub Actions aktif menjalankan project `api` dan `chromium`, berstatus **hijau**, serta mengunggah artifact Playwright HTML Report (dan Trace saat gagal).
4. **Pemahaman Nyata (Anti Blind Copy-Paste AI):** Saat Demo Day Sesi 8, peserta mampu menjelaskan fixture, POM, dan assertion miliknya sendiri serta menunjukkan minimal **2–3 perbaikan nyata** terhadap kode draft buatan AI.

---

## 6. Locked Lean SUT Spec (TWE Labs — Full-Stack API + Web untuk Batch 1 & Reusable untuk Maestro)

_Catatan internal: Lean SUT ini sengaja dirampingkan agar API + Web UI stabil 100% sebelum cohort dimulai, namun tetap cukup kaya untuk mengajarkan skenario hybrid nyata dan dapat dipakai ulang di seri Ngulik Maestro._

### 2 Role Pengguna (RBAC)

- **`MEMBER`:** Register/login, cari ruang & jadwal, buat booking + kode voucher, pantau status "Booking Saya" + notifikasi, batalkan booking milik sendiri.
- **`APPROVER`:** Lihat antrean booking bernilai tinggi (`PENDING_APPROVAL`), lakukan `APPROVE` / `REJECT` (wajib isi alasan).
  _(Role `ADMIN` sengaja ditunda di luar Batch 1.)_

### Testing Hooks & Isolasi Sandbox

- **Dokumentasi API (`/docs`), OpenAPI (`/openapi.json`) & `GET /health`:** Referensi endpoint di Sesi 1 dan health check di Sesi 0/CI.
- **Isolasi Per Worker/Peserta:** Header `X-Sandbox-Id: <sandbox-id>` + `POST /testing/reset` agar setiap peserta dan worker paralel tidak pernah saling menimpa data.

### 4 Modul Inti (API + Web)

1. **Auth & RBAC:** Register, Login JWT, proteksi endpoint (`401` unauthenticated, `403` role/akses terlarang).
2. **Katalog Ruang & Booking:** Filter daftar ruang (kota, kapasitas, tanggal), validasi kapasitas & tanggal masa lalu (`422`), **anti double-booking (`409`)**, proteksi kepemilikan booking / IDOR (`403`).
3. **Voucher, Saldo Mini & Approval State Machine:** Validasi voucher (`minSpend`, `quota`, `expiresAt`), booking di atas batas nominal masuk `PENDING_APPROVAL` → `CONFIRMED` / `REJECTED` (wajib alasan `422`, saldo & kuota voucher/slot kembali otomatis saat ditolak), invalid state transition (`409`).
4. **In-App Notifications:** Notifikasi otomatis pada event booking dibuat, butuh approval, disetujui, atau ditolak; dapat dibaca lewat API maupun panel Web UI + tandai terbaca.

### 4 Halaman Web UI Minimalis (Semantic HTML untuk Playwright Locators)

1. **Login & Register:** Form dengan `<label>` jelas dan validasi error yang mudah di-assert via `getByLabel` / `getByRole`.
2. **Katalog Ruang & Form Booking:** Filter daftar ruang, pilih jam booking, input kode voucher, dan submit booking.
3. **Daftar Booking Saya & Panel Notifikasi:** Lihat riwayat & status booking (`PENDING_APPROVAL`, `CONFIRMED`, `REJECTED`), batalkan booking, serta baca/tandai notifikasi.
4. **Dashboard Approver:** Daftar antrean `PENDING_APPROVAL` dengan tombol aksi `Approve` dan `Reject` (beserta input alasan).

### Explicitly Deferred (Bukan Scope Batch 1)

- Mode Bug Hunt / Per-Sandbox Bug Toggle (`X-Bug-Mode`) & 5 seeded bugs opsional
- Webhook delivery sink + verifikasi HMAC `X-TWE-Signature`
- Upload avatar multipart (`413`/`415`)
- Refresh token rotation & `Idempotency-Key`
- Role `ADMIN`
