# 01 — PRD & Business Rules

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> **Target Program:** Ngulik Playwright Batch 1 (API + Web Hybrid Automation, 8 Sesi, Kuota 5 Peserta)  
> **Reusable Backend:** Akan dipakai ulang pada seri berikutnya **Ngulik Maestro (Mobile Automation)**  
> **Status Dokumen:** Active Baseline v2.0.0 (Spec-First)

---

## 1. Tujuan Produk & Konteks Pembelajaran

**TWE Labs — Space Booking SUT** adalah aplikasi latihan full-stack (*System Under Test*) yang mensimulasikan sistem pemesanan ruang meeting/coworking dengan alur persetujuan (*approval workflow*), saldo wallet mini, kode voucher, dan notifikasi in-app.

Aplikasi ini sengaja dirancang sebagai target latihan QA automation dunia nyata dengan 4 prinsip utama:

1. **Lean & Stabil 100%:** Fokus ketat pada 4 modul inti (Auth, Spaces, Bookings/Voucher/Wallet/Approval, Notifications) dan 5 rute halaman Web UI (`/login` & `/register`, `/spaces`, `/spaces/:id`, `/bookings`, `/approvals`) tanpa fitur berlebih agar peserta dapat berlatih tanpa gangguan bug infrastruktur.
2. **Playwright-Friendly (Testable by Design):** Seluruh antarmuka memakai semantic HTML (`<label htmlFor>`, `<button>`, `<a>`, `<h1>`–`<h3>`, `role="alert"`, `role="status"`) sehingga peserta dapat menulis locator tangguh (`getByRole`, `getByLabel`, `getByText`) tanpa XPath/CSS rapuh atau `waitForTimeout`.
3. **Anti-Flaky untuk Parallel Testing:** Setiap request API maupun browser terisolasi penuh berdasarkan header `X-Sandbox-Id`, dilengkapi endpoint `POST /testing/reset` (<100ms) yang mereset hanya sandbox pemanggil.
4. **Same-Origin API + Web UI + Swagger Docs:** Disajikan dari satu base URL yang sama untuk menghindari hambatan CORS saat latihan, dengan seluruh copy Web UI menggunakan **Bahasa Indonesia**.

---

## 2. Pengguna & Role (RBAC — 2 Role)

| Role | Deskripsi | Hak Akses Utama | Batasan RBAC (`403`) |
| :--- | :--- | :--- | :--- |
| **`MEMBER`** | Karyawan/peserta yang memesan ruang meeting atau coworking. | Register, Login, cek profil & saldo (`/auth/me`), cari/urutkan/paginasi katalog ruang (`/spaces`) & detail (`/spaces/:id`), simulasi voucher (`POST /vouchers/preview`), buat booking + voucher + keperluan opsional (`POST /bookings`), lihat, cari (`?q=`), & batalkan booking **milik sendiri**, lihat ledger mutasi saldo (`GET /wallet/transactions`), baca & tandai notifikasi **milik sendiri**. | Tidak boleh akses booking milik `MEMBER` lain (**IDOR `403`**), tidak boleh `Approve`/`Reject` booking (`403`), tidak boleh membaca/menandai notifikasi milik user lain (`403`). |
| **`APPROVER`** | Penanggung jawab persetujuan transaksi bernilai tinggi (`>= Rp 500.000`). | Login, cek profil (`/auth/me`), melihat dan mencari seluruh antrean booking (`GET /bookings`, filter `?status=` & `?q=`), melihat detail booking siapa pun (`GET /bookings/:id`), melakukan `Approve` atau `Reject` pada booking `PENDING_APPROVAL`, baca & tandai notifikasi miliknya. | Tidak boleh membuat booking (`POST /bookings` → `403`), tidak boleh membatalkan booking milik `MEMBER` (`POST /bookings/:id/cancel` → `403`). |

---

## 3. Aturan Bisnis Inti (Core Business Rules)

### 3.1 Katalog Ruang & Validasi Waktu Booking
- **Katalog 12 Ruang di 4 Kota (`v2.0.0`):** Tersedia 12 ruang default di `Jakarta` (4), `Bandung` (3), `Yogyakarta` (3), dan `Surabaya` (2) dalam 5 kategori (`Meeting Room`, `Creative Studio`, `Boardroom`, `Focus Pod`, `Auditorium`), lengkap dengan `floor`, `rating`, `reviewCount`, `operatingHours`, `imageUrl` (`/images/spaces/<id>.webp`), dan `cancellationPolicy`.
- **Filter, Sorting & Paginasi Katalog:** `GET /spaces` mendukung `city`, `category`, `minCapacity`, `date`, `q`, `facility` (multi-nilai, dipisah koma atau query berulang — wajib memenuhi semua fasilitas yang diminta), `sort` (`featured`, `price_asc`, `price_desc`, `capacity_desc`, `rating_desc`), serta paginasi opsional `page` dan `limit` (`1..50`). Jika `page` dan `limit` tidak dikirim, seluruh ruang yang cocok dikembalikan (`limit = total`, `totalPages = 1`).
- Format tanggal booking: `YYYY-MM-DD` (harus tanggal kalender valid dan **tidak boleh di masa lalu**, yakni `date >= hari ini`). Jika tanggal masa lalu atau format salah → **`422`**.
- Format jam: `HH:MM` (24 jam, `00:00`–`23:59`). Wajib `endTime > startTime`. Jika `endTime <= startTime` atau format tidak valid → **`422`**.
- Durasi dihitung dalam jam: `durationHours = (endMinutes - startMinutes) / 60`.
- `subtotal = Math.round(durationHours * space.hourlyRate)`.
- Jumlah peserta (`attendees`) harus bilangan bulat `>= 1` dan `<= space.capacity`. Jika di luar batas → **`422`**.
- Keperluan meeting (`purpose`, opsional): string maksimal **200 karakter** setelah `.trim()` (kosong/whitespace disimpan `null`). Jika non-string atau `> 200` karakter → **`422`**. Setiap booking baru mendapat kode unik **`bookingCode`** berformat `BK-XXXXXX`.
- Jika `spaceId` tidak ditemukan di sandbox aktif → **`404`**.

### 3.2 Aturan Voucher (5 Skenario DDT) & Pratinjau (`POST /vouchers/preview`)
Kode voucher bersifat opsional pada `POST /bookings` (case-insensitive di-trim dan di-uppercase, misal `"hemat20"` → `"HEMAT20"`). Tersedia pula endpoint terproteksi `POST /vouchers/preview` (`Bearer JWT`) untuk menyimulasikan diskon dan menghitung `requiresApproval` berdasarkan `totalAmount` efektif **tanpa mengubah kuota voucher maupun saldo wallet** (`401` guest, `404` space tidak ada, `422` validasi waktu/kode). Jika diisi (non-empty string), sistem memvalidasi berurutan:
1. **Eksistensi:** Kode harus ada di sandbox aktif. Jika tidak ada (misal `TIDAKADA`) → **`422`**.
2. **Masa Berlaku (`expiresAt`):** Waktu saat ini harus `<= expiresAt`. Jika sudah lewat (misal `EXPIRED10`) → **`422`**.
3. **Kuota (`quota`):** `quota` harus `> 0`. Jika `quota === 0` (misal `HABIS50`) → **`422`**.
4. **Minimal Transaksi (`minSpend`):** `subtotal` (sebelum diskon) harus `>= minSpend`. Jika kurang (misal `MIN1JT` untuk subtotal < Rp 1.000.000) → **`422`**.
5. **Kalkulasi Diskon:**
   - Tipe `PERCENT`: `discount = Math.floor((subtotal * value) / 100)`.
   - Tipe `FIXED`: `discount = Math.min(value, subtotal)`.
   - `totalAmount = Math.max(0, subtotal - discount)`.

### 3.3 Saldo Wallet Mini & Ledger Mutasi (`wallet_transactions`)
- Setiap `MEMBER` baru (baik seed `member1`, `member2`, maupun user baru dari `POST /auth/register`) mendapatkan saldo wallet awal **`Rp 1.000.000`** beserta entri ledger **`INITIAL_CREDIT`** (`+1.000.000`, `balanceAfter: 1.000.000`).
- Saat `POST /bookings` valid:
  - Jika `user.walletBalance < totalAmount` → **`422`** (`Saldo wallet belum cukup untuk booking ini.`).
  - Jika cukup, saldo dipotong sebesar `totalAmount`, kuota voucher (jika dipakai) dikurangi `1`, dan mutasi **`BOOKING_DEBIT`** (`-totalAmount`, `balanceAfter`) dicatat secara **atomik dalam satu transaksi database**.
- Saat pembatalan (`Cancel`) maupun penolakan (`Reject`), refund dicatat ke ledger sebagai **`BOOKING_REFUND_CANCEL`** atau **`BOOKING_REFUND_REJECT`** (`+totalAmount`, `balanceAfter`) bersamaan dengan pengembalian saldo dan kuota voucher.
- `GET /wallet/transactions` mengembalikan `{ balance, items }` terurut terbaru lebih dulu (`401` jika belum login).

### 3.4 Anti Double-Booking (`409 Conflict`)
- Sistem menolak booking baru apabila terdapat booking aktif (`status IN ('PENDING_APPROVAL', 'CONFIRMED')`) pada `spaceId` dan `date` yang sama dengan rentang waktu bersinggungan (`existing.startTime < new.endTime && existing.endTime > new.startTime`).
- Slot yang berhimpitan di titik batas (*back-to-back*), misal `09:00–11:00` dan `11:00–13:00`, **diperbolehkan** (tidak dianggap bentrok).
- Booking dengan status `REJECTED` atau `CANCELLED` **tidak mengunci slot**, sehingga jadwal tersebut dapat dipesan ulang.

### 3.5 Threshold Approval & State Machine
- **Threshold Nominal:** **`Rp 500.000`** (dievaluasi berdasarkan `totalAmount`, yakni nominal bersih setelah diskon voucher yang dipotong dari wallet):
  - `totalAmount < 500.000` → status awal langsung **`CONFIRMED`**.
  - `totalAmount >= 500.000` → status awal **`PENDING_APPROVAL`**.
- **Diagram Transisi Status:**

| Status Awal | Aksi | Aktor | Status Tujuan | Efek Samping |
| :--- | :--- | :--- | :--- | :--- |
| *(baru)* | `POST /bookings` (`totalAmount < 500.000`) | `MEMBER` | `CONFIRMED` | Potong wallet, kurangi kuota voucher, buat notifikasi ke `MEMBER`. |
| *(baru)* | `POST /bookings` (`totalAmount >= 500.000`) | `MEMBER` | `PENDING_APPROVAL` | Potong wallet, kurangi kuota voucher, buat notifikasi ke `MEMBER` dan semua `APPROVER`. |
| `PENDING_APPROVAL` | `POST /bookings/:id/approve` | `APPROVER` | `CONFIRMED` | Simpan `approvedBy`, buat notifikasi approval ke pemilik `MEMBER`. |
| `PENDING_APPROVAL` | `POST /bookings/:id/reject` (`reason` wajib) | `APPROVER` | `REJECTED` | Simpan `rejectionReason`, **refund wallet**, **kembalikan kuota voucher**, **bebaskan slot**, buat notifikasi berisi alasan ke `MEMBER`. |
| `PENDING_APPROVAL` atau `CONFIRMED` | `POST` / `PATCH /bookings/:id/cancel` | Owner `MEMBER` | `CANCELLED` | **Refund wallet**, **kembalikan kuota voucher**, **bebaskan slot**, buat notifikasi pembatalan ke `MEMBER`. |
| `CONFIRMED`, `REJECTED`, `CANCELLED` | `Approve` / `Reject` | `APPROVER` | **Ditolak (`409`)** | Tidak ada perubahan data. |
| `REJECTED`, `CANCELLED` | `Cancel` | Owner `MEMBER` | **Ditolak (`409`)** | Tidak ada perubahan data. |

- **Validasi Alasan Reject:** Pada `POST /bookings/:id/reject`, field `reason` wajib berupa string non-kosong setelah `.trim()`. Jika kosong/whitespace → **`422`**.

### 3.6 In-App Notifications
Notifikasi dibuat otomatis secara sinkron dalam transaksi booking/approval/cancel untuk 5 event berikut:
1. `BOOKING_CONFIRMED` — ke `MEMBER` saat booking `< Rp 500.000` langsung terkonfirmasi.
2. `BOOKING_PENDING_APPROVAL` — ke `MEMBER` (menunggu persetujuan) dan ke semua `APPROVER` di sandbox yang sama (permintaan approval baru).
3. `BOOKING_APPROVED` — ke owner `MEMBER` saat `APPROVER` menyetujui booking.
4. `BOOKING_REJECTED` — ke owner `MEMBER` saat `APPROVER` menolak booking (wajib mencantumkan teks `rejectionReason` di pesan notifikasi).
5. `BOOKING_CANCELLED` — ke owner `MEMBER` saat `MEMBER` membatalkan booking miliknya.

---

## 4. Explicitly Out of Scope (Batch 1)

Fitur berikut **sengaja tidak dibangun** pada Batch 1 agar aplikasi tetap ramping, stabil 100%, dan fokus pada kurikulum 8 sesi:

- ❌ Role `ADMIN` beserta panel manajemen ruang/voucher.
- ❌ Mode Bug Hunt / header `X-Bug-Mode` dan seeded bugs.
- ❌ Webhook delivery / verifikasi HMAC `X-TWE-Signature`.
- ❌ Upload avatar multipart (`413` / `415`).
- ❌ Refresh token rotation & header `Idempotency-Key`.
