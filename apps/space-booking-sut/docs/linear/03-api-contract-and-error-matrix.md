# 03 — API Contract & Error Matrix

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> **Versi Kontrak:** `v2.0.0` (OpenAPI 3.0.3)  
> **Base URL Lokal:** `http://localhost:4000` (same-origin API + Web UI + Swagger UI)  
> **Header Opsional Global:** `X-Sandbox-Id: <sandbox-id>` (default: `"default"`)  
> **Header Auth Terproteksi:** `Authorization: Bearer <jwt-token>`

---

## 1. Format Respon Error Konsisten

Seluruh respon error (`400`, `401`, `403`, `404`, `409`, `422`, `500`) menggunakan struktur JSON seragam:

```json
{
  "message": "Validasi gagal. Periksa kembali data yang dikirim.",
  "errors": {
    "voucherCode": ["Voucher sudah kedaluwarsa"]
  }
}
```
*(Properti `errors` selalu ada pada error validasi `422` dan bersifat opsional pada error non-validasi seperti `401`/`403`/`404`/`409`.)*

---

## 2. Daftar Lengkap Endpoint

### A. System & Testing Hooks

| Method | Path | Auth / Role | Status Sukses | Status Error | Deskripsi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | `200` | `422` (`X-Sandbox-Id` invalid) | Health check status service |
| `GET` | `/openapi.json` | Public | `200` | `422` (`X-Sandbox-Id` invalid) | Spesifikasi OpenAPI 3.0.3 lengkap |
| `GET` | `/docs` | Public | `200` | `422` (`X-Sandbox-Id` invalid) | Swagger UI interaktif |
| `POST` | `/testing/reset` | Public | `200` | `422` (`X-Sandbox-Id` invalid) | Reset & re-seed deterministik khusus `X-Sandbox-Id` pemanggil |

**Contoh `GET /health` → `200`:**
```json
{ "status": "ok" }
```
*(Semua endpoint — termasuk `GET /health` — memvalidasi header opsional `X-Sandbox-Id` dan mengembalikan `422` jika formatnya tidak valid.)*

**Contoh `POST /testing/reset` (Header `X-Sandbox-Id: worker-1`) → `200`:**
```json
{ "sandboxId": "worker-1", "reset": true }
```

---

### B. Auth & RBAC

| Method | Path | Auth / Role | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | `201` | `409` (email duplikat), `422` (payload invalid) |
| `POST` | `/auth/login` | Public | `200` | `401` (kredensial salah), `422` (payload invalid) |
| `GET` | `/auth/me` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401` (unauthenticated / invalid token) |

**Contoh `POST /auth/register` Request:**
```json
{
  "name": "Dewi Lestari",
  "email": "dewi@twe.test",
  "password": "Password123!"
}
```
**Response `201`:**
```json
{
  "token": "<jwt>",
  "user": {
    "id": "user-...",
    "name": "Dewi Lestari",
    "email": "dewi@twe.test",
    "role": "MEMBER",
    "walletBalance": 1000000
  }
}
```

**Contoh `POST /auth/login` Request:**
```json
{
  "email": "member1@twe.test",
  "password": "Password123!"
}
```
**Response `200`:**
```json
{
  "token": "<jwt>",
  "user": {
    "id": "user-member-1",
    "name": "Budi Santoso",
    "email": "member1@twe.test",
    "role": "MEMBER",
    "walletBalance": 1000000
  }
}
```

**Contoh `GET /auth/me` → `200`:**
```json
{
  "user": {
    "id": "user-member-1",
    "name": "Budi Santoso",
    "email": "member1@twe.test",
    "role": "MEMBER",
    "walletBalance": 1000000
  }
}
```

---

### C. Katalog Ruang & Static Media

| Method | Path | Auth / Role | Query Params | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/spaces` | Public | `city`, `category`, `minCapacity`, `date`, `q`, `facility`, `sort`, `page`, `limit` | `200` | `422` (`minCapacity`, `date`, `sort`, `page`, atau `limit` `>50` invalid) |
| `GET` | `/spaces/:id` | Public | `date` (opsional, untuk `bookedSlots`) | `200` | `404` (ruang tidak ditemukan), `422` (`date` invalid) |
| `GET` | `/images/spaces/:file` | Public | — | `200` (`image/webp`) | `404` (file tidak ada atau *path traversal* diblokir) |

- **Filter `facility`:** Mendukung nilai dipisah koma (`?facility=Whiteboard,Smart%20TV`) maupun parameter query berulang (`?facility=Whiteboard&facility=Smart%20TV`); ruang harus memiliki **semua** fasilitas yang diminta.
- **Sorting (`sort`):** `featured` (default, sesuai `display_order`), `price_asc`, `price_desc`, `capacity_desc`, `rating_desc`.
- **Paginasi (`page`, `limit`):** Jika `page` dan `limit` tidak dikirim, seluruh ruang yang cocok dikembalikan (`page: 1`, `limit: total`, `totalPages: 1`). Jika salah satu dikirim, default `limit` adalah `6` (maks. `50`).
- **Content Negotiation:** `GET /spaces` dan `GET /spaces/:id` melayani HTML SPA (`200`) saat dipanggil navigasi browser (`Accept: text/html` / `Sec-Fetch-Mode: navigate`) dan JSON saat dipanggil client API.

**Contoh `GET /spaces?city=Jakarta&minCapacity=6&date=2027-06-15&page=1&limit=6` → `200`:**
```json
{
  "items": [
    {
      "id": "space-jkt-merdeka",
      "name": "Ruang Merdeka",
      "city": "Jakarta",
      "address": "Jl. Medan Merdeka Selatan No. 12, Jakarta Pusat",
      "capacity": 6,
      "hourlyRate": 150000,
      "facilities": ["Wi-Fi", "TV 55\"", "Whiteboard"],
      "description": "Ruang meeting pas buat sprint review, standup, atau diskusi tim kecil.",
      "category": "Meeting Room",
      "floor": "Lantai 12",
      "rating": 4.8,
      "reviewCount": 32,
      "operatingHours": "08:00–21:00 WIB",
      "imageUrl": "/images/spaces/space-jkt-merdeka.webp",
      "cancellationPolicy": "Gratis batal sebelum jadwal dimulai; saldo & kuota voucher kembali otomatis.",
      "bookedSlots": []
    }
  ],
  "total": 4,
  "page": 1,
  "limit": 6,
  "totalPages": 1
}
```

---

### D. Voucher Preview, Booking & Approval State Machine

| Method | Path | Auth / Role | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/vouchers/preview` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401` (guest), `404` (space tidak ada), `422` (waktu/payload invalid atau voucher gagal 5 DDT) |
| `POST` | `/bookings` | Bearer JWT (`MEMBER` saja) | `201` | `401`, `403` (`APPROVER`), `404` (space tidak ada), `409` (double-booking), `422` (validasi/`purpose > 200`/voucher/saldo) |
| `GET` | `/bookings` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401`, `422` (`status` filter invalid); mendukung `?status=` dan `?q=` |
| `GET` | `/bookings/:id` | Bearer JWT (Owner `MEMBER` / `APPROVER`) | `200` | `401`, `403` (IDOR `MEMBER` lain), `404` |
| `POST` / `PATCH` | `/bookings/:id/cancel` | Bearer JWT (Owner `MEMBER` saja) | `200` | `401`, `403` (`MEMBER` lain / `APPROVER`), `404`, `409` (status bukan `PENDING_APPROVAL`/`CONFIRMED`) |
| `POST` | `/bookings/:id/approve` | Bearer JWT (`APPROVER` saja) | `200` | `401`, `403` (`MEMBER`), `404`, `409` (status bukan `PENDING_APPROVAL`) |
| `POST` | `/bookings/:id/reject` | Bearer JWT (`APPROVER` saja) | `200` | `401`, `403` (`MEMBER`), `404`, `409` (status bukan `PENDING_APPROVAL`), `422` (`reason` kosong/whitespace) |

**Contoh `POST /vouchers/preview` Request (simulasi *read-only* tanpa mengubah kuota/saldo):**
```json
{
  "spaceId": "space-jkt-merdeka",
  "startTime": "09:00",
  "endTime": "11:00",
  "voucherCode": "HEMAT20"
}
```
**Response `200`:**
```json
{
  "valid": true,
  "voucher": {
    "code": "HEMAT20",
    "type": "PERCENT",
    "value": 20,
    "minSpend": 200000,
    "remainingQuota": 5
  },
  "hours": 2,
  "subtotal": 300000,
  "discount": 60000,
  "totalAmount": 240000,
  "requiresApproval": false
}
```

**Contoh `POST /bookings` Request (`purpose` opsional, maks. 200 karakter):**
```json
{
  "spaceId": "space-jkt-sudirman",
  "date": "2027-06-15",
  "startTime": "09:00",
  "endTime": "11:00",
  "attendees": 10,
  "purpose": "Townhall Engineering Q4",
  "voucherCode": "HEMAT20"
}
```
**Response `201`:**
```json
{
  "id": "bkg-...",
  "bookingCode": "BK-A1B2C3",
  "spaceId": "space-jkt-sudirman",
  "spaceName": "Auditorium Sudirman",
  "spaceCity": "Jakarta",
  "userId": "user-member-1",
  "userName": "Budi Santoso",
  "userEmail": "member1@twe.test",
  "date": "2027-06-15",
  "startTime": "09:00",
  "endTime": "11:00",
  "attendees": 10,
  "purpose": "Townhall Engineering Q4",
  "subtotal": 700000,
  "discount": 140000,
  "totalAmount": 560000,
  "voucherCode": "HEMAT20",
  "status": "PENDING_APPROVAL",
  "rejectionReason": null,
  "approvedBy": null,
  "createdAt": "2027-01-01T00:00:00.000Z",
  "updatedAt": "2027-01-01T00:00:00.000Z"
}
```

*(Parameter query `GET /bookings?q=<keyword>` menyaring case-insensitive pada `bookingCode`, `spaceName`, `spaceCity`, `userName`, `userEmail`, dan `purpose` sesuai cakupan role pemanggil.)*

**Contoh `POST /bookings/:id/reject` Request:**
```json
{
  "reason": "Anggaran divisi bulan ini sudah penuh."
}
```

---

### E. Wallet Transactions Ledger

| Method | Path | Auth / Role | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/wallet/transactions` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401` |

**Contoh `GET /wallet/transactions` → `200`:**
```json
{
  "balance": 760000,
  "items": [
    {
      "id": "wtx-...",
      "userId": "user-member-1",
      "bookingId": "bkg-...",
      "type": "BOOKING_DEBIT",
      "amount": -240000,
      "balanceAfter": 760000,
      "description": "Booking BK-A1B2C3 — Ruang Merdeka",
      "createdAt": "2027-01-01T00:01:00.000Z"
    },
    {
      "id": "wtx-init-user-member-1",
      "userId": "user-member-1",
      "bookingId": null,
      "type": "INITIAL_CREDIT",
      "amount": 1000000,
      "balanceAfter": 1000000,
      "description": "Saldo awal akun Member",
      "createdAt": "2027-01-01T00:00:00.000Z"
    }
  ]
}
```
*(Tipe mutasi yang dicatat: `INITIAL_CREDIT`, `BOOKING_DEBIT`, `BOOKING_REFUND_CANCEL`, dan `BOOKING_REFUND_REJECT` — terurut terbaru lebih dulu.)*

---

### F. In-App Notifications

| Method | Path | Auth / Role | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401` |
| `PATCH` | `/notifications/:id/read` | Bearer JWT (Owner saja) | `200` | `401`, `403` (milik user lain), `404` |

**Contoh `GET /notifications` → `200`:**
```json
{
  "items": [
    {
      "id": "ntf-...",
      "userId": "user-member-1",
      "bookingId": "bkg-...",
      "type": "BOOKING_REJECTED",
      "title": "Booking Ditolak",
      "message": "Booking Auditorium Sudirman (2027-06-15, 09:00–11:00) ditolak. Alasan: Anggaran divisi bulan ini sudah penuh. Saldo Rp 560.000 dan kuota voucher sudah dikembalikan.",
      "isRead": false,
      "createdAt": "2027-01-01T00:01:00.000Z"
    }
  ],
  "unreadCount": 1
}
```
*(Catatan: Pada notifikasi pembatalan (`BOOKING_CANCELLED`) dan penolakan (`BOOKING_REJECTED`), frasa `dan kuota voucher` hanya disertakan apabila booking memakai `voucherCode`; jika booking tanpa voucher, pesan cukup berakhir dengan `Saldo Rp <nominal> sudah dikembalikan.`)*

---

## 3. Matriks Status Code untuk Negative & Security Testing

| Status Code | Kategori | Skenario Uji Wajib (API & Web) |
| :--- | :--- | :--- |
| **`200`** | OK | `/health`, `/testing/reset`, `/auth/login`, `/auth/me`, `/spaces`, `/spaces/:id`, `/images/spaces/*.webp`, `/vouchers/preview`, `/wallet/transactions`, `/bookings`, `/bookings/:id`, `/cancel`, `/approve`, `/reject`, `/notifications`, `/notifications/:id/read`. |
| **`201`** | Created | `POST /auth/register`, `POST /bookings` (baik `CONFIRMED` maupun `PENDING_APPROVAL`). |
| **`401`** | Unauthorized | Tanpa header `Authorization`, token rusak/expired, token dari sandbox berbeda, email/password login salah, atau guest memanggil `POST /vouchers/preview` / `GET /wallet/transactions`. |
| **`403`** | Forbidden (RBAC & IDOR) | **RBAC:** `APPROVER` memanggil `POST /bookings` atau `POST /bookings/:id/cancel`; `MEMBER` memanggil `/approve` atau `/reject`. **IDOR:** `member2` mengakses `GET /bookings/:id`, `POST /bookings/:id/cancel`, atau `PATCH /notifications/:id/read` milik `member1`. |
| **`404`** | Not Found | `GET /spaces/tidak-ada`, `GET /images/spaces/tidak-ada.webp` atau path traversal `/images/spaces/..`, `POST /vouchers/preview` / `POST /bookings` dengan `spaceId` tidak ada, `GET/cancel/approve/reject /bookings/tidak-ada`, `PATCH /notifications/tidak-ada/read`. |
| **`409`** | Conflict | Email duplikat saat `POST /auth/register`; **double-booking** slot waktu bersinggungan pada `POST /bookings`; **invalid state transition** (`approve`/`reject` pada booking `CONFIRMED`/`REJECTED`/`CANCELLED`, atau `cancel` pada booking `REJECTED`/`CANCELLED`). |
| **`422`** | Unprocessable Entity | Header `X-Sandbox-Id` tidak valid (termasuk pada `GET /health`); `GET /spaces` dengan `minCapacity=abc`, `date=2027-99-99`, `sort` invalid, `page=0`, atau `limit=51`; `GET /spaces/:id?date=2028-02-30`; `POST /vouchers/preview` waktu invalid / 4 DDT voucher gagal; `POST /bookings` tanggal masa lalu, `endTime <= startTime`, `attendees < 1` atau `> capacity`, `purpose > 200` karakter, saldo wallet kurang, **4 skenario voucher gagal** (`EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`); `POST /bookings/:id/reject` dengan `reason` kosong/whitespace; `POST /auth/register` dengan password `< 8` karakter atau email invalid. |
