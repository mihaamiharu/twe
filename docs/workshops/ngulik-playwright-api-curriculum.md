# Ngulik Playwright API — Locked Cohort Blueprint (Batch 1)

> **Program:** **Ngulik Playwright API** — *Dari QA Manual ke API Automation*  
> **Bahasa & URL:** **Khusus Bahasa Indonesia** (`/id/workshops/playwright-api`; route `/en` dinonaktifkan)  
> **Series:** `Ngulik Playwright API` (8 Sesi) → `Ngulik Playwright Web` (6–8 Sesi) → `Ngulik Maestro` (4–6 Sesi)  
> **Format:** Full Online Live Cohort · **8 Sesi (@90 menit)** + **Sesi 0 (30 menit Pre-Flight Setup)**  
> **Batch 1 Capacity:** **5 Peserta** (Small-Group Mentoring)  
> **Tuition:** **Rp 0 (Gratis)** — *Deposit komitmen Rp 500.000 dikembalikan 100% setelah lolos Final Project*

*(Catatan: Bruno / Postman tetap dapat dihadirkan sebagai video bonus 15 menit untuk exploratory testing harian, sehingga inti 8 sesi fokus penuh ke 1 standar framework: **Playwright TypeScript**.)*

---

## 1. Transparent Policy, Deposit & Prerequisites

1. **Tuition Fee = Rp 0 (Zero Profit):** Program ini gratis untuk membantu QA manual dan junior QA beralih ke API automation dengan standar industri (didukung pre-work dasar JS/TS di TestingWithEkki). Penyelenggara tidak mengharapkan/mengambil keuntungan dari peserta.
2. **Commitment Deposit = Rp 500.000 (100% Refundable):** Deposit dibayarkan sebelum kelas dimulai semata-mata sebagai bukti keseriusan peserta untuk hadir dan menuntaskan program. Deposit **dikembalikan 100% penuh** saat peserta menyelesaikan dan lolos penilaian **Final Project** di Sesi 8.
3. **Mandatory AI Subscription (~$20/month):** Peserta wajib memiliki langganan AI aktif kisaran **$20/bulan** (misal Claude Pro / Claude Code, Cursor Pro, ChatGPT Plus / Codex, atau setara) selama program berjalan.

---

## 2. Pedagogy: Visual Bridge → Fundamentals First → AI for Speed-Up

Tantangan terbesar langsung pakai Playwright API untuk **QA manual yang baru transisi ke coding** adalah mereka belum terbayang bentuk HTTP request/response sebelum melihat kode. Karena itu, program ini memakai jembatan visual **Swagger UI (`/docs`)** di 30 menit pertama Sesi 1, lalu mengikuti 3 fase bertahap:

### 3-Phase AI Policy
- **Fase 1 — Sesi 1 s.d. 3 (Tulis Sendiri · Tanpa Generate Kode AI):** AI hanya dipakai sebagai *kamus / penjelas konsep* ("Jelaskan arti status `409 Conflict` ini" atau "Kenapa `await` wajib di sini?"). Peserta menulis sendiri request Playwright (`request.get/post`), `expect()`, dan negative cases agar mental model HTTP + Playwright kokoh.
- **Fase 2 — Sesi 4 s.d. 5 (AI as Tutor · "Read Before Run"):** Saat masuk TypeScript helper dan custom fixtures multi-role (`memberApi`, `approverApi`), AI boleh membantu menjelaskan error atau men-draft potongan kode kecil, dengan syarat **Read Before Run** (peserta wajib menjelaskan fungsi tiap baris sebelum menjalankan `npx playwright test`).
- **Fase 3 — Sesi 6 s.d. 7 (AI Speed-Up + Audit Diff):** Setelah fondasi matang, peserta memakai AI untuk mempercepat ekspansi negative/edge cases, matriks CSV/JSON, webhook polling assertions, dan triase failure log CI—lalu **mengaudit Git diff hasil AI** untuk membuang assertion yang dangkal.

### 90-Minute Live Session Anatomy (`I Do → We Do → You Do`)
| Menit | Aktivitas | Detail |
| :--- | :--- | :--- |
| `00–05` | **Recap & Hook** | Cek PR sesi sebelumnya + tunjukkan masalah nyata yang akan diotomatisasi hari ini. |
| `05–25` | **Konsep + Live Demo (`I Do`)** | 1 konsep inti dengan analogi sederhana, live coding dengan font besar (min. 16–18pt) + sengaja memunculkan error untuk demonstrasi debugging. |
| `25–50` | **Praktik Bareng (`We Do`)** | 5 peserta mengikuti step-by-step dengan *chat/voice check* berkala agar tidak ada yang tertinggal >2 menit. |
| `50–55` | **Short Break** | Istirahat mata 5 menit & Q&A ringan. |
| `55–75` | **Mini Challenge (`You Do`)** | Peserta mengerjakan 1 skenario mandiri di VS Code, lalu 1–2 peserta share screen. |
| `75–90` | **Debrief, Q&A & PR Ringan** | Bahas solusi bersih, tanya jawab terbuka, dan jelaskan PR 15–30 menit sebelum sesi berikutnya. |

---

## 3. Pre-Work Matrix Using TestingWithEkki Resources

Peserta mengerjakan pelajaran (`/learn`) dan latihan interaktif (`/practice`) yang sudah tersedia di TestingWithEkki sebagai pre-work sebelum sesi live agar sesi 90 menit fokus praktik Playwright API:

| Sebelum Sesi | Materi TWE (`/learn`) | Latihan Interaktif TWE (`/practice`) | Tujuan di Ngulik Playwright API |
| :--- | :--- | :--- | :--- |
| **Pra-Sesi 1** | `universal-mindset`, `automation-candidate-selection` | — | Mental model QA automation & cara memilih test candidate bernilai. |
| **Pra-Sesi 3** | `test-design-for-automation` | — | Merancang positive, negative, dan boundary test cases API. |
| **Pra-Sesi 4** | `javascript-fundamentals-for-qa`, `async-await-basics`, `typescript-for-qa` | `js-if-else-logic`, `js-array-methods`, `js-fundamentals-boss`, `async-await-basics`, `ts-interfaces-basics` | Bekal JS/TS & `async/await` secukupnya sebelum menulis helper dan custom fixtures. |
| **Pra-Sesi 5** | `test-fixtures` | — | Memahami lifecycle, ownership, dan isolasi custom Playwright fixtures. |
| **Pra-Sesi 7** | `ci-reports-cross-browser`, `ci-feedback-policy` | — | Reproducibility di CI, manajemen secrets, dan membaca HTML report. |

---

## 4. Locked 8-Session Curriculum (+ Session 0)

### Sesi 0 — Pre-Flight Setup *(30 menit, Opsional/Async sebelum Sesi 1)*
- Install Node.js 22+, VS Code, Git, dan Playwright (`npm init playwright@latest` / starter repo).
- Verifikasi akses repo GitHub pribadi, akun TestingWithEkki, langganan AI (~$20/bln), dan cek `GET /health` ke sandbox API.

---

### Minggu 1 — Visual API Bridge, Runner Pertama & Config *(Fase 1: Tulis Sendiri · Tanpa Generate Kode AI)*

#### Sesi 1: Mental Model API (Swagger UI `/docs`) → Test Playwright API Pertama *(Checkpoint: `sesi-1`)*
- **Goal:** QA manual yang baru transisi ke automation paham bentuk API secara visual dulu, lalu langsung menjalankan test Playwright API pertamanya.
- **Topik:**
  1. Bedanya ngetes UI vs langsung di dapur data (API) + anatomi HTTP (`GET`, `POST`, `PATCH`, `DELETE`, Path vs Query Params, Headers, JSON Body, Status Code).
  2. **Visual Bridge (30 mnt pertama):** Klik *Try it out* di **Swagger UI (`/docs`)** untuk hit `GET /spaces` dan `POST /auth/login`.
  3. **Playwright API Pertama:** Mengubah request Swagger tersebut menjadi `test('...', async ({ request }) => { ... })`, cek `res.status()` dan `await res.json()`.
- **Output Live:** 2 file test Playwright API pertama hijau dijalankan lewat terminal (`npx playwright test`).
- **PR (15 mnt):** Tambah 2 test `GET /spaces` dengan query filter berbeda & tampilkan response-nya.

#### Sesi 2: Struktur Project, `.env` Secrets, `playwright.config.ts` & Dasar Git untuk QA *(Checkpoint: `sesi-2`)*
- **Goal:** Project Playwright rapi, tidak hardcode URL/credential, dan aman di-push ke GitHub.
- **Topik:**
  1. Mengatur `playwright.config.ts`: `baseURL`, `extraHTTPHeaders` (`X-Sandbox-Id`), dan project/tags untuk API tests.
  2. Mengamankan URL & credential lewat `.env` + `.gitignore` agar rahasia tidak bocor ke GitHub.
  3. Dasar Git secukupnya untuk QA (`status`, `add`, `commit`, `push`, baca `git diff` file `.spec.ts`).
- **Output Live:** Repo GitHub pertama peserta ter-push rapi dengan config bersih dan nol kebocoran secret.
- **PR (20 mnt):** Simpan akun test `MEMBER` & `APPROVER` di `.env` dan verifikasi login masing-masing lewat test.

---

### Minggu 2 — Validasi Bermakna & Coding Secukupnya *(Fase 1 → Fase 2)*

#### Sesi 3: Meaningful Assertions, Schema Validation & Negative Testing *(Checkpoint: `sesi-3`)*
- **Goal:** Menghindari jebakan `expect(res.status()).toBe(200)` dan membuktikan aturan bisnis serta negative cases.
- **Topik:**
  1. Kenapa status `200` saja tidak cukup: validasi field penting, rumus bisnis, dan struktur kontrak dengan **Zod** (`schema.safeParse`).
  2. Merancang **Negative & Boundary Cases** di TWE Labs API: login gagal (`401`), RBAC (`403`), item hilang (`404`), double-booking (`409`), validasi payload (`422`).
  3. Menggunakan `test.step()` agar laporan HTML mudah dibaca seperti skenario QA.
- **Output Live:** Minimal 6 skenario (positive + negative + schema validation) berjalan hijau dengan assertion ketat.
- **PR (20 mnt):** Tambah 3 negative test untuk modul Mini Wallet / Voucher.

#### Sesi 4: JS/TS Secukupnya, `async/await` & Helper Bersih *(Checkpoint: `sesi-4`)*
- **Goal:** Mengaplikasikan pre-work JS/TS dari TestingWithEkki untuk mengekstrak helper yang rapi tanpa over-engineering.
- **Topik:**
  1. 4 fondasi JS/TS yang dipakai di Playwright API: `const/let`, tipe data/interface JSON, array methods (`.every()`, `.find()`), dan dependency `async/await`.
  2. Membuat helper sederhana (misal `createDynamicBookingPayload()` dan `loginAs()` untuk ambil Bearer token).
  3. **Mulai Fase 2 (AI Tutor · Read-Before-Run):** Gunakan AI untuk memahami TypeScript error dan men-draft helper kecil, lalu wajib bedah baris demi baris sebelum di-run.
- **Output Live:** Helper auth & payload dinamis yang dipahami 100% oleh peserta.
- **PR (25 mnt):** Buat helper verifikasi kalkulasi diskon voucher + saldo wallet setelah booking.

---

### Minggu 3 — Multi-Role Fixtures, Webhooks & AI Speed-Up *(Fase 2 → Fase 3)*

#### Sesi 5: Custom Multi-Role Fixtures (`memberApi`, `approverApi`), Approval Chaining & Notifications *(Checkpoint: `sesi-5`)*
- **Goal:** Memanfaatkan kekuatan utama Playwright (`test.extend`) untuk menguji alur bisnis lintas role dan side-effect notifikasi.
- **Topik:**
  1. Mengapa custom fixtures jauh lebih bersih daripada setup token berulang (penerapan materi `/learn/test-fixtures`).
  2. Membuat `memberApi` dan `approverApi` (`APIRequestContext` terpisah per role) + reset state sandbox otomatis.
  3. **E2E Multi-Role:** `MEMBER` buat booking bernilai tinggi (`PENDING_APPROVAL`) → `APPROVER` klik `POST /bookings/:id/approve` (`CONFIRMED`) → `MEMBER` verifikasi status & cek `GET /notifications` + `PATCH /notifications/:id/read`.
- **Output Live:** 1 full E2E multi-role approval flow dengan custom fixtures berjalan hijau.
- **PR (30 mnt):** Buat flow kedua: `APPROVER` menolak booking (`REJECT`) → verifikasi saldo wallet & stok add-on kembali.

#### Sesi 6: Async Webhooks (`expect.poll()` + HMAC), Data-Driven Testing & AI Speed-Up *(Checkpoint: `sesi-6`)*
- **Goal:** Menguji webhook asinkron secara stabil tanpa `waitForTimeout`, menjalankan test data-driven, dan memakai AI untuk speed-up + audit diff.
- **Topik:**
  1. Menguji **Webhook** di Playwright: daftarkan `/webhook-sink/:sandboxId`, trigger event approval/cancel, tunggu delivery dengan **`expect.poll()`** (anti flaky!), lalu verifikasi payload & signature `X-TWE-Signature`.
  2. **Data-Driven Testing:** Loop skenario dari file JSON/CSV untuk menguji berbagai kombinasi voucher (valid, expired, kuota habis, minSpend).
  3. **Fase 3 (AI Speed-Up + Audit):** Gunakan AI untuk mempercepat penulisan variasi negative/IDOR test cases & matriks data, lalu **audit Git diff-nya** untuk menangkap assertion palsu atau `waitForTimeout` buatan AI.
- **Output Live:** Webhook test dengan `expect.poll()` + JSON/CSV data-driven suite + hasil audit diff kode AI.
- **PR (30 mnt):** Pakai AI untuk ekspansi 5 negative/IDOR cases di modul Booking/Approval, audit seluruh diff, lalu commit.

---

### Minggu 4 — CI/CD, Bug Hunt & Final Project Demo Day

#### Sesi 7: GitHub Actions CI, Playwright HTML Report, AI Triage & Live Bug Hunt *(Checkpoint: `sesi-7`)*
- **Goal:** Menjalankan seluruh Playwright API suite di GitHub Actions dan berburu bug realistis dengan insting QA + AI.
- **Topik:**
  1. Setup **GitHub Actions** (otomatis jalan saat push/PR, inject `.env` lewat GitHub Secrets, upload **Playwright HTML Report** artifact).
  2. Memakai AI untuk **triase kegagalan CI** lebih cepat (membaca trace/error diff dan membedakan bug produk vs bug script test).
  3. **Live Mini Bug Hunt (25 mnt):** Aktifkan seeded bugs di environment latihan; peserta menggunakan insting QA + kecepatan AI untuk membuktikan bug lewat test Playwright yang merah!
  4. **Briefing Final Project:** Review rubrik penilaian & mekanisme refund 100% Rp 500.000.
- **Output Live:** GitHub Actions hijau dengan HTML Report artifact + minimal 1 bukti bug report berbasis test Playwright.

#### Sesi 8: Final Project Demo Day & Penilaian Refund Deposit *(5 Peserta × 15 Menit · Checkpoint: `sesi-8`)*
- **Format Slot per Peserta (15 Menit):**
  1. **7 menit:** Demo repo GitHub, jalankan `npx playwright test` / tunjukkan GitHub Actions + HTML Report hijau, dan paparkan bug yang ditemukan.
  2. **5 menit:** Cek pemahaman (*comprehension check* — peserta menjelaskan alur fixture, assertion, serta perbaikan yang dilakukan atas output AI).
  3. **3 menit:** Feedback langsung dari Ekki & konfirmasi kelulusan + **refund 100% deposit komitmen Rp 500.000**.
- **Bridge ke Batch 2:** Preview singkat bagaimana fixtures API dari kelas ini dipakai ulang untuk mempercepat **Ngulik Playwright Web** (UI testing) dan **Ngulik Maestro** (Mobile).

---

## 5. Final Project Evaluation Rubric (Syarat Refund 100% Rp 500.000)

Deposit komitmen Rp 500.000 dikembalikan 100% apabila peserta memenuhi 5 kriteria objektif berikut:
1. **Kebersihan & Struktur Repo:** Project Playwright TypeScript rapi (`tests/`, `fixtures/`, `schemas/`, `playwright.config.ts`), memakai `.env`, dan **nol secret/token bocor ke Git**.
2. **Cakupan Test Suite Minimal:**
   - Minimal **1 E2E Multi-Role Flow** menggunakan custom fixtures (`memberApi`, `approverApi`) untuk Booking → Approval/Reject → Verifikasi Wallet & Notification.
   - Minimal **1 Webhook Verification Test** memakai `expect.poll()` + validasi payload & signature `X-TWE-Signature`.
   - Minimal **1 Data-Driven Suite** (JSON/CSV, minimal 5 kombinasi skenario).
   - Minimal **5 Negative / Security Cases** (termasuk RBAC `403`, double-booking `409`, validasi schema, dan IDOR `403`).
3. **Bug Hunt Evidence:** Menemukan dan mendokumentasikan minimal **3 dari 5 seeded bugs** (lengkap dengan test Playwright reproduksinya + expected vs actual).
4. **CI & Report Hijau:** Workflow GitHub Actions aktif, menjalankan `npx playwright test`, dan mengunggah Playwright HTML Report artifact.
5. **Pemahaman Nyata (Anti Blind Copy-Paste AI):** Saat Demo Day Sesi 8, peserta mampu menjelaskan kode/fixture-nya sendiri dan menunjukkan minimal **2–3 perbaikan nyata** yang dilakukan terhadap draft buatan AI.

---

## 6. Internal Practice Backend Spec (TWE Labs — Sekali Build untuk 3 Batch)

*Catatan internal: Aplikasi praktik ini dikelola di TWE Labs agar **1 backend kompleks** bisa langsung dipakai ulang untuk **Ngulik Playwright API**, **Ngulik Playwright Web**, dan **Ngulik Maestro**.*

### 3 Role Pengguna (RBAC)
- **`MEMBER`:** Cari ruang/jadwal, buat booking + add-on, kelola wallet/voucher, terima notifikasi, ajukan pembatalan/refund.
- **`APPROVER`:** Lihat antrean booking/refund bernilai tinggi, `APPROVE` / `REJECT` (wajib alasan), kelola jadwal ruang.
- **`ADMIN`:** Kelola master katalog ruang & add-on, buat voucher promo, konfigurasi Webhook endpoint, pantau delivery logs.

### 6 Modul Inti + Swagger UI & Isolasi Sandbox
- **Swagger UI (`/docs`) + OpenAPI (`/openapi.json`):** Jembatan visual bagi QA manual yang baru mulai transisi ke API automation di Sesi 1.
- **Isolasi Peserta:** Header `X-Sandbox-Id: <participant-handle>` + `POST /testing/reset` agar data tiap peserta terpisah dan selalu bisa di-reset bersih.
1. **Auth, Role & Profile:** Register, Login JWT + Refresh Token, Profile + Upload Avatar (`multipart`, validasi `413`/`415`), RBAC (`401`/`403`).
2. **Booking & Jadwal:** Filter ruang (`?city=&capacity=&date=&sort=&page=`), validasi kapasitas & tanggal masa lalu (`422`), **anti double-booking (`409`)**.
3. **Add-On Cart, Mini Wallet & Voucher:** Add-on stok terbatas, pembayaran wallet (kurang saldo `402`/`409`), voucher (`minSpend`, `quota`, `expiresAt`), `Idempotency-Key` anti double-charge.
4. **Approval State Machine:** Booking `> Rp 500.000` atau refund masuk `PENDING_APPROVAL` → `CONFIRMED` / `REJECTED` (saldo wallet & stok kembali otomatis), invalid state transition (`409`), IDOR check (`403`).
5. **In-App Notifications:** Otomatis terbuat pada event `BOOKING_CREATED`, `APPROVAL_NEEDED`, `APPROVED`, `REJECTED`, `REFUNDED`; endpoint `GET /notifications` & `PATCH /notifications/:id/read`.
6. **Webhooks & Delivery Sink:** Built-in mock receiver `/webhook-sink/:sandboxId`, signature header `X-TWE-Signature`, delivery & retry logs (`GET /webhooks/deliveries`).

### 5 Seeded Realistic Bugs (Untuk Live Bug Hunt & Final Project)
1. Voucher tetap memotong harga meski sudah melewati `expiresAt`.
2. `MEMBER` A dapat membatalkan/melihat detail booking milik `MEMBER` B (IDOR `403` bocor).
3. Saat booking di-`REJECT`, saldo wallet kembali tetapi stok add-on tidak dikembalikan.
4. Overlap jadwal 1 menit pada batas `endTime` masih lolos sebagai booking valid.
5. Payload webhook `booking.cancelled` kehilangan / salah mengirim field `totalAmount`.
