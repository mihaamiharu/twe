# M5 — Semantic Web UI (5 Pages)

> **Milestone:** `M5 — Semantic Web UI (5 Pages)`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-14 — Web UI: Halaman `/login` & `/register`
**Status:** `Done`

### User Story
Sebagai **MEMBER atau APPROVER**, saya ingin masuk atau mendaftar melalui halaman web berbahasa Indonesia kasual (*split-screen*) dengan form semantik agar dapat mengakses fitur booking/approval secara nyaman dan mudah diotomatisasi Playwright.

### Business Rules & Edge Cases
- Seluruh input menggunakan `<label htmlFor>` eksplisit: `Email`, `Password`, dan `Nama Lengkap` (khusus `/register`).
- Layout *split-screen* dua kolom pada `/login` & `/register` (menampilkan informasi 4 kota: Jakarta, Bandung, Yogyakarta, Surabaya) serta shell `Layout.tsx` v2.0.0 dengan `<header>` bersih (`TWE Space` tanpa `Labs`/`Sandbox:`/`API Docs`) dan `<footer>` (`role="contentinfo"`) berisi kota operasional, jam layanan, tautan `API Docs` (`/docs`), `OpenAPI` (`/openapi.json`), dan indikator `Sandbox: <id>`.
- Tersedia tombol toggle visibilitas password (`Tampilkan password` / `Sembunyikan password`) serta panel lipat **Lihat akun demo**.
- Pesan error autentikasi (`401`), email duplikat (`409`), atau validasi (`422`) tampil di elemen `role="alert"` beserta error inline per field.
- Redirect pasca-login berbasis role: `MEMBER` → `/spaces`, `APPROVER` → `/approvals`.
- Hanya JWT token yang disimpan di `localStorage` (profil & saldo user diambil ulang melalui `GET /auth/me`), sedangkan `X-Sandbox-Id` menghormati Playwright `extraHTTPHeaders` dan query `?sandbox=<id>` (`sessionStorage` saja).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** pengguna membuka `/login`
  - **When** mengisi `Email` (`member1@twe.test`), `Password` (`Password123!`), lalu klik tombol `Masuk`
  - **Then** browser berpindah ke `/spaces` dan header navigasi menampilkan pill saldo wallet, tombol lonceng `Notifikasi`, serta menu akun user (`Keluar` di dalam dropdown).
  - **Given** pengguna membuka `/register`
  - **When** mengisi `Nama Lengkap`, `Email` baru, `Password` (>= 8 karakter), lalu klik `Daftar`
  - **Then** akun terbuat dan browser berpindah ke `/spaces`.
- **Negative / Validation Cases:**
  - **When** pengguna login dengan password salah
  - **Then** elemen `role="alert"` tampil dengan pesan error Bahasa Indonesia dan URL tetap di `/login`.
  - **When** pengguna mendaftar dengan email yang sudah ada (`member1@twe.test`)
  - **Then** elemen `role="alert"` menampilkan pesan email sudah terdaftar.
- **Side Effects:**
  - Klik menu akun user lalu `Keluar` menghapus token sesi dari `localStorage` dan mengarahkan kembali ke `/login`.

### Contract Snapshot
- Route: `/login`, `/register`
- Locators: `getByLabel('Email')`, `getByLabel('Password', { exact: true })`, `getByLabel('Nama Lengkap')`, `getByRole('button', { name: 'Masuk' })`, `getByRole('button', { name: 'Daftar' })`, `getByRole('main').getByRole('link', { name: 'Daftar' })`, `getByRole('alert')`.

### QA Testing Notes
- Gunakan *scoping* `getByRole('main')` atau `getByRole('banner')` untuk tautan `Masuk` / `Daftar` karena link tersebut muncul baik di navbar maupun di panel form, seperti aplikasi produksi nyata.

### Completion Note
Implementasi v2.0.0 selesai pada `src/client/pages/LoginPage.tsx`, `RegisterPage.tsx`, dan `components/Layout.tsx`. Layout split-screen 2 kolom berbahasa Indonesia natural (4 kota), header bersih (`TWE Space`), footer editorial (`API Docs`, `OpenAPI`, `Sandbox: <id>`), toggle show/hide password, `<details>` `Lihat akun demo`, dropdown Account Menu (`Keluar`), serta form `noValidate` + `role="alert"` terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-15 — Web UI: Halaman `/spaces` & `/spaces/:id` (Katalog 12 Ruang, Paginasi, Filter, Detail Ruang & Booking Drawer)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin menyaring/mengurutkan/menavigasi katalog 12 ruang pada grid berpaginasi, meninjau detail ruang & slot ketersediaan di `/spaces/:id`, serta memesan lewat *slide-over booking drawer* dengan pratinjau voucher sebelum submit.

### Business Rules & Edge Cases
- Quick city chips (`Semua Kota`, `Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`) + form filter (`Kota`, `Kategori`, `Min. Kapasitas`, `Tanggal`, `Kata Kunci`, `Urutkan`) + chip toggle **`Fasilitas`** (`aria-pressed`) + tombol `Cari` dan `Reset`.
- Paginasi server-side (`limit: 6`): header menampilkan `Daftar Ruang ({total})` + `Menampilkan X–Y dari Z ruang`, serta `<nav aria-label="Paginasi daftar ruang">` (`Sebelumnya`, nomor halaman `aria-current="page"`, `Berikutnya`).
- Kartu ruang pada grid 3 kolom menampilkan foto ruang `.webp` (`SpaceThumbnail` dengan fallback gradient), `{floor} · {category}`, rating, alamat, kapasitas (`Maks. X orang`), fasilitas, tarif/jam, slot terisi (`Sudah terisi:`), tautan **`Lihat Detail`** (`/spaces/:id`), dan tombol **`Pesan Ruang`** (tanpa `aria-label` sintetis pada `<article>`).
- Halaman detail **`/spaces/:id` (`SpaceDetailPage`)**: `<nav aria-label="Breadcrumb">`, hero foto ruang, metadata lengkap + kebijakan pembatalan, **`Cek Ketersediaan Slot`** (`GET /spaces/:id?date=...`) + tombol `Cek Besok` + grid slot `Tersedia`/`Terisi`, serta sticky **`Pesan Ruang`** yang membuka `BookingDrawer` bersama (dan otomatis me-refresh slot pasca booking); mengembalikan `Ruang tidak ditemukan` bila `404`.
- **Slide-Over Booking Drawer (`BookingDrawer.tsx` → `role="dialog"`):** memuat `Tanggal`, `Jam Mulai`, `Jam Selesai`, quick chips durasi (`1–4 Jam`), `Jumlah Peserta`, **`Keperluan Meeting`** (`id="booking-purpose"`), `Kode Voucher` + tombol **`Terapkan`** (`POST /vouchers/preview` → inline `role="alert"` bila invalid atau banner hijau diskon + `Hapus` + evaluasi dinamis peringatan `PENDING_APPROVAL` berdasarkan total efektif), dan tombol `Buat Booking`.
- Receipt sukses (`201`): judul `Booking Berhasil!`, `role="status"` (`CONFIRMED` / `PENDING_APPROVAL`), **`Kode Booking`** (`BK-...`), **`Keperluan`** (bila diisi), `Total Bayar`, tombol `Lihat Booking Saya` & `Tutup`.
- Handling error & empty state via `page.route()`:
  - `GET /spaces` status `500` → tampilkan `role="alert"` (`Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.`) + tombol `Coba Lagi`.
  - `GET /spaces` dengan `{ items: [] }` → tampilkan `role="status"` (`Belum ada ruang yang cocok dengan filter ini.`) + tombol `Reset Filter`.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` login di `/spaces`
  - **When** menavigasi paginasi (`Menampilkan 1–6 dari 12 ruang` → halaman 2), memfilter `Surabaya` / `Fasilitas`, atau membuka `Lihat Detail` ke `/spaces/space-jkt-merdeka`, memeriksa `Cek Ketersediaan Slot`, membuka drawer `Pesan Ruang`, mengisi `Keperluan Meeting`, menekan `Terapkan` pada `HEMAT20`, dan klik `Buat Booking`
  - **Then** pratinjau diskon tampil akurat tanpa mengurangi kuota/saldo, booking terbuat dengan `bookingCode` (`BK-...`) & `purpose` di receipt, slot detail page ter-refresh, dan saldo di header terbarui.
- **Negative / Validation Cases:**
  - **Given** `page.route()` mengembalikan HTTP `500` untuk request JSON `GET /spaces`
  - **When** halaman `/spaces` memuat daftar ruang
  - **Then** elemen `role="alert"` menampilkan pesan error ramah tanpa crash halaman.
  - **When** pengguna menekan `Terapkan` dengan `EXPIRED10` atau mengirim slot yang bentrok (`409`)
  - **Then** elemen `role="alert"` di dalam drawer menampilkan pesan error spesifik dari API.
- **Side Effects:**
  - Booking baru langsung terlihat pada `/bookings`, `Riwayat Saldo`, maupun Header Notification Bell popover.

### Contract Snapshot
- Route: `/spaces`, `/spaces/:id`
- Locators: `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' }).getByRole('link', { name: 'Lihat Detail' })`, `page.getByRole('navigation', { name: 'Paginasi daftar ruang' })`, `page.getByLabel('Cek Ketersediaan Slot')`, `const drawer = page.getByRole('dialog')`, `drawer.getByLabel('Keperluan Meeting')`, `drawer.getByLabel('Kode Voucher')`, `drawer.getByRole('button', { name: 'Terapkan' })`, `drawer.getByRole('button', { name: 'Buat Booking' })`.

### QA Testing Notes
- Uji `page.route()` untuk skenario Sesi 6 (error `500` dan list kosong `{ items: [] }`), paginasi halaman 1–2, filter `Surabaya` / `Fasilitas`, navigasi `/spaces/:id`, serta pratinjau voucher `Terapkan` (`HEMAT20` & `EXPIRED10`).

### Completion Note
Implementasi v2.0.0 selesai pada `src/client/pages/SpacesPage.tsx`, `SpaceDetailPage.tsx`, `components/BookingDrawer.tsx`, `components/SpaceThumbnail.tsx`, dan `components/Modal.tsx`. Paginasi 6/12 ruang, 5 chip kota, `Kategori`, `Urutkan`, chip `Fasilitas`, foto `.webp`, halaman `/spaces/:id` (breadcrumb + `Cek Ketersediaan Slot`), shared `BookingDrawer` (`Keperluan Meeting`, `Terapkan` voucher preview, receipt `bookingCode`/`purpose`), dan `page.route()` 500/empty state terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-16 — Web UI: Halaman `/bookings` (Booking Saya, Status Tabs, Detail Modal, Cancel Modal, Notifikasi & Riwayat Saldo)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin melihat ringkasan KPI wallet & booking, menyaring riwayat dengan tab status, melihat modal `Detail` booking, membatalkan booking via modal konfirmasi, membaca notifikasi, serta memantau ledger mutasi `Riwayat Saldo`.

### Business Rules & Edge Cases
- KPI Summary Strip menampilkan `Saldo Wallet`, `Booking Aktif`, dan `Menunggu Approval`.
- Status Filter Tabs (`role="tablist"`): `Semua`, `Menunggu Approval` (`PENDING_APPROVAL`), `Terkonfirmasi` (`CONFIRMED`), `Ditolak` (`REJECTED`), `Dibatalkan` (`CANCELLED`).
- Kartu booking (`<article>`) menampilkan pill **`bookingCode`** (`BK-...`), **`Keperluan: ...`** (bila ada), badge status persis, rincian subtotal/diskon/`Total Bayar`, `Alasan penolakan: <reason>` bila `REJECTED`, tombol **`Detail`** (membuka modal `Detail Booking`), dan tombol **`Batalkan`** untuk booking aktif (`PENDING_APPROVAL`/`CONFIRMED`).
- Klik `Batalkan` membuka **Cancel Confirmation Modal** (`role="dialog"`, judul `Batalkan booking ini?`) dengan tombol `Kembali` dan `Ya, Batalkan`; konfirmasi memunculkan floating toast `role="status"` (`Booking dibatalkan...`).
- Panel notifikasi menampilkan counter `{unreadCount} belum dibaca` dan tombol `Tandai dibaca` (tersinkronisasi dengan Header Notification Bell popover).
- Bagian **`Riwayat Saldo`** (`<section aria-label="Riwayat Saldo">`) menampilkan mutasi dari `GET /wallet/transactions` (`Saldo Awal`, `Pembayaran Booking`, `Refund Pembatalan`, `Refund Penolakan`) beserta nominal bertanda dan `Saldo: Rp ...` (`balanceAfter`).

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` memiliki 1 booking `CONFIRMED` dan 1 notifikasi belum dibaca
  - **When** `member1` membuka `/bookings`, klik `Batalkan` pada kartu booking, lalu klik `Ya, Batalkan` pada modal konfirmasi
  - **Then** status booking berubah menjadi `CANCELLED`, saldo wallet bertambah kembali sesuai refund, dan toast `role="status"` tampil.
  - **When** `member1` klik `Tandai dibaca` pada notifikasi
  - **Then** counter `belum dibaca` berkurang 1 dan tombol `Tandai dibaca` pada item tersebut menghilang.
- **Negative / Validation Cases:**
  - **Given** user belum login
  - **When** membuka `/bookings`
  - **Then** diarahkan ke `/login`.
  - **Given** belum ada booking sama sekali
  - **When** membuka `/bookings`
  - **Then** tampil empty state `Belum ada booking.` (`<p>` tanpa `role="status"`).
- **Side Effects:**
  - Data yang di-seed melalui API pada `X-Sandbox-Id` yang sama langsung terlihat saat membuka `/bookings` maupun Header Bell popover.

### Contract Snapshot
- Route: `/bookings`
- Locators: `page.getByRole('tab', { name: /Dibatalkan/i })`, `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' })`, `getByRole('button', { name: 'Detail' })`, `getByRole('button', { name: 'Batalkan' })`, `page.getByRole('dialog', { name: 'Detail Booking' })`, `page.getByRole('dialog', { name: 'Batalkan booking ini?' }).getByRole('button', { name: 'Ya, Batalkan' })`, `page.getByRole('button', { name: 'Tandai dibaca' })`, `page.getByRole('region', { name: 'Riwayat Saldo' })`.

### QA Testing Notes
- Gunakan *scoping* `bookingCard.getByText('REJECTED', { exact: true })` saat memeriksa badge status kartu di UI, serta verifikasi mutasi `Pembayaran Booking`, `Refund Pembatalan`, dan `Refund Penolakan` di region `Riwayat Saldo`.

### Completion Note
Implementasi v2.0.0 selesai pada `src/client/pages/BookingsPage.tsx` dan `components/Layout.tsx`. KPI strip, tab status natural, pill `bookingCode`, `Keperluan`, modal `Detail Booking`, cancel confirmation modal (`Batalkan booking ini?`), panel `Riwayat Saldo` (`GET /wallet/transactions`), toast feedback `role="status"`, serta sinkronisasi panel notifikasi dengan Header Bell popover terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-17 — Web UI: Halaman `/approvals` (Dashboard Approver, Search Bar, Data Table, Detail & Reject Modal)
**Status:** `Done`

### User Story
Sebagai **APPROVER**, saya ingin mencari pengajuan booking lewat search bar, meninjau detail & antrean `PENDING_APPROVAL` beserta riwayat keputusan dalam tabel yang rapi, lalu melakukan `Approve` atau `Reject` melalui modal alasan penolakan pada halaman `/approvals`.

### Business Rules & Edge Cases
- Halaman ini khusus user ber-role `APPROVER`. Jika `MEMBER` membuka `/approvals`, tampilkan pesan `role="alert"` (`Akses ditolak. Halaman ini khusus untuk Approver.`) dan tautan `Kembali ke Daftar Ruang`.
- KPI Summary Strip menampilkan `Perlu Persetujuan`, `Total Nominal Antrean`, dan `Sudah Diproses`.
- Search bar **`Cari Pengajuan`** (`id="approval-search"`, tombol **`Cari`** & **`Reset`**) memanggil `GET /bookings?q=...` untuk mencari kode booking, ruang, pemesan, atau keperluan.
- Tabs (`role="tablist"`): `Perlu Persetujuan` (`PENDING_APPROVAL`) dan `Riwayat` (`CONFIRMED` & `REJECTED`).
- Antrean ditampilkan dalam `<table>` (`Pemesan` memuat pill `bookingCode`, `Ruang & Jadwal` memuat `Keperluan: ...`, `Total`, `Status`, `Aksi`) dengan tombol `Approve`, `Reject`, dan `Detail` per baris (`Riwayat` menampilkan `Detail`).
- Klik **`Detail`** membuka modal **`Detail Pengajuan Booking`** (`role="dialog"`).
- Klik `Reject` membuka **Reject Modal (`role="dialog"`)** berjudul `Tolak Booking` berisi ringkasan `Kode Booking`, input `<textarea>` ber-`<label>` `Alasan penolakan`, tombol `Batal`, dan `Tolak Booking`.
- Jika `Tolak Booking` diklik saat alasan kosong/spasi saja → tampilkan `<div role="alert">Alasan penolakan wajib diisi.</div>` di dalam modal tanpa memanggil API.

### Acceptance Criteria (Given / When / Then)
- **Happy Path (Approve):**
  - **Given** ada booking `PENDING_APPROVAL` yang di-seed via API pada sandbox yang sama dan `approver` login di `/approvals`
  - **When** `approver` mencari baris target di tabel dan klik `Approve`
  - **Then** toast sukses `role="status"` tampil (`Booking disetujui (CONFIRMED).`), baris pindah dari antrean `Perlu Persetujuan` ke tab `Riwayat`, dan status di API menjadi `CONFIRMED`.
- **Happy Path (Reject):**
  - **Given** ada booking `PENDING_APPROVAL` di tabel `/approvals`
  - **When** `approver` klik `Reject`, mengisi `Alasan penolakan` pada modal, dan klik `Tolak Booking`
  - **Then** modal tertutup, toast `role="status"` tampil (`REJECTED`), status di API menjadi `REJECTED`, serta saldo & kuota voucher member kembali.
- **Negative / Validation Cases:**
  - **When** `approver` klik `Reject` lalu langsung klik `Tolak Booking` tanpa mengisi alasan
  - **Then** `dialog.getByRole('alert')` menampilkan `Alasan penolakan wajib diisi.` dan booking tetap `PENDING_APPROVAL`.
  - **When** `member1` membuka `/approvals`
  - **Then** tampil `role="alert"` penolakan akses.
- **Side Effects:**
  - Notifikasi baru otomatis tersedia di akun `MEMBER` pemilik booking setelah `Approve` atau `Reject`.

### Contract Snapshot
- Route: `/approvals`
- Locators: `page.getByLabel('Cari Pengajuan')`, `page.getByRole('button', { name: 'Cari', exact: true })`, `page.getByRole('button', { name: 'Reset', exact: true })`, `page.getByRole('row').filter({ hasText: 'Auditorium Sudirman' }).filter({ hasText: 'Budi Santoso' })`, `row.getByRole('button', { name: 'Approve' })`, `row.getByRole('button', { name: 'Reject' })`, `row.getByRole('button', { name: 'Detail' })`, `const dialog = page.getByRole('dialog')`, `dialog.getByLabel('Alasan penolakan')`, `dialog.getByRole('button', { name: 'Tolak Booking' })`, `page.getByRole('tab', { name: /Riwayat/i })`.

### QA Testing Notes
- Halaman kunci untuk Hybrid E2E Flow Sesi 5 (`memberApi` seed → Chromium `/approvals` search/inspect/Approve/Reject via table row & modal → verify via UI & API).

### Completion Note
Implementasi v2.0.0 selesai pada `src/client/pages/ApprovalsPage.tsx`. KPI summary strip, search bar `Cari Pengajuan` (`GET /bookings?q=...`), pill `bookingCode` & `Keperluan` di tabel, tabs `Perlu Persetujuan` / `Riwayat`, modal `Detail Pengajuan Booking`, aksi `Approve` + toast `role="status"`, serta **Reject Modal (`Tolak Booking`)** dengan validasi alasan wajib (`dialog.getByRole('alert')`) terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts` dan `starter-playwright/tests/web/hybrid-approval.spec.ts`.
