# 03 — API Contract & Error Matrix

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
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

### C. Katalog Ruang

| Method | Path | Auth / Role | Query Params | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/spaces` | Public | `city`, `minCapacity`, `date`, `q` | `200` | `422` (`minCapacity` bukan integer >= 1 atau `date` invalid) |
| `GET` | `/spaces/:id` | Public | — | `200` | `404` (ruang tidak ditemukan) |

**Contoh `GET /spaces?city=Jakarta&minCapacity=6&date=2027-06-15` → `200`:**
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
      "bookedSlots": []
    }
  ]
}
```

---

### D. Booking, Voucher, Wallet & Approval State Machine

| Method | Path | Auth / Role | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/bookings` | Bearer JWT (`MEMBER` saja) | `201` | `401`, `403` (`APPROVER`), `404` (space tidak ada), `409` (double-booking), `422` (validasi/voucher/saldo) |
| `GET` | `/bookings` | Bearer JWT (`MEMBER` / `APPROVER`) | `200` | `401`, `422` (`status` filter invalid) |
| `GET` | `/bookings/:id` | Bearer JWT (Owner `MEMBER` / `APPROVER`) | `200` | `401`, `403` (IDOR `MEMBER` lain), `404` |
| `POST` / `PATCH` | `/bookings/:id/cancel` | Bearer JWT (Owner `MEMBER` saja) | `200` | `401`, `403` (`MEMBER` lain / `APPROVER`), `404`, `409` (status bukan `PENDING_APPROVAL`/`CONFIRMED`) |
| `POST` | `/bookings/:id/approve` | Bearer JWT (`APPROVER` saja) | `200` | `401`, `403` (`MEMBER`), `404`, `409` (status bukan `PENDING_APPROVAL`) |
| `POST` | `/bookings/:id/reject` | Bearer JWT (`APPROVER` saja) | `200` | `401`, `403` (`MEMBER`), `404`, `409` (status bukan `PENDING_APPROVAL`), `422` (`reason` kosong/whitespace) |

**Contoh `POST /bookings` Request:**
```json
{
  "spaceId": "space-jkt-sudirman",
  "date": "2027-06-15",
  "startTime": "09:00",
  "endTime": "11:00",
  "attendees": 10,
  "voucherCode": "HEMAT20"
}
```
**Response `201`:**
```json
{
  "id": "bkg-...",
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

**Contoh `POST /bookings/:id/reject` Request:**
```json
{
  "reason": "Anggaran divisi bulan ini sudah penuh."
}
```

---

### E. In-App Notifications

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
| **`200`** | OK | `/health`, `/testing/reset`, `/auth/login`, `/auth/me`, `/spaces`, `/spaces/:id`, `/bookings`, `/bookings/:id`, `/cancel`, `/approve`, `/reject`, `/notifications`, `/notifications/:id/read`. |
| **`201`** | Created | `POST /auth/register`, `POST /bookings` (baik `CONFIRMED` maupun `PENDING_APPROVAL`). |
| **`401`** | Unauthorized | Tanpa header `Authorization`, token rusak/expired, token dari sandbox berbeda, atau email/password login salah. |
| **`403`** | Forbidden (RBAC & IDOR) | **RBAC:** `APPROVER` memanggil `POST /bookings` atau `POST /bookings/:id/cancel`; `MEMBER` memanggil `/approve` atau `/reject`. **IDOR:** `member2` mengakses `GET /bookings/:id`, `POST /bookings/:id/cancel`, atau `PATCH /notifications/:id/read` milik `member1`. |
| **`404`** | Not Found | `GET /spaces/tidak-ada`, `POST /bookings` dengan `spaceId` tidak ada, `GET/cancel/approve/reject /bookings/tidak-ada`, `PATCH /notifications/tidak-ada/read`. |
| **`409`** | Conflict | Email duplikat saat `POST /auth/register`; **double-booking** slot waktu bersinggungan pada `POST /bookings`; **invalid state transition** (`approve`/`reject` pada booking `CONFIRMED`/`REJECTED`/`CANCELLED`, atau `cancel` pada booking `REJECTED`/`CANCELLED`). |
| **`422`** | Unprocessable Entity | Header `X-Sandbox-Id` tidak valid (termasuk pada `GET /health`); `GET /spaces` dengan `minCapacity=abc` atau `date=2027-99-99`; `POST /bookings` tanggal masa lalu, `endTime <= startTime`, `attendees < 1` atau `> capacity`, saldo wallet kurang, **4 skenario voucher gagal** (`EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`); `POST /bookings/:id/reject` dengan `reason` kosong/whitespace; `POST /auth/register` dengan password `< 8` karakter atau email invalid. |
