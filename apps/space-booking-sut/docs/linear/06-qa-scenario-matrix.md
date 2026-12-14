# 06 — QA Scenario Matrix (API + Web E2E)

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> **Cakupan Aplikasi:** v2.0.0 (`https://labs.testingwithekki.com`)  
> **Target Program:** Ngulik Playwright Batch 1 (8 Sesi API + Web Hybrid Automation)

---

## 1. Ringkasan Total Skenario QA (`78 Skenario`)

Berdasarkan fitur yang aktif di **v2.0.0**, seluruh test case terbagi menjadi **46 skenario Web & Hybrid E2E** dan **32 skenario Pure API** (**total 78 skenario end-to-end & API contract**):

| Kategori Test | Jumlah Skenario | Sudah Diotomatisasi (Baseline Repo) | Latihan / Ekspansi Peserta |
| :--- | :---: | :--- | :--- |
| **Web & Hybrid E2E (Chromium / API+Web)** | **46** | **7 test** di `tests/e2e/hybrid-smoke.spec.ts` + **1 test** di `starter-playwright/tests/web/` | 38 skenario lanjutan (validasi negative drawer, paginasi edge, cross-user UI isolation, detail modal, F5 persistence) |
| **Pure API (Contract, RBAC/IDOR, Rollback, Parallel)** | **32** | **21 test (473 `expect()`)** di `tests/api.test.ts` & `tests/sandbox-parallel.test.ts` + **7 test** di `starter-playwright/tests/api/` | Latihan Sesi 1–2 & Sesi 6 oleh peserta memakai Playwright `APIRequestContext` |
| **Total Cakupan SUT v2.0.0** | **78** | — | — |

---

## 2. Daftar Skenario Web & Hybrid E2E (`46 Skenario`)

### A. Auth, Session & RBAC (`7 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-01` | Register akun Member baru valid | `P0` | Sesi 3 | Redirect `/spaces`, wallet pill tampil `Rp 1.000.000`, entri `Saldo Awal` muncul di `/bookings` |
| `E2E-02` | Register payload invalid (`422`) & duplikat email (`409`) | `P1` | Sesi 3 | Error tampil di `role="alert"` + pesan inline per field tanpa pindah halaman |
| `E2E-03` | Login `MEMBER` valid (`member1@twe.test`) | `P0` | Sesi 3 | Redirect `/spaces`, navbar menampilkan `Booking Saya`, wallet pill, bell, dan avatar menu |
| `E2E-04` | Login `APPROVER` valid (`approver@twe.test`) | `P0` | Sesi 5 | Redirect `/approvals`, navbar menampilkan `Approval`, tanpa wallet pill |
| `E2E-05` | Login gagal (`401`) & toggle show/hide password | `P1` | Sesi 3 | Input type berubah `password` ↔ `text`; error kredensial tampil di `role="alert"` |
| `E2E-06` | Route guard guest & `MEMBER` akses `/approvals` | `P0` | Sesi 5 | Guest redirect ke `/login`; `MEMBER` di `/approvals` melihat `Akses ditolak` (`role="alert"`) + tautan kembali |
| `E2E-07` | Logout melalui Account Menu dropdown | `P0` | Sesi 3 | Klik avatar → `Keluar` menghapus JWT, redirect ke `/login`, akses halaman terproteksi kembali ke `/login` |

### B. Katalog 12 Ruang, Paginasi, Sorting, Multi-Filter & Resilience Mocking (`11 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-08` | Initial load katalog 12 ruang & render WebP foto asli | `P0` | Sesi 3 | Menampilkan 6 ruang pertama (`Menampilkan 1–6 dari 12 ruang`), `.webp` termuat (`naturalWidth > 0`), floor & rating tampil |
| `E2E-09` | Struktur SaaS `<header>` bersih vs `<footer>` | `P1` | Sesi 3 | `<header>` tanpa badge `Labs`, tanpa `Sandbox:`, tanpa `API Docs`; `<footer>` memuat `API Docs`, `OpenAPI`, kota, jam layanan, & `Sandbox:` |
| `E2E-10` | Paginasi server-side (`/spaces` page 1 ↔ page 2) | `P0` | Sesi 4 | Klik `Berikutnya` di `<nav aria-label="Paginasi daftar ruang">` memuat halaman 2 (`7–12 dari 12`), `Sebelumnya` kembali ke `1–6` |
| `E2E-11` | Quick city filter chips (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`, `Semua Kota`) | `P0` | Sesi 3 | Daftar ruang terfilter otomatis ke kota terpilih dan badge jumlah ruang diperbarui |
| `E2E-12` | Filter kombinasi form (`Kota` + `Kategori` + `Min. Kapasitas` + `Kata Kunci`) + `Reset` | `P1` | Sesi 4 | Klik `Cari` menyaring ruang akurat; klik `Reset` mengembalikan seluruh 12 ruang |
| `E2E-13` | Toggle multi-filter chips `Fasilitas` (`Whiteboard` + `Smart TV`) | `P1` | Sesi 4 | Hanya ruang yang memiliki **semua** fasilitas terpilih yang ditampilkan |
| `E2E-14` | Sorting dropdown `Urutkan` (`Harga Terendah`, `Harga Tertinggi`, `Kapasitas Terbesar`, `Rating Tertinggi`) | `P1` | Sesi 4 | `Harga Terendah` menempatkan `Pod Malioboro` (`Rp 80.000`) di urutan pertama |
| `E2E-15` | Filter `Tanggal` menampilkan slot terisi pada kartu ruang | `P1` | Sesi 5 | Muncul badge `Slot · YYYY-MM-DD` dan daftar jam `Sudah terisi: HH:MM–HH:MM` pada ruang berjadwal aktif |
| `E2E-16` | Empty state pencarian & recovery tombol `Reset Filter` | `P1` | Sesi 6 | Filter tanpa kecocokan menampilkan `role="status"` (`Belum ada ruang yang cocok...`) dan `Reset Filter` memulihkan katalog |
| `E2E-17` | Mocking `page.route()` HTTP `500` pada `GET /spaces` & recovery `Coba Lagi` | `P0` | Sesi 6 | UI menampilkan pesan error ramah di `role="alert"` tanpa crash; unroute + klik `Coba Lagi` memuat ruang kembali |
| `E2E-18` | Mocking `page.route()` response list kosong (`items: [], total: 0`) | `P1` | Sesi 6 | UI menampilkan empty state aman di `role="status"` dengan tombol `Reset Filter` |

### C. Halaman Detail Ruang `/spaces/:id` (`4 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-19` | Navigasi `Lihat Detail` dari kartu ke `/spaces/:id` | `P0` | Sesi 4 | Breadcrumb `Daftar Ruang → {Nama}`, hero foto WebP, deskripsi, jam operasional, fasilitas, & kebijakan pembatalan tampil lengkap |
| `E2E-20` | Navigasi langsung / reload URL `/spaces/:id` di browser | `P1` | Sesi 4 | Server mengembalikan SPA HTML (`200 text/html`) via content negotiation tanpa halaman error |
| `E2E-21` | Cek Ketersediaan Slot per tanggal pada `/spaces/:id` | `P1` | Sesi 5 | Mengubah input tanggal memanggil `GET /spaces/:id?date=...` dan menampilkan slot terisi atau status semua slot kosong |
| `E2E-22` | Akses ID ruang fiktif `/spaces/space-tidak-ada` (`404`) | `P2` | Sesi 6 | UI menampilkan state `Ruang tidak ditemukan` dan tautan kembali ke daftar ruang |

### D. Booking Drawer, Live Voucher Preview (`Terapkan`), Purpose & Double-Booking (`10 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-23` | Guest mencoba submit booking di drawer | `P1` | Sesi 5 | Notice amber ajakan masuk tampil dan submit memunculkan `role="alert"` autentikasi |
| `E2E-24` | `APPROVER` mencoba submit booking lewat UI | `P1` | Sesi 5 | Submit ditolak `403` dengan pesan error RBAC pada `role="alert"` di drawer |
| `E2E-25` | Booking `< Rp 500.000` dengan duration chip & `Keperluan Meeting` | `P0` | Sesi 4 | Langsung `CONFIRMED`, receipt tampil `bookingCode` (`BK-...`) & `purpose`, saldo wallet berkurang |
| `E2E-26` | Booking tepat / di atas batas `>= Rp 500.000` (misal `Boardroom Braga` Rp 500.000) | `P0` | Sesi 5 | Banner `PENDING_APPROVAL` tampil sebelum submit dan receipt berstatus `PENDING_APPROVAL` |
| `E2E-27` | Live Voucher Preview `Terapkan` (`HEMAT20`) menurunkan total ke `< Rp 500.000` | `P0` | Sesi 6 | `Ruang Merdeka` 4 jam (`Rp 600.000` → `-Rp 120.000` → `Rp 480.000`): warning approval hilang dan booking langsung `CONFIRMED` |
| `E2E-28` | Live Voucher Preview error inline (`EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`) + `Hapus` | `P1` | Sesi 6 | `Terapkan` menampilkan `role="alert"` alasan penolakan voucher; tombol `Hapus` membersihkan voucher terpasang |
| `E2E-29` | Perubahan jam / teks voucher otomatis membatalkan pratinjau stale | `P2` | Sesi 6 | Mengubah `Jam Selesai` atau mengetik ulang `Kode Voucher` menghapus status terpasang agar harga tidak menipu |
| `E2E-30` | Submit langsung tanpa klik `Terapkan` (DDT negative via UI) | `P1` | Sesi 6 | Payload `voucherCode` tetap dikirim ke `POST /bookings`; voucher gagal memunculkan `role="alert"` di drawer |
| `E2E-31` | Validasi input booking (`date` lampau, jam terbalik, `attendees > capacity`, saldo kurang) | `P1` | Sesi 4 | Pesan validasi `422` tampil di `role="alert"` dan drawer tetap terbuka untuk perbaikan input |
| `E2E-32` | Double-booking (`409`) vs jadwal *back-to-back* (`201`) lewat UI | `P0` | Sesi 5 | Slot bersinggungan menampilkan alert konflik jadwal; slot bersambung langsung (`09:00–11:00` & `11:00–13:00`) berhasil dibuat |

### E. Booking Saya, Detail Modal, Cancel Rollback, Notifikasi & Wallet Ledger (`8 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-33` | KPI strip & 5 status filter tabs pada `/bookings` | `P0` | Sesi 5 | Angka KPI (`Saldo Wallet`, `Booking Aktif`, `Menunggu Approval`) & tab filter (`Semua`, `Menunggu Approval`, `Terkonfirmasi`, `Ditolak`, `Dibatalkan`) akurat |
| `E2E-34` | Modal `Detail` booking di `/bookings` | `P1` | Sesi 5 | Klik `Detail` membuka dialog rincian lengkap (`bookingCode`, `purpose`, subtotal/diskon/total, timestamp, `rejectionReason`) |
| `E2E-35` | Cancel Confirmation Modal (`Kembali` vs `Ya, Batalkan`) + rollback penuh | `P0` | Sesi 5 | Klik `Kembali` membatalkan niat hapus; `Ya, Batalkan` mengubah status jadi `CANCELLED` + mengembalikan saldo & kuota voucher |
| `E2E-36` | Header Notification Bell popover (`Tandai dibaca` & `Lihat semua`) | `P0` | Sesi 5 | Counter badge unread turun saat `Tandai dibaca` diklik; `Lihat semua` mengarahkan ke `/bookings` |
| `E2E-37` | Panel notifikasi di `/bookings` menandai pesan belum dibaca | `P1` | Sesi 4 | Status `Baru` berubah menjadi `Sudah dibaca` dan badge header ikut turun |
| `E2E-38` | Verifikasi ledger `Riwayat Saldo` setelah transaksi beruntun | `P0` | Sesi 5 | Menampilkan `Saldo Awal`, `Pembayaran Booking` (`-Rp`), dan `Refund Pembatalan` (`+Rp`) dengan `Saldo:` konsisten |
| `E2E-39` | Isolasi akun lintas `MEMBER` di Web UI | `P1` | Sesi 5 | Login `member2@twe.test` di sandbox sama tidak melihat kartu booking, notifikasi, maupun mutasi saldo milik `member1@twe.test` |
| `E2E-40` | Persistensi session & sandbox saat refresh browser (`F5`) | `P1` | Sesi 4 | Token JWT (`localStorage`) dan query `?sandbox=<id>` (`sessionStorage`) tetap sinkron sesudah reload |

### F. Dashboard Approver, Search, Detail Modal & Parallel Multi-Role (`6 Skenario`)
| ID | Judul Skenario | Prioritas | Sesi | Expected Result |
| :--- | :--- | :---: | :---: | :--- |
| `E2E-41` | Hybrid API + Web `Approve` (`memberApi` seed → Chromium `/approvals` → verifikasi Member) | `P0` | Sesi 5 | Baris berpindah dari `Perlu Persetujuan` ke `Riwayat`; status jadi `CONFIRMED` & notifikasi masuk ke Member |
| `E2E-42` | Hybrid API + Web `Reject` (validasi kosong → alasan valid → rollback saldo/voucher/slot + ledger) | `P0` | Sesi 5 | Modal menolak submit kosong di `dialog.getByRole('alert')`; submit ber-alasan menandai `REJECTED`, refund saldo & kuota voucher, catat `Refund Penolakan`, slot kosong lagi |
| `E2E-43` | Search bar `Cari Pengajuan` di `/approvals` + `Reset` | `P0` | Sesi 5 | Mencari berdasarkan `bookingCode`, `purpose`, atau nama pemesan memanggil `GET /bookings?q=...` dan menyaring tabel |
| `E2E-44` | Modal `Detail` pada tabel `/approvals` | `P1` | Sesi 5 | Klik `Detail` di baris tabel membuka `Detail Pengajuan Booking` lengkap dengan keperluan & rincian harga |
| `E2E-45` | Mocking `page.route()` HTTP `500` pada `POST /bookings` | `P2` | Sesi 6 | Pesan error server ramah tampil di `role="alert"` dan data form drawer tidak hilang |
| `E2E-46` | Eksekusi paralel 2 worker dengan `X-Sandbox-Id` terpisah pada slot jadwal sama | `P0` | Sesi 7 | Kedua worker (`w-0`, `w-1`) menyelesaikan booking + approval di slot identik secara bersamaan tanpa race `409` |

---

## 3. Daftar Skenario Pure API (`32 Skenario`)

### A. System, OpenAPI, Content Negotiation & Static WebP Security (`6 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-01` | Health check server | `GET /health` | Sesi 1 | `200` `{ "status": "ok" }` tanpa auth |
| `API-02` | OpenAPI 3.0.3 & Swagger UI | `GET /openapi.json`, `GET /docs` | Sesi 1 | `200` JSON `openapi: "3.0.3"` (`info.version: "2.0.0"`) & `200 text/html` Swagger UI |
| `API-03` | Content negotiation HTML vs JSON | `GET /spaces`, `/spaces/:id`, `/bookings` | Sesi 1 | `Accept: application/json` → JSON `200`/`401`; `Accept: text/html` → SPA HTML `200` |
| `API-04` | Penyajian foto ruang statis WebP | `GET /images/spaces/space-jkt-merdeka.webp` | Sesi 1 | `200` dengan `Content-Type: image/webp` dan header biner `RIFF...WEBP` valid |
| `API-05` | Proteksi *path traversal* aset statis | `GET /images/..%2f..`, `/assets/..` | Sesi 2 | `404` JSON, tidak bisa membaca file di luar direktori aset |
| `API-06` | Endpoint tidak dikenal & JSON malformed | `GET /tidak-ada`, `POST /auth/login` rusak | Sesi 2 | `404` JSON `{ message }` & `422` `{ message: "Format JSON tidak valid." }` |

### B. Sandbox Isolation, Reset & TTL Cleanup (`4 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-07` | Reset deterministik `<100ms` per sandbox | `POST /testing/reset` | Sesi 1 | `200 { sandboxId, reset: true }` `<100ms`, wallet `1.000.000`, kuota voucher, & `INITIAL_CREDIT` terpulihkan |
| `API-08` | Validasi format header `X-Sandbox-Id` | Semua endpoint + `X-Sandbox-Id` invalid | Sesi 2 | Spasi / `/` / `..` / `>64` karakter ditolak `422` |
| `API-09` | Isolasi konkuren `sb-1` vs `sb-2` paralel | `Promise.all` reset + booking identik | Sesi 7 | Keduanya `201`; reset `sb-1` tidak memengaruhi booking/saldo/ledger milik `sb-2` |
| `API-10` | Pembersihan periodik sandbox kedaluwarsa | `pruneStaleSandboxes(db, 24)` | Ops/Unit | Menghapus sandbox `>24 jam` (termasuk `wallet_transactions`) sambil menjaga `default` & sandbox aktif |

### C. Auth, Register Concurrency, JWT & Cross-Sandbox Token (`5 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-11` | Registrasi Member baru & ledger kredit awal | `POST /auth/register` | Sesi 2 | `201`, role dipaksa `MEMBER`, `walletBalance: 1000000`, entri `INITIAL_CREDIT` tercatat |
| `API-12` | Duplikat email (`409`), validasi (`422`), & race kondisi paralel | `POST /auth/register` | Sesi 2 | Email duplikat `409`; payload invalid `422`; dua register paralel email sama menghasilkan `[201, 409]` tanpa `500` |
| `API-13` | Login valid & kredensial salah | `POST /auth/login` | Sesi 2 | Valid → `200 { token, user }`; password/email salah → `401` |
| `API-14` | Proteksi token Bearer pada endpoint privat | `GET /auth/me` | Sesi 2 | Tanpa header / format salah / JWT invalid → `401`; valid → `200` dengan `walletBalance` terkini |
| `API-15` | Isolasi token JWT lintas sandbox | `GET /auth/me` + token `sb-a` di `sb-b` | Sesi 2 | Ditolak `401` walaupun signature JWT valid karena `payload.sandboxId !== requestSandboxId` |

### D. Spaces Catalog Filters, Sort, Pagination & Detail `?date=` (`6 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-16` | List katalog tanpa paginasi (kompatibilitas penuh) | `GET /spaces` | Sesi 1 | `200` berisi seluruh 12 ruang di 4 kota + `{ items, total: 12, page: 1, limit: 12, totalPages: 1 }` |
| `API-17` | Filter `city`, `category`, `minCapacity`, & `q` | `GET /spaces?city=...&minCapacity=...` | Sesi 1 | Hanya mengembalikan ruang sesuai seluruh filter aktif |
| `API-18` | Filter multi-`facility` (comma-separated & berulang) | `GET /spaces?facility=Whiteboard,Smart+TV` | Sesi 2 | Baik format koma maupun query param berulang menghasilkan ruang yang memiliki seluruh fasilitas diminta |
| `API-19` | Sorting & paginasi (`sort`, `page`, `limit`) | `GET /spaces?sort=price_asc&page=2&limit=6` | Sesi 2 | Urutan akurat (`featured`, `price_asc`, `price_desc`, `capacity_desc`, `rating_desc`) dan slice `page/limit` tepat |
| `API-20` | Validasi query filter invalid | `GET /spaces` (`sort`, `page`, `limit`, `date`, `minCapacity` salah) | Sesi 2 | Semuanya ditolak `422` dengan `{ message, errors }` terstruktur |
| `API-21` | Detail ruang + cek slot per tanggal | `GET /spaces/:id?date=YYYY-MM-DD` | Sesi 1 | `200` lengkap dengan metadata & `bookedSlots` (`422` bila tanggal salah; `404` bila ID tidak ada) |

### E. Voucher Preview (`POST /vouchers/preview`) & 5-Voucher DDT (`4 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-22` | Guard & validasi endpoint preview voucher | `POST /vouchers/preview` | Sesi 6 | Guest → `401`; space tidak ada → `404`; `endTime <= startTime` atau kode kosong → `422` |
| `API-23` | Preview `HEMAT20` bersifat non-mutating | `POST /vouchers/preview` | Sesi 6 | `200 { valid: true, subtotal, discount, totalAmount, requiresApproval }` dan kuota voucher/saldo **tidak berkurang** |
| `API-24` | Data-Driven Testing 5 skenario voucher | `HEMAT20`, `EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA` | Sesi 6 | `HEMAT20` sukses; keempat skenario negatif ditolak `422` baik di `/vouchers/preview` maupun `/bookings` |
| `API-25` | Normalisasi spasi & huruf kecil kode voucher | `voucherCode: "  hemat20  "` | Sesi 6 | Di-trim & di-uppercase otomatis menjadi `HEMAT20` di preview maupun booking |

### F. Bookings, Double-Booking `409`, IDOR `403`, Rollback, Ledger & Notifications (`7 Skenario`)
| ID | Judul Skenario | Endpoint / Target | Sesi | Expected Status & Assertion |
| :--- | :--- | :--- | :---: | :--- |
| `API-26` | Pembuatan booking, threshold `500.000`, `bookingCode`, & `purpose` | `POST /bookings` | Sesi 2 | `< 500.000` → `CONFIRMED`; `>= 500.000` → `PENDING_APPROVAL`; generate `BK-...`; `purpose > 200` char → `422` |
| `API-27` | Negative & conflict matrix booking | `POST /bookings` | Sesi 2 | `APPROVER` → `403`; space hilang → `404`; waktu/kapasitas/saldo salah → `422`; bentrok slot → `409` vs *back-to-back* → `201` |
| `API-28` | RBAC, search `?q=`, & proteksi IDOR | `GET /bookings`, `GET /bookings/:id` | Sesi 2 | `member2` buka milik `member1` → `403`; `?q=` mencari `bookingCode`/`purpose`/`spaceName` tanpa membocorkan milik user lain |
| `API-29` | Pembatalan booking + rollback atomik | `POST /bookings/:id/cancel` | Sesi 2 | Owner → `200 CANCELLED` + saldo & voucher kembali; non-owner/`APPROVER` → `403`; status `CANCELLED`/`REJECTED` → `409` |
| `API-30` | Approval & Reject state machine + rollback | `POST /bookings/:id/approve`, `/reject` | Sesi 2 | `MEMBER` → `403`; non-`PENDING_APPROVAL` → `409`; alasan kosong → `422`; reject mengembalikan saldo, kuota voucher, & slot jadwal |
| `API-31` | Riwayat mutasi saldo wallet | `GET /wallet/transactions` | Sesi 2 | `401` guest; urutan kronologis `INITIAL_CREDIT`, `BOOKING_DEBIT`, `BOOKING_REFUND_CANCEL`, `BOOKING_REFUND_REJECT`, & akurasi `balanceAfter` |
| `API-32` | In-app notifications & IDOR read | `GET /notifications`, `PATCH /notifications/:id/read` | Sesi 2 | `401` guest; `unreadCount` turun saat dibaca; menandai notifikasi milik user lain → `403`; ID tidak ada → `404` |
