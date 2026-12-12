# Ngulik Bruno — Locked Cohort Blueprint (Batch 1)

> **Program:** **Ngulik Bruno** — *Dari QA Manual Nol Coding ke API Automation*  
> **Series:** `Ngulik Bruno` (API) → `Ngulik Playwright` (Web) → `Ngulik Maestro` (Mobile)  
> **Format:** Full Online Live Cohort · **8 Sesi (@90 menit)** + **Sesi 0 (30 menit Pre-Flight Setup)**  
> **Batch 1 Capacity:** **5 Peserta** (Small-Group Mentoring)  
> **Tuition:** **Rp 0 (Gratis)** — *Deposit komitmen Rp 500.000 dikembalikan 100% setelah lolos Final Project*

---

## 1. Transparent Policy, Deposit & Prerequisites

1. **Tuition Fee = Rp 0 (Zero Profit):** Program ini gratis untuk membantu QA manual nol coding beralih ke API automation yang solid. Penyelenggara tidak mengharapkan/mengambil keuntungan dari peserta.
2. **Commitment Deposit = Rp 500.000 (100% Refundable):** Deposit dibayarkan sebelum kelas dimulai semata-mata sebagai bukti keseriusan peserta untuk hadir dan menuntaskan program. Deposit **dikembalikan 100% penuh** saat peserta menyelesaikan dan lolos penilaian **Final Project** di Sesi 8.
3. **Mandatory AI Subscription (~$20/month):** Peserta wajib memiliki langganan AI aktif kisaran **$20/bulan** (misal Claude Pro / Claude Code, Cursor Pro, ChatGPT Plus, atau setara) selama program berjalan.

---

## 2. Pedagogy: Fundamentals First, AI for Speed-Up

Program ini **bukan** kelas "asal prompt AI lalu copy-paste kode" dan **bukan** workshop sekali duduk yang terlalu padat. Fokus utamanya adalah membangun fondasi QA engineer dari nol coding, memanfaatkan materi interaktif yang sudah ada di TestingWithEkki, lalu memakai AI untuk mempercepat kerja setelah fundamentalnya kuat.

### 3-Phase AI Policy
- **Fase 1 — Sesi 1 s.d. 3 (Zero AI Codegen):** AI hanya boleh dipakai sebagai *kamus / penjelas konsep* ("Jelaskan arti status `409 Conflict` ini"). Peserta menyusun request, folder, environment, dan declarative `Assert` secara manual agar paham anatomi HTTP dan mental model QA.
- **Fase 2 — Sesi 4 s.d. 5 (AI as Tutor · "Read Before Run"):** Peserta mulai menulis script JS & Chai `expect()` secukupnya. Boleh bertanya ke AI untuk memahami error atau menyusun assertion kecil, dengan syarat **Read Before Run** (peserta wajib menjelaskan fungsi tiap baris sebelum menjalankan test).
- **Fase 3 — Sesi 6 s.d. 7 (AI Speed-Up + Audit via `@usebruno/mcp`):** Setelah menguasai dasar, peserta menghubungkan AI ke repo `.bru` lewat `@usebruno/mcp` untuk mempercepat pembuatan negative cases, CSV data-driven suites, dan triase log CI—lalu **mengaudit diff hasil AI** secara kritis.

### 90-Minute Live Session Anatomy (`I Do → We Do → You Do`)
| Menit | Aktivitas | Detail |
| :--- | :--- | :--- |
| `00–05` | **Recap & Hook** | Cek PR sesi sebelumnya + perkenalkan masalah nyata yang akan diselesaikan. |
| `05–25` | **Konsep + Live Demo (`I Do`)** | 1 konsep inti, analogi non-teknis, live demo dengan font besar (min. 16–18pt) + sengaja memunculkan error untuk demonstrasi debugging. |
| `25–50` | **Praktik Bareng (`We Do`)** | 5 peserta mengikuti step-by-step dengan *chat/voice check* berkala agar tidak ada yang tertinggal >2 menit. |
| `50–55` | **Short Break** | Istirahat mata 5 menit & Q&A ringan. |
| `55–75` | **Mini Challenge (`You Do`)** | Peserta mengerjakan 1 skenario mandiri di koleksinya, lalu 1–2 peserta share screen. |
| `75–90` | **Debrief, Q&A & PR Ringan** | Bahas solusi bersih, tanya jawab terbuka, dan jelaskan PR 15–30 menit sebelum sesi berikutnya. |

---

## 3. Pre-Work Matrix Using TestingWithEkki Resources

Peserta memanfaatkan pelajaran (`/learn`) dan latihan interaktif (`/practice`) di TestingWithEkki sebagai pre-work sebelum sesi live agar waktu 90 menit fokus ke praktik Bruno dan diskusi kasus nyata:

| Sebelum Sesi | Materi TWE (`/learn`) | Latihan Interaktif TWE (`/practice`) | Tujuan di Ngulik Bruno |
| :--- | :--- | :--- | :--- |
| **Pra-Sesi 1** | `universal-mindset`, `automation-candidate-selection` | — | Mental model QA automation & cara memilih test candidate bernilai. |
| **Pra-Sesi 3** | `test-design-for-automation` | — | Merancang positive, negative, dan boundary test cases API. |
| **Pra-Sesi 4** | `javascript-fundamentals-for-qa` | `js-if-else-logic`, `js-array-methods`, `js-fundamentals-boss` | Bekal JS secukupnya untuk membaca JSON dan menulis Chai `expect()`. |
| **Pra-Sesi 5** | `async-await-basics` *(opsional)* | `async-await-basics` | Memahami alur eksekusi berurutan dan dependency antar request. |
| **Pra-Sesi 7** | `ci-reports-cross-browser`, `ci-feedback-policy` | — | Konsep CI/CD, manajemen secrets, dan membaca artifact report. |

---

## 4. Locked 8-Session Curriculum (+ Session 0)

### Sesi 0 — Pre-Flight Setup *(30 menit, Opsional/Async sebelum Sesi 1)*
- Install Bruno Desktop, VS Code, Git, dan Node.js.
- Verifikasi akses repo GitHub pribadi, akun TestingWithEkki, langganan AI (~$20/bln), dan hit `GET /health` ke sandbox API.

---

### Minggu 1 — Fondasi Tanpa Coding *(Fase 1: Zero AI Codegen)*

#### Sesi 1: Mental Model API & Request Pertama di Bruno *(Checkpoint: `sesi-1`)*
- **Goal:** QA manual nol coding memahami anatomi HTTP & API tanpa takut istilah teknis.
- **Topik:**
  1. Perbedaan testing lewat layar (UI) vs langsung di dapur data (API).
  2. Anatomi HTTP (`GET`, `POST`, `PATCH`, `DELETE`, URL, Path vs Query Params, Headers, Body JSON, Status Code `2xx/4xx/5xx`).
  3. Kenalan Bruno: kirim `GET` & `POST` pertama, baca response JSON, dan intip file `.bru` di VS Code.
- **Output Live:** 4 request dasar berjalan di Bruno.
- **PR (15 mnt):** Tambah 2 request `GET` dengan query filter berbeda & catat kontrak response-nya.

#### Sesi 2: Struktur Collection, Environment, Secret & Dasar Git untuk QA *(Checkpoint: `sesi-2`)*
- **Goal:** Koleksi test rapi, bebas hardcode, dan aman di-push ke GitHub.
- **Topik:**
  1. Struktur folder per fitur (`01-auth`, `02-spaces`, `03-bookings`, `04-approvals`, `05-webhooks`) + folder-level Auth & Headers.
  2. Memisahkan Environment (`sandbox` vs `local`) dengan `{{baseUrl}}`.
  3. Mengamankan credential pakai `.env` secrets & `.gitignore` + dasar Git (`status`, `add`, `commit`, `push`, baca `git diff` `.bru`).
- **Output Live:** Repo GitHub pertama peserta ter-push rapi tanpa kebocoran secret.
- **PR (20 mnt):** Siapkan request login untuk 2 role berbeda (`MEMBER` & `APPROVER`) menggunakan variabel environment.

---

### Minggu 2 — Validasi Bermakna & Coding Secukupnya *(Fase 1 → Fase 2)*

#### Sesi 3: QA Thinking di API — Declarative Assertions & Negative Testing *(Checkpoint: `sesi-3`)*
- **Goal:** Mengubah request manual menjadi automated check yang membuktikan aturan bisnis.
- **Topik:**
  1. Jebakan `status == 200`: kenapa test hijau belum tentu sistem benar.
  2. Tab **Assert** bawaan Bruno (tanpa coding): validasi status, struktur field JSON, panjang array, dan `responseTime`.
  3. Merancang **Negative & Boundary Cases**: login gagal (`401`), RBAC (`403`), item hilang (`404`), double-booking (`409`), validasi input (`422`).
- **Output Live:** Minimal 6 request (positive + negative) punya declarative assertions ketat.
- **PR (20 mnt):** Tambah 3 negative case untuk modul Mini Wallet / Voucher.

#### Sesi 4: JavaScript Secukupnya untuk QA + Chai Assertions *(Checkpoint: `sesi-4`)*
- **Goal:** Mengaplikasikan pre-work JS dari TestingWithEkki ke skrip assertion nyata di Bruno.
- **Topik:**
  1. 4 konsep JS inti di tab `Tests`: `const/let`, navigasi object/array JSON, `if`/`.every()`, dan `test("...", () => expect(...))`.
  2. Validasi kompleks yang tidak cukup dengan tab Assert (cek semua item filter sesuai kriteria, rumus diskon voucher).
  3. **Mulai Fase 2 (AI Tutor · Read Before Run):** Pakai AI untuk memahami syntax error & men-draft Chai assertion, lalu bedah baris demi baris sebelum dijalankan.
- **Output Live:** 3 request dengan custom Chai assertions yang dipahami sepenuhnya.
- **PR (25 mnt):** Tulis 2 Chai assertion untuk memverifikasi perhitungan total booking + potongan voucher.

---

### Minggu 3 — Alur Bisnis Kompleks & AI Speed-Up *(Fase 2 → Fase 3)*

#### Sesi 5: Request Chaining, Multi-Role Approval Flow & Notifications *(Checkpoint: `sesi-5`)*
- **Goal:** Merangkai skenario bisnis lintas role secara otomatis tanpa copy-paste manual.
- **Topik:**
  1. Pre-Request script (data dinamis agar test repeatable) & Post-Response script (`bru.setVar()`).
  2. Alur E2E Multi-Role: `MEMBER` login & buat booking bernilai tinggi (`PENDING_APPROVAL`) → `APPROVER` approve booking → `MEMBER` verifikasi status `CONFIRMED` & cek `GET /notifications` + `PATCH /notifications/:id/read`.
  3. Eksekusi folder otomatis lewat **Collection Runner** + reset state sandbox.
- **Output Live:** 1 full multi-role E2E flow berjalan hijau dengan 1 kali run.
- **PR (30 mnt):** Bangun flow kedua: `APPROVER` menolak booking (`REJECT`) → verifikasi saldo wallet & stok add-on kembali.

#### Sesi 6: Webhooks, Data-Driven Testing (CSV) & AI Speed-Up (`@usebruno/mcp`) *(Checkpoint: `sesi-6`)*
- **Goal:** Menguji event webhook + data-driven CSV, lalu mempercepat authoring & audit lewat `@usebruno/mcp`.
- **Topik:**
  1. Pengujian **Webhook**: daftarkan receiver (`/webhook-sink/:sandboxId`), trigger event booking/approval, verifikasi delivery log & signature `X-TWE-Signature`.
  2. **Data-Driven Testing (CSV):** Jalankan 1 request terhadap banyak kombinasi data voucher/booking sekaligus.
  3. **Fase 3 (AI Speed-Up + Audit):** Hubungkan `@usebruno/mcp` ke repo lokal, generate variasi negative/IDOR cases & file CSV lebih cepat, lalu audit diff-nya untuk menangkap assertion AI yang lemah.
- **Output Live:** Webhook verification test + CSV DDT suite + pengalaman langsung audit `.bru` hasil AI.
- **PR (30 mnt):** Gunakan AI untuk ekspansi 5 negative/edge cases di modul Booking/Approval, audit setiap diff `.bru`, lalu commit.

---

### Minggu 4 — CI/CD, Bug Hunt & Final Project Demo Day

#### Sesi 7: Bruno CLI, GitHub Actions CI & Live Bug Hunt *(Checkpoint: `sesi-7`)*
- **Goal:** Mengotomatiskan eksekusi suite di CI dan berburu bug realistis dengan kombinasi insting QA + kecepatan AI.
- **Topik:**
  1. Menjalankan koleksi lewat terminal dengan **Bruno CLI (`bru run`)** dan menghasilkan **HTML / JUnit Report**.
  2. Memasang **GitHub Actions** (otomatis jalan saat push + simpan credential di GitHub Secrets) + pakai AI untuk triase log error CI.
  3. **Live Mini Bug Hunt (25 mnt):** Aktifkan seeded bugs di environment latihan; peserta menggunakan insting QA + `@usebruno/mcp` untuk membuktikan bug melalui test `.bru` yang merah.
  4. **Briefing Final Project:** Review rubrik penilaian & aturan refund 100% Rp 500.000.
- **Output Live:** Pipeline GitHub Actions hijau + minimal 1 bukti bug report berbasis Bruno.

#### Sesi 8: Final Project Demo Day & Penilaian Refund Deposit *(5 Peserta × 15 Menit · Checkpoint: `sesi-8`)*
- **Format Slot per Peserta (15 Menit):**
  1. **7 menit:** Demo repo GitHub, jalankan `bru run` / tunjukkan GitHub Actions hijau, dan paparkan bug yang ditemukan.
  2. **5 menit:** Tanya-jawab pemahaman (*comprehension check* — memastikan peserta benar-benar paham struktur test & perbaikan yang dilakukan atas output AI).
  3. **3 menit:** Feedback langsung dari Ekki + pengesahan kelulusan & **refund 100% deposit komitmen Rp 500.000**.
- **Bridge ke Seri Berikutnya:** Preview singkat bagaimana backend yang sama akan dites di **Ngulik Playwright (Web)** dan **Ngulik Maestro (Mobile)**.

---

## 5. Final Project Evaluation Rubric (Syarat Refund 100% Rp 500.000)

Deposit komitmen Rp 500.000 dikembalikan 100% apabila peserta memenuhi 5 kriteria objektif berikut:
1. **Kebersihan & Struktur Repo:** Koleksi `.bru` terstruktur rapi per modul, menggunakan environment variables, dan **nol secret/token bocor ke Git**.
2. **Cakupan Test Suite Minimal:**
   - Minimal **1 E2E Multi-Role Flow** (Booking → Approval/Reject → Verifikasi Wallet & Notification).
   - Minimal **1 Webhook Verification Test** (delivery log + payload + signature `X-TWE-Signature`).
   - Minimal **1 Data-Driven CSV Suite** (minimal 5 kombinasi skenario).
   - Minimal **5 Negative / Security Cases** (termasuk RBAC `403`, double-booking `409`, dan IDOR `403`).
3. **Bug Hunt Evidence:** Menemukan dan mendokumentasikan minimal **3 dari 5 seeded bugs** (lengkap dengan request `.bru` reproduksinya + expected vs actual).
4. **CI Hijau:** Workflow GitHub Actions aktif dan lulus menjalankan `bru run` beserta report artifact.
5. **Pemahaman Nyata (Anti Blind Copy-Paste AI):** Saat Demo Day Sesi 8, peserta mampu menjelaskan alur test-nya sendiri dan menunjukkan minimal **2–3 perbaikan nyata** yang dilakukan terhadap draft buatan AI.

---

## 6. Internal Practice Target Specification (TWE Labs — Sekali Build untuk 3 Track)

*Catatan internal: Aplikasi praktik ini dikelola di TWE Labs agar **1 backend kompleks** bisa langsung dipakai ulang untuk **Ngulik Bruno (API)**, **Ngulik Playwright (Web)**, dan **Ngulik Maestro (Mobile)**.*

### 3 Role Pengguna (RBAC)
- **`MEMBER`:** Cari ruang/jadwal, buat booking + add-on, kelola wallet/voucher, terima notifikasi, ajukan pembatalan/refund.
- **`APPROVER`:** Lihat antrean booking/refund bernilai tinggi, `APPROVE` / `REJECT` (wajib alasan), kelola jadwal ruang.
- **`ADMIN`:** Kelola master katalog ruang & add-on, buat voucher promo, konfigurasi Webhook endpoint, pantau delivery logs.

### 6 Modul Inti & Isolasi Sandbox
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
