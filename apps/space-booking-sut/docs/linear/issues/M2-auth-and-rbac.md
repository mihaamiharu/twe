# M2 — Auth & RBAC

> **Milestone:** `M2 — Auth & RBAC`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-04 — Registrasi Akun Member (`POST /auth/register`)
**Status:** `Done`

### User Story
Sebagai **pengguna baru**, saya ingin mendaftar akun `MEMBER` baru agar dapat login, memiliki saldo awal `Rp 1.000.000`, dan memesan ruang meeting.

### Business Rules & Edge Cases
- Role akun yang dibuat melalui `/auth/register` selalu dikunci ke `MEMBER` (mengabaikan/menolak eskalasi role jika client mengirim field `role: "APPROVER"`).
- Validasi payload (`422`):
  - `name`: wajib, minimal 2 karakter (setelah `.trim()`).
  - `email`: wajib, format email valid (disimpan lowercase).
  - `password`: wajib, minimal 8 karakter.
- Duplikat email dalam sandbox yang sama (case-insensitive) → **`409`**.
- Email yang sama di sandbox berbeda (`sb-1` vs `sb-2`) diperbolehkan karena terisolasi per `sandbox_id`.
- Saldo awal user baru: `1000000` (`Rp 1.000.000`).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** email `baru@twe.test` belum terdaftar di sandbox aktif
  - **When** client memanggil `POST /auth/register` dengan `{ name: "Rina Putri", email: "baru@twe.test", password: "Password123!" }`
  - **Then** server mengembalikan `201` berisi `{ token, user: { id, name, email, role: "MEMBER", walletBalance: 1000000 } }`.
- **Negative / Validation Cases:**
  - **Given** email `member1@twe.test` sudah ada di sandbox aktif
  - **When** client memanggil `POST /auth/register` dengan email `MEMBER1@twe.test`
  - **Then** server mengembalikan `409` dengan `{ "message": "Email sudah terdaftar." }`.
  - **When** client mengirim password `"123"` atau email `"bukan-email"`
  - **Then** server mengembalikan `422` dengan detail di `errors`.
- **Side Effects:**
  - Password tersimpan sebagai hash salted PBKDF2-SHA256 (tidak pernah plaintext dan tidak pernah dikembalikan di response).

### Contract Snapshot
- `POST /auth/register`
  - Request: `{ "name": string, "email": string, "password": string }`
  - Response `201`: `{ "token": "<jwt>", "user": { "id", "name", "email", "role": "MEMBER", "walletBalance": 1000000 } }`

### QA Testing Notes
- Uji registrasi dengan email huruf besar (`Member1@twe.test`) untuk memastikan cek duplikat bersifat case-insensitive.
- Verifikasi bahwa response tidak pernah mengandung field `password` atau `passwordHash`.

### Completion Note
Implementasi selesai pada `src/server/routes/auth.ts`. Role terkunci ke `MEMBER`, saldo awal `Rp 1.000.000`, email duplikat case-insensitive mengembalikan `409`, validasi payload mengembalikan `422`, dan password di-hash PBKDF2-SHA256. Terverifikasi di `tests/api.test.ts`.

---

## SUT-05 — Login JWT & Profil User (`POST /auth/login`, `GET /auth/me`)
**Status:** `Done`

### User Story
Sebagai **MEMBER atau APPROVER**, saya ingin login menggunakan email dan password untuk mendapatkan Bearer JWT serta memeriksa profil dan saldo wallet saya melalui `GET /auth/me`.

### Business Rules & Edge Cases
- `POST /auth/login` memvalidasi format payload (`email`, `password` tidak kosong → `422`), lalu mencocokkan email (lowercase) dan password hash di sandbox aktif.
- Kredensial salah (email tidak ada atau password tidak cocok) → **`401`** dengan pesan generik (`Email atau password salah.`) untuk keamanan.
- JWT HS256 memuat claim `sub` (user ID), `email`, `role`, `sandboxId`, dan `exp` (24 jam).
- `GET /auth/me` mengembalikan profil user dari DB (sehingga `walletBalance` selalu akurat mengikuti transaksi terakhir).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** akun seed `member1@twe.test` / `Password123!` tersedia di sandbox aktif
  - **When** client memanggil `POST /auth/login`
  - **Then** server mengembalikan `200` dengan `token` JWT valid dan `user` (`role: "MEMBER"`, `walletBalance: 1000000`).
  - **When** client memanggil `GET /auth/me` dengan `Authorization: Bearer <token>`
  - **Then** server mengembalikan `200` dengan profil user dan `walletBalance` terbaru.
- **Negative / Validation Cases:**
  - **When** client login dengan password salah (`"Salah123!"`)
  - **Then** server mengembalikan `401`.
  - **When** client memanggil `GET /auth/me` tanpa header `Authorization`
  - **Then** server mengembalikan `401`.
- **Side Effects:**
  - Token yang diterbitkan untuk sandbox `sb-1` ditolak (`401`) jika dikirim ke sandbox `sb-2`.

### Contract Snapshot
- `POST /auth/login` → `200 { "token": "<jwt>", "user": { "id", "name", "email", "role", "walletBalance" } }`
- `GET /auth/me` → `200 { "user": { "id", "name", "email", "role", "walletBalance" } }`

### QA Testing Notes
- Uji auth chaining (Sesi 2): ambil `token` dari `POST /auth/login` → kirim ke `GET /auth/me` → pastikan `walletBalance` berubah setelah `POST /bookings`.

### Completion Note
Implementasi selesai pada `src/server/routes/auth.ts` dan `src/server/jwt.ts`. Login menerbitkan JWT HS256 yang terikat ke `sandboxId`, salah kredensial mengembalikan `401`, dan `GET /auth/me` selalu membaca `walletBalance` terkini dari DB. Terverifikasi di `tests/api.test.ts`.

---

## SUT-06 — Global Auth & RBAC Guard (`401` / `403`)
**Status:** `Done`

### User Story
Sebagai **pemilik sistem**, saya ingin semua endpoint terproteksi menolak request tanpa token valid (`401`) dan menolak role yang tidak berwenang (`403`) agar keamanan RBAC & isolasi sandbox terjamin.

### Business Rules & Edge Cases
- Middleware `requireAuth` wajib memverifikasi header `Authorization: Bearer <token>`, validitas tanda tangan JWT, masa berlaku token, kecocokan `payload.sandboxId === currentSandboxId`, dan eksistensi user di DB sandbox tersebut.
- Middleware `requireRole(allowedRoles)` dijalankan setelah `requireAuth`: jika `authUser.role` tidak termasuk `allowedRoles` → **`403`** (`Akses ditolak. Role kamu tidak punya izin untuk aksi ini.`).
- Urutan pengecekan wajib: Auth (`401`) dievaluasi **sebelum** Role (`403`) dan **sebelum** validasi body (`422`) atau lookup resource (`404`).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** token `MEMBER` valid
  - **When** memanggil endpoint khusus `MEMBER` (`POST /bookings`)
  - **Then** lolos middleware auth & RBAC.
- **Negative / Validation Cases:**
  - **When** token rusak (`Bearer invalid.token.here`), tidak ada prefix `Bearer `, atau kosong
  - **Then** semua endpoint terproteksi mengembalikan `401`.
  - **When** `APPROVER` memanggil `POST /bookings` atau `MEMBER` memanggil `POST /bookings/:id/approve`
  - **Then** server mengembalikan `403`.
- **Side Effects:**
  - Request yang gagal di `401`/`403` tidak pernah memodifikasi saldo, kuota voucher, atau tabel booking.

### Contract Snapshot
- `401` (spesifik sesuai penyebab pada `src/server/middleware.ts`):
  - Tanpa prefix `Bearer `: `{ "message": "Autentikasi diperlukan. Token Bearer tidak ditemukan." }`
  - Token kosong setelah `Bearer `: `{ "message": "Autentikasi diperlukan. Token Bearer tidak valid." }`
  - Token invalid, kedaluwarsa, atau beda sandbox: `{ "message": "Token tidak valid, kedaluwarsa, atau tidak sesuai sandbox." }`
  - User tidak ditemukan pada sandbox aktif: `{ "message": "Sesi pengguna tidak ditemukan pada sandbox ini." }`
- `403`: `{ "message": "Akses ditolak. Role kamu tidak punya izin untuk aksi ini." }`

### QA Testing Notes
- Gunakan matriks 3 akun seed (`member1`, `member2`, `approver`) + request anonim untuk menguji setiap endpoint terproteksi.

### Completion Note
Implementasi selesai pada `src/server/middleware.ts` (`createRequireAuth`, `requireRole`). Verifikasi token + kecocokan `sandboxId` selalu dijalankan sebelum pengecekan role (`401` sebelum `403`). Terverifikasi pada seluruh endpoint terproteksi di `tests/api.test.ts`.
