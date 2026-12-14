# M3 — Spaces Catalog & Booking Engine

> **Milestone:** `M3 — Spaces Catalog & Booking Engine`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-07 — Katalog Ruang & Query Filter (`GET /spaces`, `GET /spaces/:id`)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin mencari dan menyaring ruang meeting berdasarkan kota, kapasitas minimal, tanggal, dan kata kunci agar dapat memilih ruang yang sesuai kebutuhan tim.

### Business Rules & Edge Cases
- `GET /spaces` mendukung filter, sorting, dan paginasi opsional (12 ruang default di 4 kota: `Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`):
  - `city`: filter kota (case-insensitive exact/trimmed match).
  - `category`: filter kategori ruang (`Meeting Room`, `Creative Studio`, `Boardroom`, `Focus Pod`, `Auditorium`).
  - `minCapacity`: wajib bilangan bulat `>= 1`; jika non-angka, negatif, desimal, atau `0` → **`422`**.
  - `date`: wajib format kalender valid `YYYY-MM-DD` (menolak misal `2027-02-30` atau `bukan-tanggal` → **`422`**). Jika diisi, setiap item ruang menyertakan `bookedSlots` berisi slot aktif (`PENDING_APPROVAL`/`CONFIRMED`) pada tanggal tersebut.
  - `q`: pencarian case-insensitive pada `name`, `city`, `address`, `description`, atau `category`.
  - `facility`: filter multi-nilai (dipisah koma `?facility=Whiteboard,Smart%20TV` maupun berulang `?facility=Whiteboard&facility=Smart%20TV`); hanya ruang yang memiliki semua fasilitas yang diminta yang dikembalikan.
  - `sort`: `featured` (default), `price_asc`, `price_desc`, `capacity_desc`, `rating_desc` (nilai di luar enum → **`422`**).
  - `page` & `limit`: bilangan bulat `>= 1` (`limit` maks. `50`, di luar batas → **`422`**). Tanpa `page`/`limit`, seluruh item yang cocok dikembalikan (`limit = total, totalPages = 1`); jika salah satu dikirim, default `limit = 6`.
- `GET /spaces/:id`:
  - Mengembalikan detail ruang lengkap (`category`, `floor`, `rating`, `reviewCount`, `operatingHours`, `imageUrl`, `cancellationPolicy`) (`200`) atau **`404`** jika `id` tidak ditemukan di sandbox aktif.
  - Mendukung `?date=YYYY-MM-DD` opsional untuk menyertakan `bookedSlots` (`422` jika format `date` invalid) dan *content negotiation* `Accept: text/html` untuk rute SPA `/spaces/:id`.
- `GET /images/spaces/<id>.webp` menyajikan foto lokal `.webp` (`200 image/webp`) dengan proteksi *path traversal* (`404`).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** 12 ruang default di 4 kota tersedia di sandbox aktif
  - **When** client memanggil `GET /spaces` tanpa parameter paginasi
  - **Then** server mengembalikan `200` dengan `{ items (12), total: 12, page: 1, limit: 12, totalPages: 1 }`.
  - **When** client memanggil `GET /spaces?city=Jakarta&minCapacity=10` atau `GET /spaces?facility=Whiteboard,Smart%20TV&sort=price_asc&page=1&limit=6`
  - **Then** server mengembalikan `200` dengan daftar ruang terfilter/terurut beserta metadata paginasi akurat.
  - **When** client memanggil `GET /spaces/space-jkt-merdeka?date=2028-06-15`
  - **Then** server mengembalikan `200` dengan detail lengkap ruang dan `bookedSlots` pada tanggal tersebut.
- **Negative / Validation Cases:**
  - **When** client memanggil `GET /spaces?minCapacity=abc`, `GET /spaces?date=2027-02-30`, `GET /spaces?sort=invalid`, `GET /spaces?page=0`, `GET /spaces?limit=51`, atau `GET /spaces/space-jkt-merdeka?date=2028-02-30`
  - **Then** server mengembalikan `422` dengan detail pada `errors`.
  - **When** client memanggil `GET /spaces/space-tidak-ada` atau `GET /images/spaces/%2e%2e/%2e%2e/package.json`
  - **Then** server mengembalikan `404`.
- **Side Effects:**
  - Tidak ada perubahan data (read-only).

### Contract Snapshot
- `GET /spaces?city=&category=&minCapacity=&date=&q=&facility=&sort=&page=&limit=` → `200 { "items": Space[], "total": number, "page": number, "limit": number, "totalPages": number }`
- `GET /spaces/:id?date=` → `200 Space` | `404` | `422`
- `GET /images/spaces/:file` → `200 image/webp` | `404`

### QA Testing Notes
- Uji kombinasi multi-filter yang menghasilkan list kosong (`items: []`, tetap `200`, bukan `404`), kesetaraan `facility` dipisah koma vs berulang, serta *path traversal* pada `/images/spaces/`.

### Completion Note
Implementasi v2.0.0 selesai pada `src/server/routes/spaces.ts`, `src/server/seed.ts`, dan `src/server/app.ts`. Mendukung 12 ruang di 4 kota, filter `city`/`category`/`minCapacity`/`date`/`q`/`facility`, sorting 5 mode, paginasi `{ items, total, page, limit, totalPages }`, `GET /spaces/:id?date=` (`bookedSlots` + SPA HTML), serta static WebP `/images/spaces/*` aman dari *path traversal*. Terverifikasi di `tests/api.test.ts`.

---

## SUT-08 — Pembuatan Booking & Anti Double-Booking (`POST /bookings`)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin membuat booking ruang pada tanggal dan jam tertentu agar tim saya mendapatkan jadwal ruang yang terjamin tidak bentrok dengan booking lain.

### Business Rules & Edge Cases
- Hanya role `MEMBER` yang diizinkan (`APPROVER` → `403`).
- Ruang tidak ditemukan → **`404`**.
- Validasi `422`:
  - `date` bukan format `YYYY-MM-DD` valid atau di masa lalu (`date < hari ini`).
  - `startTime` / `endTime` bukan `HH:MM` valid atau `endTime <= startTime`.
  - `attendees` bukan integer, `< 1`, atau `> space.capacity`.
  - `purpose` (opsional): jika dikirim harus string dengan panjang setelah `.trim()` maksimal `200` karakter (`> 200` atau non-string → **`422`**).
- Setiap booking yang terbuat menghasilkan kode unik **`bookingCode`** (`BK-XXXXXX`).
- **Anti Double-Booking (`409`):** Menolak jika ada booking dengan `status IN ('PENDING_APPROVAL', 'CONFIRMED')` pada `spaceId` dan `date` yang sama di mana `existing.startTime < new.endTime && existing.endTime > new.startTime`.
- Slot berurutan tanpa irisan (`09:00–11:00` lalu `11:00–13:00`) **diizinkan**.
- Booking berstatus `REJECTED` atau `CANCELLED` tidak memblokir slot.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` login dengan saldo `Rp 1.000.000` dan `space-jkt-merdeka` (Rp 150.000/jam, kapasitas 6) kosong pada `2027-06-15 09:00–11:00`
  - **When** `member1` memanggil `POST /bookings` untuk 2 jam (subtotal `Rp 300.000`, `attendees: 4`)
  - **Then** server mengembalikan `201` dengan `status: "CONFIRMED"`, `subtotal: 300000`, `discount: 0`, `totalAmount: 300000`.
- **Negative / Validation Cases:**
  - **Given** slot `2027-06-15 09:00–11:00` pada `space-jkt-merdeka` sudah aktif
  - **When** `member2` memesan `space-jkt-merdeka` pada `2027-06-15 10:00–12:00`
  - **Then** server mengembalikan `409` (`Slot waktu yang dipilih sudah dibooking.`).
  - **When** `member1` mengirim `date: "2020-01-01"`, `startTime: "14:00", endTime: "12:00"`, atau `attendees: 99`
  - **Then** server mengembalikan `422` dengan detail field error.
  - **When** `member1` mengirim `spaceId: "space-tidak-ada"`
  - **Then** server mengembalikan `404`.
- **Side Effects:**
  - Saldo wallet `member1` berkurang sebesar `totalAmount`, mutasi `BOOKING_DEBIT` tercatat di `wallet_transactions`, dan notifikasi dibuat secara atomik.

### Contract Snapshot
- `POST /bookings`
  - Request: `{ spaceId, date, startTime, endTime, attendees, purpose?, voucherCode? }`
  - Response `201`: Detail booking lengkap (`id`, `bookingCode`, `purpose`, `status`, `subtotal`, `discount`, `totalAmount`, `voucherCode`, dll.).

### QA Testing Notes
- Uji batas slot: `09:00–11:00` diikuti `11:00–12:00` (harus `201`), lalu `10:30–11:30` (harus `409`).
- Uji batas kapasitas: `attendees = space.capacity` (`201`) vs `space.capacity + 1` (`422`), serta `purpose` tepat 200 karakter (`201`) vs 201 karakter (`422`).

### Completion Note
Implementasi selesai pada `src/server/routes/bookings.ts`. Validasi tanggal lampau, jam selesai `<=` jam mulai, kapasitas ruang, `purpose` maks. 200 karakter (`422`), `bookingCode` (`BK-...`), space tidak ada (`404`), dan cek irisan slot dalam transaksi SQLite (`409`; back-to-back `201`) beserta pencatatan `BOOKING_DEBIT` terverifikasi di `tests/api.test.ts`.

---

## SUT-09 — Daftar & Detail Booking dengan Proteksi IDOR (`GET /bookings`, `GET /bookings/:id`)
**Status:** `Done`

### User Story
Sebagai **MEMBER atau APPROVER**, saya ingin melihat daftar dan detail booking sesuai hak akses role saya agar privasi booking antar member terjaga dari celah IDOR.

### Business Rules & Edge Cases
- `GET /bookings`:
  - Jika `MEMBER`: hanya mengembalikan booking dengan `user_id = authUser.id`.
  - Jika `APPROVER`: mengembalikan semua booking di sandbox aktif.
  - Mendukung filter opsional `?status=PENDING_APPROVAL|CONFIRMED|REJECTED|CANCELLED` (nilai selain 4 status valid → **`422`**) dan pencarian teks opsional **`?q=`** (case-insensitive pada `bookingCode`, `spaceName`, `spaceCity`, `userName`, `userEmail`, dan `purpose`).
  - Diurutkan terbaru di atas (`created_at DESC, rowid DESC`).
- `GET /bookings/:id`:
  - Tidak ditemukan di sandbox aktif → **`404`**.
  - Jika `MEMBER` mengakses booking milik `MEMBER` lain → **`403` (IDOR)**.
  - Owner `MEMBER` atau `APPROVER` → **`200`**.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` memiliki booking `B1` dan `member2` memiliki booking `B2`
  - **When** `member1` memanggil `GET /bookings`
  - **Then** hanya `B1` yang dikembalikan.
  - **When** `approver` memanggil `GET /bookings?status=PENDING_APPROVAL`
  - **Then** semua booking `PENDING_APPROVAL` dari seluruh member dikembalikan.
- **Negative / Validation Cases:**
  - **When** `member2` memanggil `GET /bookings/B1` (ID booking milik `member1`)
  - **Then** server mengembalikan `403` (IDOR protection).
  - **When** user memanggil `GET /bookings/bkg-tidak-ada`
  - **Then** server mengembalikan `404`.
  - **When** user memanggil `GET /bookings?status=UNKNOWN`
  - **Then** server mengembalikan `422`.
- **Side Effects:**
  - Tidak ada perubahan data.

### Contract Snapshot
- `GET /bookings?status=PENDING_APPROVAL&q=Sudirman` → `200 { "items": Booking[] }`
- `GET /bookings/:id` → `200 Booking` | `403` | `404`

### QA Testing Notes
- Skenario IDOR wajib memakai `member1@twe.test` (buat booking) dan `member2@twe.test` (coba akses `GET /bookings/:id` dan `POST /bookings/:id/cancel` → keduanya wajib `403`), serta memastikan `GET /bookings?q=...` bagi `MEMBER` tidak membocorkan booking milik member lain.

### Completion Note
Implementasi selesai pada `src/server/routes/bookings.ts`. `MEMBER` hanya menerima booking miliknya, `APPROVER` dapat melihat seluruh antrean + filter `?status=` & `?q=`, dan akses `member2` ke detail booking `member1` ditolak `403` (IDOR). Terverifikasi di `tests/api.test.ts`.

---

## SUT-10 — Pembatalan Booking & Rollback Atomik (`POST /bookings/:id/cancel`)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin membatalkan booking aktif milik saya agar saldo wallet, kuota voucher, dan slot jadwal ruang dikembalikan secara otomatis.

### Business Rules & Edge Cases
- Mendukung method `POST /bookings/:id/cancel` dan alias `PATCH /bookings/:id/cancel`.
- Hanya **owner `MEMBER`** yang boleh membatalkan: `MEMBER` lain (IDOR) dan `APPROVER` (RBAC) → **`403`**.
- Booking tidak ditemukan → **`404`**.
- Transisi status valid hanya dari `PENDING_APPROVAL` atau `CONFIRMED` → `CANCELLED`.
- Jika status sudah `CANCELLED` atau `REJECTED` → **`409`** (invalid state transition).
- Rollback atomik dalam satu transaksi DB:
  1. Ubah status booking menjadi `CANCELLED`.
  2. Kembalikan `totalAmount` ke `wallet_balance` pemilik booking dan catat mutasi `BOOKING_REFUND_CANCEL` di `wallet_transactions`.
  3. Jika booking memakai voucher, kembalikan `quota = quota + 1` pada voucher tersebut.
  4. Slot jadwal otomatis bebas untuk dipesan kembali.
  5. Buat notifikasi `BOOKING_CANCELLED` untuk `MEMBER`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` memiliki booking `CONFIRMED` senilai `Rp 240.000` dengan voucher `HEMAT20` (saldo kini `Rp 760.000`, kuota `HEMAT20` kini `4`)
  - **When** `member1` memanggil `POST /bookings/:id/cancel`
  - **Then** server mengembalikan `200` dengan `status: "CANCELLED"`, saldo `member1` kembali `Rp 1.000.000`, kuota `HEMAT20` kembali `5`, slot jadwal bisa dipesan ulang, dan muncul notifikasi pembatalan.
- **Negative / Validation Cases:**
  - **When** `member2` atau `approver` memanggil `POST /bookings/:id/cancel`
  - **Then** server mengembalikan `403`.
  - **When** `member1` memanggil `POST /bookings/:id/cancel` kedua kalinya pada booking yang sudah `CANCELLED`
  - **Then** server mengembalikan `409`.
- **Side Effects:**
  - Rollback wallet + voucher + status + notifikasi bersifat atomik (tidak boleh refund ganda jika dipanggil dua kali).

### Contract Snapshot
- `POST /bookings/:id/cancel` (atau `PATCH /bookings/:id/cancel`) → `200 Booking` (`status: "CANCELLED"`)

### QA Testing Notes
- Verifikasi 3 rollback sekaligus setelah cancel: cek `GET /auth/me` (saldo), buat booking ulang di slot yang sama (`201`, bukan `409`), dan cek kuota voucher dengan pemakaian berulang.

### Completion Note
Implementasi selesai pada `src/server/routes/bookings.ts` (mendukung `POST` dan `PATCH`). Hanya owner `MEMBER` yang diizinkan (`403` untuk `MEMBER` lain/`APPROVER`), status non-aktif ditolak `409`, dan rollback wallet + kuota voucher + slot + notifikasi berjalan atomik. Terverifikasi di `tests/api.test.ts` & `tests/e2e/hybrid-smoke.spec.ts`.
