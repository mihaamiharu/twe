# M4 — Voucher, Wallet, Approval Flow & Notifications

> **Milestone:** `M4 — Voucher, Wallet, Approval Flow & Notifications`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-11 — Validasi & Pratinjau Voucher (`POST /vouchers/preview`), Potong Saldo & Wallet Ledger (`GET /wallet/transactions`)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin menyimulasikan kode voucher sebelum submit (`POST /vouchers/preview`), memotong saldo secara atomik saat booking, dan memantau riwayat mutasi saldo saya lewat `GET /wallet/transactions`.

### Business Rules & Edge Cases
- Kode voucher opsional; jika dikirim string kosong/whitespace diabaikan (dianggap tanpa voucher). Jika diisi, dinormalisasi `.trim().toUpperCase()`.
- **`POST /vouchers/preview`:** Membutuhkan Bearer JWT (`401` jika guest), memvalidasi `spaceId` (`404` jika tidak ada), `startTime`/`endTime` (`422` jika invalid/`endTime <= startTime`), serta 5 skenario DDT voucher di bawah. Mengembalikan `{ valid: true, voucher, hours, subtotal, discount, totalAmount, requiresApproval }` **tanpa** mengurangi kuota voucher atau saldo wallet.
- 5 skenario voucher wajib (Data-Driven Testing JSON):
  1. `HEMAT20` (valid, `PERCENT 20%`, `minSpend: 200000`, `quota: 5`, `expiresAt: 2099`) → `201`/`200`, diskon 20%, kuota berkurang 1 hanya saat `POST /bookings`.
  2. `EXPIRED10` (`expiresAt: 2020`) → `422` (`Voucher sudah kedaluwarsa.`).
  3. `HABIS50` (`quota: 0`) → `422` (`Kuota voucher sudah habis.`).
  4. `MIN1JT` (`minSpend: 1000000`) → `422` (`Minimal transaksi untuk voucher ini Rp 1.000.000.`) jika `subtotal < 1000000`.
  5. `TIDAKADA` (tidak terdaftar) → `422` (`Kode voucher tidak ditemukan.`).
- Pengecekan saldo wallet: jika `user.walletBalance < totalAmount` → **`422`** (`Saldo wallet belum cukup untuk booking ini.`).
- **`GET /wallet/transactions`:** Membutuhkan Bearer JWT (`401` jika guest), mengembalikan `{ balance, items }` terurut terbaru lebih dulu dengan tipe mutasi `INITIAL_CREDIT` (`+1.000.000` saat seed & register), `BOOKING_DEBIT` (`-totalAmount`), `BOOKING_REFUND_CANCEL` (`+totalAmount`), dan `BOOKING_REFUND_REJECT` (`+totalAmount`) lengkap dengan `balanceAfter`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` menyimulasikan `HEMAT20` pada `space-jkt-merdeka` 2 jam via `POST /vouchers/preview`
  - **Then** status `200` dengan `discount: 60000`, `totalAmount: 240000`, `requiresApproval: false`, dan kuota `HEMAT20` tetap `5` serta saldo tetap `1000000`.
  - **When** `POST /bookings` dipanggil dengan payload sama
  - **Then** status `201`, saldo `member1` menjadi `760000`, kuota `HEMAT20` berkurang dari `5` ke `4`, dan `GET /wallet/transactions` mencatat `BOOKING_DEBIT` (`-240000`, `balanceAfter: 760000`).
- **Negative / Validation Cases:**
  - **When** `POST /vouchers/preview` atau `POST /bookings` memakai `EXPIRED10`, `HABIS50`, `MIN1JT` (subtotal `300000`), atau `TIDAKADA`
  - **Then** server mengembalikan `422` dengan error pada `errors.voucherCode`, saldo wallet & kuota tidak berubah.
  - **When** `POST /vouchers/preview` atau `GET /wallet/transactions` dipanggil tanpa token
  - **Then** server mengembalikan `401`.
  - **When** `member1` memesan `space-jkt-sudirman` 3 jam (`subtotal: 1050000`) tanpa voucher saat saldo `1000000`
  - **Then** server mengembalikan `422` (`Saldo wallet belum cukup untuk booking ini.`).
- **Side Effects:**
  - Pemakaian voucher `HEMAT20` sebanyak 5 kali berturut-turut akan membuat pemakaian ke-6 ditolak `422` (`Kuota voucher sudah habis.`).

### Contract Snapshot
- `POST /vouchers/preview`: `{ spaceId, startTime, endTime, voucherCode }` → `200 VoucherPreviewResponse` | `401` | `404` | `422`
- `GET /wallet/transactions` → `200 { balance, items: WalletTransaction[] }` | `401`
- Field `POST /bookings`: `voucherCode?: string` → `subtotal`, `discount`, `totalAmount`, `voucherCode`

### QA Testing Notes
- Ideal untuk JSON Data-Driven Testing (Sesi 6) dengan 5 baris kombinasi voucher pada file `data/vouchers.json`, plus verifikasi *read-only* `POST /vouchers/preview` dan konsistensi `balanceAfter` pada `GET /wallet/transactions`.

### Completion Note
Implementasi selesai pada `src/server/vouchers.ts`, `src/server/routes/vouchers.ts`, `src/server/routes/wallet.ts`, `src/server/routes/bookings.ts`, `src/server/routes/auth.ts`, dan `src/server/seed.ts`. Seluruh 5 skenario DDT, endpoint `POST /vouchers/preview` (*non-mutating*), ledger `GET /wallet/transactions`, kuota habis setelah pemakaian ke-5, serta validasi saldo kurang (`422`) terverifikasi di `tests/api.test.ts` dan `starter-playwright/tests/api/vouchers-ddt.spec.ts`.

---

## SUT-12 — Approval Workflow (`PENDING_APPROVAL`, `Approve`, `Reject` + Rollback)
**Status:** `Done`

### User Story
Sebagai **APPROVER**, saya ingin menyetujui atau menolak booking bernilai `>= Rp 500.000` dengan alasan penolakan yang jelas agar pengeluaran ruang bernilai tinggi terkendali dan hak saldo/voucher member terjaga bila ditolak.

### Business Rules & Edge Cases
- Threshold approval: `totalAmount >= 500000` → status awal `PENDING_APPROVAL`; `totalAmount < 500000` → langsung `CONFIRMED`.
- `POST /bookings/:id/approve` & `POST /bookings/:id/reject` hanya boleh diakses oleh role `APPROVER` (`MEMBER` → **`403`**).
- Booking tidak ditemukan → **`404`**.
- Validasi status: hanya valid dari `PENDING_APPROVAL`. Jika status sudah `CONFIRMED`, `REJECTED`, atau `CANCELLED` → **`409`**.
- Pada `Reject`:
  - Body `{ reason: string }` wajib diisi (kosong atau hanya spasi → **`422`**).
  - Status berubah menjadi `REJECTED`, `rejectionReason` disimpan (trimmed).
  - Rollback atomik: kembalikan saldo `totalAmount` ke wallet `MEMBER`, catat mutasi `BOOKING_REFUND_REJECT` di `wallet_transactions`, kembalikan kuota voucher (`+1`) bila dipakai, bebaskan slot jadwal, dan buat notifikasi ke `MEMBER` yang mencantumkan teks alasan penolakan.
- Pada `Approve`:
  - Status berubah menjadi `CONFIRMED`, `approvedBy` menyimpan ID `APPROVER`, dan buat notifikasi persetujuan ke `MEMBER`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path (Approve):**
  - **Given** `member1` membuat booking `space-jkt-sudirman` 2 jam (`totalAmount: 700000`, status `PENDING_APPROVAL`)
  - **When** `approver` memanggil `POST /bookings/:id/approve`
  - **Then** server mengembalikan `200` dengan `status: "CONFIRMED"`, `approvedBy: "user-approver-1"`, dan `member1` menerima notifikasi `BOOKING_APPROVED`.
- **Happy Path (Reject + Rollback):**
  - **Given** `member1` membuat booking `space-jkt-sudirman` 2 jam dengan voucher `HEMAT20` (`subtotal: 700000`, `discount: 140000`, `totalAmount: 560000`, status `PENDING_APPROVAL`, saldo kini `440000`)
  - **When** `approver` memanggil `POST /bookings/:id/reject` dengan `{ reason: "Jadwal bentrok acara kantor" }`
  - **Then** server mengembalikan `200` dengan `status: "REJECTED"`, `rejectionReason: "Jadwal bentrok acara kantor"`, saldo `member1` kembali `1000000`, kuota `HEMAT20` kembali `5`, slot jadwal bisa dibooking ulang, dan notifikasi `member1` memuat alasan tersebut.
- **Negative / Validation Cases:**
  - **When** `approver` memanggil `POST /bookings/:id/reject` dengan `{ reason: "   " }`
  - **Then** server mengembalikan `422` (`Alasan penolakan wajib diisi.`).
  - **When** `member1` memanggil `/approve` atau `/reject`
  - **Then** server mengembalikan `403`.
  - **When** `approver` memanggil `/approve` pada booking yang sudah `CONFIRMED` atau `REJECTED`
  - **Then** server mengembalikan `409`.
- **Side Effects:**
  - Transisi `Reject` membebaskan slot jadwal sehingga `POST /bookings` berikutnya di tanggal/jam sama sukses `201`.

### Contract Snapshot
- `POST /bookings/:id/approve` → `200 Booking` (`status: "CONFIRMED"`)
- `POST /bookings/:id/reject` `{ "reason": string }` → `200 Booking` (`status: "REJECTED"`, `rejectionReason`)

### QA Testing Notes
- Uji nilai batas tepat di threshold: `space-bdg-braga` 2 jam = `Rp 500.000` (wajib `PENDING_APPROVAL`), sedangkan dengan `HEMAT20` total menjadi `Rp 400.000` (`< 500.000`, langsung `CONFIRMED`).

### Completion Note
Implementasi selesai pada `src/server/routes/bookings.ts`. Threshold `>= Rp 500.000`, guard `APPROVER` (`403`), validasi alasan kosong/whitespace (`422`), invalid state transition (`409`), serta rollback penuh (saldo wallet, kuota voucher, slot jadwal, notifikasi berisi alasan) terverifikasi di `tests/api.test.ts` dan `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-13 — In-App Notifications (`GET /notifications`, `PATCH /notifications/:id/read`)
**Status:** `Done`

### User Story
Sebagai **MEMBER atau APPROVER**, saya ingin menerima dan menandai notifikasi in-app untuk setiap perubahan status booking agar saya segera mengetahui saat booking membutuhkan persetujuan, disetujui, ditolak, atau dibatalkan.

### Business Rules & Edge Cases
- `GET /notifications` hanya mengembalikan notifikasi milik user yang sedang login, diurutkan terbaru (`created_at DESC`), beserta `unreadCount` akurat.
- `PATCH /notifications/:id/read`:
  - Hanya pemilik notifikasi yang boleh menandai terbaca; user lain (termasuk `APPROVER` atau `MEMBER` lain) → **`403` (IDOR)**.
  - ID tidak ada di sandbox aktif → **`404`**.
  - Idempotent: memanggil `PATCH /notifications/:id/read` pada notifikasi yang sudah terbaca tetap mengembalikan `200` dengan `isRead: true` dan `unreadCount` tidak menjadi negatif.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` baru saja menerima notifikasi `BOOKING_APPROVED` (`isRead: false`)
  - **When** `member1` memanggil `GET /notifications`
  - **Then** `unreadCount >= 1` dan item memuat `bookingId`, `type`, `title`, `message`, `isRead: false`.
  - **When** `member1` memanggil `PATCH /notifications/:id/read`
  - **Then** server mengembalikan `200` dengan `isRead: true` dan panggilan `GET /notifications` berikutnya menunjukkan `unreadCount` berkurang 1.
- **Negative / Validation Cases:**
  - **When** memanggil `GET /notifications` tanpa token
  - **Then** server mengembalikan `401`.
  - **When** `member2` memanggil `PATCH /notifications/:id/read` untuk notifikasi milik `member1`
  - **Then** server mengembalikan `403`.
  - **When** `member1` memanggil `PATCH /notifications/ntf-tidak-ada/read`
  - **Then** server mengembalikan `404`.
- **Side Effects:**
  - Booking `PENDING_APPROVAL` membuat notifikasi untuk **kedua** pihak (`MEMBER` pemesan dan `APPROVER`).

### Contract Snapshot
- `GET /notifications` → `200 { "items": Notification[], "unreadCount": number }`
- `PATCH /notifications/:id/read` → `200 Notification` (`isRead: true`)

### QA Testing Notes
- Verifikasi bahwa `unreadCount` pada `GET /notifications` sesuai dengan jumlah item yang memiliki `isRead === false`.

### Completion Note
Implementasi selesai pada `src/server/routes/notifications.ts`. Notifikasi otomatis terbuat pada seluruh 5 event booking/approval/cancel, `unreadCount` akurat, dan `PATCH /notifications/:id/read` menegakkan proteksi IDOR (`403`) serta `404`. Terverifikasi di `tests/api.test.ts` & `tests/e2e/hybrid-smoke.spec.ts`.
