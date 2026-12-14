# 04 — Web UI Spec & Accessibility/Locator Guide

> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`  
> **Bahasa UI:** Bahasa Indonesia kasual & natural  
> **Standar Locator:** Semantic HTML produksi (`getByRole`, `getByLabel`, `getByText`) dengan *scoping* realistis (`.filter({ hasText })`, `getByRole('row')`, `getByRole('dialog')`, `getByRole('tab')`) — **tanpa XPath/CSS rapuh dan tanpa `waitForTimeout`**

---

## 1. Prinsip Desain & Standar Aksesibilitas

1. **Label Eksplisit:** Setiap input (`<input>`, `<select>`, `<textarea>`) terhubung ke `<label htmlFor="...">` yang ringkas dalam Bahasa Indonesia.
2. **Feedback Terstruktur:**
   - Error form atau kegagalan API ditampilkan pada elemen dengan `role="alert"`.
   - Feedback sukses aksi ditampilkan lewat floating toast `role="status"` (atau banner `role="status"` di dalam drawer konfirmasi booking), sedangkan empty state pada `/spaces` ditampilkan di `role="status"` (empty state `/bookings` dan `/approvals` memakai `<p>` agar tidak bentrok *strict mode* dengan toast aksi).
3. **Navigasi Global (`<header>`) & Editorial Footer (`<footer>`) (`Layout.tsx`):**
   - `<header>` (`role="banner"`) tampil bersih seperti SaaS produksi: brand **`TWE Space`** (tanpa badge `Labs`, tanpa pill `Sandbox:`, tanpa `API Docs`), `<nav aria-label="Navigasi utama">` (`Daftar Ruang`, `Booking Saya` untuk `MEMBER`, `Approval` untuk `APPROVER`), pill saldo wallet (untuk `MEMBER`), **Notification Bell Popover** (`<button aria-label="Notifikasi">`, `role="region" aria-label="Notifikasi terbaru"` dengan `{unreadCount} belum dibaca`, tombol `Tandai dibaca`, serta tautan `Lihat semua`), dan **User Account Menu Dropdown** (`<button>` menampilkan nama user → membuka dropdown berisi role pill `Member`/`Approver` dan tombol `Keluar`).
   - `<footer>` (`role="contentinfo"`) memuat info 4 kota (`Jakarta · Bandung · Yogyakarta · Surabaya`), jam layanan (`Senin–Minggu, 08:00–21:00 WIB`), ringkasan kebijakan pembatalan fleksibel, tautan **`API Docs`** (`/docs`) dan **`OpenAPI`** (`/openapi.json`), serta indikator **`Sandbox: <id>`** yang rapi di footer bawah.
4. **Realistic Production Locators (Anti "Spoon-Fed" `aria-label`):**
   - Kartu ruang, kartu booking, item notifikasi, dan baris tabel approval **tidak** diberi `aria-label` sintetis khusus QA.
   - Peserta melatih teknik Playwright dunia nyata: memfilter kontainer dengan `.filter({ hasText })`, mengeksekusi aksi di dalam `getByRole('dialog')` (drawer/modal), dan melakukan *scoping* ke `getByRole('navigation')`, `getByRole('banner')`, atau `getByRole('row')`.
5. **Sinkronisasi Sandbox API ↔ Web:**
   - Frontend mendukung `extraHTTPHeaders: { 'X-Sandbox-Id': '...' }` dari Playwright (via `<meta name="twe-sandbox-id">`) maupun `?sandbox=<id>` di URL (disimpan di `sessionStorage` saja agar tidak bocor antar tab).

---

## 2. Spesifikasi Halaman Web UI (v2.0.0)

### Halaman 1: `/login` & `/register`

Layout *split-screen* dua kolom: panel kiri menampilkan ringkasan fitur platform + panel lipat `<details>` **Lihat akun demo**, sementara panel kanan berisi form autentikasi.

#### `/login`
- **Heading:** `<h1>Masuk ke TWE Space</h1>`
- **Form Inputs & Controls (`noValidate`, tanpa atribut HTML `required`):**
  - Label `Email` (`type="email"`)
  - Label `Password` (`type="password"` / `"text"` dengan tombol toggle `Tampilkan password` / `Sembunyikan password`)
  - Tombol submit: `Masuk` / `Sedang masuk...` (`type="submit"`)
  - Tautan ke registrasi di bagian bawah form: `Daftar` (`href="/register"`, diawali teks `Belum punya akun? `)
- **Perilaku & State:**
  - Sukses login → `MEMBER` diarahkan ke `/spaces`, `APPROVER` ke `/approvals`.
  - Gagal (`401` / `422`) → pesan error di `role="alert"` + error per field di bawah input terkait.

#### `/register`
- **Heading:** `<h1>Buat Akun Member</h1>`
- **Form Inputs & Controls (`noValidate`, tanpa atribut HTML `required`):**
  - Label `Nama Lengkap` (`type="text"`)
  - Label `Email` (`type="email"`)
  - Label `Password` (`type="password"` / `"text"` dengan tombol toggle `Tampilkan password` / `Sembunyikan password`)
  - Tombol submit: `Daftar` / `Membuat akun...` (`type="submit"`)
  - Tautan ke login di bagian bawah form: `Masuk` (`href="/login"`, diawali teks `Sudah punya akun? `)
- **Perilaku & State:**
  - Sukses (`201`) → simpan token ke `localStorage` & redirect ke `/spaces`.
  - Duplikat (`409`) atau invalid (`422`) → tampilkan pesan error di `role="alert"` + field error.

---

### Halaman 2: `/spaces` (Katalog 12 Ruang, Paginasi, Filter & Slide-Over Booking Drawer)

- **Heading:** `<h1>Cari Ruang Meeting</h1>`
- **Quick City Chips (`role="group" aria-label="Filter cepat kota"`):** `Semua Kota`, `Jakarta`, `Bandung`, `Yogyakarta`, **`Surabaya`** (klik langsung memfilter ruang dan mereset ke halaman 1).
- **Bagian Filter Ruang (`<section aria-label="Filter ruang">`):**
  - Label `Kota` (`<select>`), Label **`Kategori`** (`<select>`), Label `Min. Kapasitas` (`<input type="number">`), Label `Tanggal` (`<input type="date">`), Label `Kata Kunci` (`<input type="search">`), Label **`Urutkan`** (`<select>`: `Rekomendasi`, `Harga Terendah`, `Harga Tertinggi`, `Kapasitas Terbesar`, `Rating Tertinggi`).
  - Baris **Filter Fasilitas (`role="group" aria-label="Filter fasilitas"`):** chip toggle (`aria-pressed`) untuk `Projector`, `Video Conference`, `Whiteboard`, `Coffee Corner`, `Soundproof`, `Smart TV`.
  - Tombol **`Cari`** dan **`Reset`**.
- **Header Katalog & Paginasi Server-Side (`limit: 6`):**
  - Heading `Daftar Ruang ({total})` + ringkasan **`Menampilkan {start}–{end} dari {total} ruang`** (misal `Menampilkan 1–6 dari 12 ruang`).
  - Bila `totalPages > 1`, tampil `<nav className="pagination-bar" aria-label="Paginasi daftar ruang">` dengan tombol **`Sebelumnya`**, nomor halaman (`1`, `2`, ..., dengan `aria-current="page"`), dan **`Berikutnya`**.
- **Grid Kartu Ruang (`.spaces-grid` — 3 kolom responsif):**
  - Setiap ruang ditampilkan sebagai `<article className="space-card">` memuat foto ruang lokal `<img src="/images/spaces/<id>.webp" alt={space.name} loading="lazy" />` (dengan fallback gradient ikon bila error), badge kota/kategori/rating, meta `{floor} · {category}`, rating & jumlah ulasan, `<h3>{space.name}</h3>`, alamat, kapasitas (`Maks. X orang`), deskripsi, tag fasilitas, slot terisi (`Sudah terisi:`, bila filter tanggal aktif), tarif (`Rp X / jam`), tautan **`Lihat Detail`** (`/spaces/:id`), dan tombol **`Pesan Ruang`** (tanpa `aria-label` sintetis pada `<article>`).
  - **Loading State:** 6 skeleton card animasi (tanpa `role="status"`).
  - **Empty State:** Jika `items` kosong (`[]`), tampilkan `role="status"` dengan teks: `Belum ada ruang yang cocok dengan filter ini.` + tombol `Reset Filter`.
  - **Error State (`500` / jaringan):** Jika `GET /spaces` gagal/`500`, tampilkan `role="alert"` (`Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.`) + tombol **`Coba Lagi`**.
- **Komponen Bersama Slide-Over Booking Drawer (`BookingDrawer.tsx` → `<Modal variant="drawer">` — `role="dialog"`):**
  - Terbuka saat klik **`Pesan Ruang`** baik dari kartu di `/spaces` maupun dari halaman detail `/spaces/:id` (membawa `initialDate` bila dipilih).
  - Form di dalam drawer (`noValidate`):
    - Label `Tanggal` (`<input type="date">`, `id="booking-date"`)
    - Label `Jam Mulai` (`<input type="time">`, `id="booking-start"`), Label `Jam Selesai` (`<input type="time">`, `id="booking-end"`), dan **Duration Quick Chips** (`1 Jam`, `2 Jam`, `3 Jam`, `4 Jam`)
    - Label `Jumlah Peserta` (`<input type="number">`, `id="booking-attendees"`)
    - Label **`Keperluan Meeting`** (`<input type="text">`, `id="booking-purpose"`, opsional)
    - Label `Kode Voucher` (`<input type="text">`, `id="booking-voucher"`) + tombol **`Terapkan`** (memanggil `POST /vouchers/preview`).
      - Jika voucher tidak valid → tampil `role="alert"` inline di bawah input voucher (misal `Voucher sudah kedaluwarsa.`).
      - Jika valid → tampil banner hijau `Voucher {CODE} diterapkan`, subtotal coret, diskon `-Rp ...`, `Total Bayar`, serta tombol **`Hapus`**; peringatan amber `PENDING_APPROVAL` dievaluasi dinamis berdasarkan **total efektif setelah diskon** (`effectiveTotal >= 500.000`). Mengubah jam atau kode voucher otomatis mereset pratinjau voucher.
    - Ringkasan `Durasi`, `Subtotal`, `Diskon` (bila ada), `Total Bayar` (bila ada preview), `Saldo kamu`, dan peringatan amber `PENDING_APPROVAL`.
    - Tombol submit: **`Buat Booking`** (tetap mengirim `voucherCode` bila diisi meski tanpa klik `Terapkan`).
  - **Handling Error & Sukses di Drawer:**
    - Error `422` / `409` / `403` / `500` atau belum masuk → tampilkan pesan error pada `role="alert"` di dalam drawer.
    - Sukses `201` → judul drawer menjadi `Booking Berhasil!` menampilkan **Konfirmasi Receipt** dengan `role="status"` (`Booking berhasil dibuat! Status: CONFIRMED / PENDING_APPROVAL`), rincian **`Kode Booking`** (`BK-...`), **`Keperluan`** (bila diisi), `Subtotal`, `Diskon`, `Total Bayar`, serta tombol **`Lihat Booking Saya`** dan **`Tutup`**.

---

### Halaman 2B: `/spaces/:id` (`SpaceDetailPage`)

- **Breadcrumb (`<nav aria-label="Breadcrumb">`):** `Daftar Ruang` (`/spaces`) `/` `{space.name}` (`aria-current="page"`).
- **Hero & Metadata:** Foto hero ruang (`<img alt={space.name} />`), heading `<h1>{space.name}</h1>`, alamat, rating & jumlah ulasan, `Lantai & Kategori`, `Kapasitas`, `Jam Operasional`, deskripsi, daftar fasilitas, dan kotak **`Kebijakan Pembatalan`**.
- **Cek Ketersediaan Jadwal (`<section aria-label="Ketersediaan jadwal">`):**
  - Label **`Cek Ketersediaan Slot`** (`<input type="date">`, `id="detail-check-date"`) + tombol **`Cek Besok`** (memanggil `GET /spaces/:id?date=YYYY-MM-DD`).
  - Menampilkan ringkasan slot `Tersedia (N slot)` / `Terisi (M slot)`, chip slot terbooking (`15:00–17:00 (CONFIRMED)`), dan grid slot per jam (`Tersedia` / `Terisi`).
- **Sticky Booking Card & 404 Handling:**
  - Sidebar kanan menampilkan tarif per jam, ringkasan metadata, info threshold `Rp 500.000`, dan tombol **`Pesan Ruang`** (membuka `BookingDrawer` bersama; pasca booking sukses, slot ketersediaan di `/spaces/:id` otomatis me-refresh).
  - Jika `id` ruang tidak ditemukan (`404`) → tampilkan `<h1>Ruang tidak ditemukan</h1>` dan tautan **`Kembali ke Daftar Ruang`**.

---

### Halaman 3: `/bookings` (Booking Saya, Status Tabs, Detail Modal, Cancel Modal, Notifikasi & Riwayat Saldo)

- **Heading:** `<h1>Booking Saya</h1>`
- **KPI Summary Strip:** 3 kartu (`Saldo Wallet`, `Booking Aktif`, `Menunggu Approval`).
- **Status Filter Tabs (`role="tablist"`):** `Semua`, `Menunggu Approval` (`PENDING_APPROVAL`), `Terkonfirmasi` (`CONFIRMED`), `Ditolak` (`REJECTED`), `Dibatalkan` (`CANCELLED`) beserta jumlah masing-masing.
- **Daftar Booking (`<section aria-label="Daftar Booking">`):**
  - Setiap booking ditampilkan sebagai `<article className="card">` berisi thumbnail mini, `<h3>{booking.spaceName}</h3>`, pill **`bookingCode`** (`BK-...`), kota, jadwal & jumlah peserta, **`Keperluan: {purpose}`** (bila ada), rincian subtotal/diskon/`Total Bayar`, badge status persis (`PENDING_APPROVAL`, `CONFIRMED`, `REJECTED`, `CANCELLED`), kotak `Alasan penolakan: <reason>` bila `REJECTED`, tombol **`Detail`** (membuka modal `Detail Booking`), dan tombol **`Batalkan`** (khusus status aktif `PENDING_APPROVAL`/`CONFIRMED`).
  - Empty state: `<p className="empty-state">Belum ada booking.</p>` (atau `Belum ada booking di kategori ini.` saat tab terfilter kosong).
- **Modal Detail Booking (`role="dialog"`, judul `Detail Booking`):**
  - Menampilkan `Kode Booking`, `Status`, `Ruang`, `Jadwal`, `Peserta`, `Keperluan`, `Subtotal`, `Diskon` (bila ada), `Total Bayar`, `Dibuat pada`, `Diperbarui pada`, serta tombol **`Tutup`**.
- **Modal Konfirmasi Pembatalan (`role="dialog"`):**
  - Klik **`Batalkan`** membuka dialog `"Batalkan booking ini?"` menampilkan nominal refund, dengan tombol **`Kembali`** dan **`Ya, Batalkan`**.
  - Konfirmasi memanggil `POST /bookings/:id/cancel`, memperbarui daftar/saldo/ledger/notifikasi, dan menampilkan floating toast `role="status"` (`Booking dibatalkan. Saldo ... sudah dikembalikan...`).
- **Panel Notifikasi (`<section aria-label="Notifikasi">`):**
  - Heading `<h2>Notifikasi</h2>`, badge `{unreadCount} belum dibaca`, daftar item notifikasi dengan status `Sudah dibaca`/`Baru` dan tombol **`Tandai dibaca`** (menyinkronkan panel dan Header Notification Bell sekaligus).
- **Riwayat Saldo (`<section className="card" aria-label="Riwayat Saldo">`):**
  - Mengonsumsi `GET /wallet/transactions` dan menampilkan badge `Saldo: Rp ...`, tipe mutasi (`Saldo Awal`, `Pembayaran Booking`, `Refund Pembatalan`, `Refund Penolakan`), timestamp, deskripsi (`Booking BK-...`), nominal bertanda (`+Rp ...` / `-Rp ...`), dan `Saldo: Rp ...` (`balanceAfter`).

---

### Halaman 4: `/approvals` (Dashboard Approver, Search Bar, Data Table, Detail & Reject Modal)

- **Heading:** `<h1>Dashboard Approver</h1>`
- **Akses:** Khusus `APPROVER`. Jika `MEMBER` membuka `/approvals`, tampilkan `role="alert"` (`Akses ditolak. Halaman ini khusus untuk Approver.`) + tautan `Kembali ke Daftar Ruang`.
- **KPI Summary Strip:** `Perlu Persetujuan`, `Total Nominal Antrean`, `Sudah Diproses`.
- **Pencarian Pengajuan (`<section className="card" aria-label="Pencarian pengajuan">`):**
  - Input ber-`<label htmlFor="approval-search">` **`Cari Pengajuan`**, tombol **`Cari`** dan **`Reset`** — memanggil `GET /bookings?q=...` untuk menyaring berdasarkan kode booking, nama/kota ruang, nama/email pemesan, atau keperluan.
- **Tabs (`role="tablist"`):** `Perlu Persetujuan` (default, antrean `PENDING_APPROVAL`) dan `Riwayat` (`CONFIRMED` & `REJECTED`).
- **Data Table (`<table className="data-table">`):**
  - Kolom: `Pemesan` (memuat pill **`bookingCode`**, nama, email), `Ruang & Jadwal` (memuat `Keperluan: ...` bila ada), `Total`, `Status`, `Aksi`.
  - Di tab `Perlu Persetujuan`, kolom `Aksi` memuat **`Approve`**, **`Reject`**, dan **`Detail`**; di tab `Riwayat`, memuat tombol **`Detail`**.
  - Klik **`Detail`** → membuka modal **`Detail Pengajuan Booking`** (`role="dialog"`).
  - Klik **`Approve`** → memanggil `POST /bookings/:id/approve` dan memunculkan toast `role="status"` (`Booking disetujui (CONFIRMED).`).
  - Klik **`Reject`** → membuka **Reject Modal (`role="dialog"`)**:
    - Judul: `Tolak Booking` + ringkasan `Kode Booking`, jadwal & `Saldo yang dikembalikan`.
    - Input `<textarea>` ber-`<label>` **`Alasan penolakan`**, tombol **`Batal`** dan **`Tolak Booking`**.
    - Jika diklik saat kosong/spasi saja → menampilkan `<div role="alert">Alasan penolakan wajib diisi.</div>` di dalam modal tanpa memanggil API.
    - Jika sukses → menutup modal, memperbarui antrean & riwayat, dan menampilkan toast `role="status"` (`Booking ditolak (REJECTED). ... sudah dikembalikan.`).

---

## 3. Cheatsheet Playwright Realistic Locators untuk QA

| Target | Rekomendasi Locator Playwright (Production Pattern) |
| :--- | :--- |
| Input Email / Password Login | `page.getByLabel('Email')`, `page.getByLabel('Password', { exact: true })` *(karena ada tombol `Tampilkan password`)* |
| Link `Daftar` di body `/login` (vs navbar) | `page.getByRole('main').getByRole('link', { name: 'Daftar' })` |
| Kartu Ruang, `Lihat Detail` & `Pesan Ruang` | `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' }).getByRole('link', { name: 'Lihat Detail' })` / `.getByRole('button', { name: 'Pesan Ruang' })` |
| Filter Kota, Kategori, Sort, Fasilitas & Paginasi | `page.getByLabel('Urutkan')`, `page.getByRole('group', { name: 'Filter fasilitas' }).getByRole('button', { name: 'Whiteboard' })`, `page.getByRole('navigation', { name: 'Paginasi daftar ruang' }).getByRole('button', { name: '2', exact: true })` |
| Detail Ruang `/spaces/:id` & Slot Checker | `page.getByRole('navigation', { name: 'Breadcrumb' })`, `page.getByLabel('Cek Ketersediaan Slot')`, `page.getByRole('button', { name: 'Cek Besok' })` |
| Form & Voucher Preview di Booking Drawer | `const drawer = page.getByRole('dialog'); await drawer.getByLabel('Keperluan Meeting').fill('...'); await drawer.getByLabel('Kode Voucher').fill('HEMAT20'); await drawer.getByRole('button', { name: 'Terapkan' }).click();` |
| Tombol Filter `/spaces` | `page.getByRole('button', { name: 'Cari', exact: true })` / `page.getByRole('button', { name: 'Reset', exact: true })` |
| Footer (`API Docs`, `OpenAPI`, `Sandbox:`) | `page.getByRole('contentinfo').getByRole('link', { name: 'API Docs' })` |
| Buka Notification Bell Popover | `await page.getByRole('button', { name: 'Notifikasi' }).click();` (`getByRole('region', { name: 'Notifikasi terbaru' })`, tautan `Lihat semua`) |
| Logout lewat Account Menu Dropdown | `await page.getByRole('button', { name: /Andi Wijaya/i }).click(); await page.getByRole('button', { name: 'Keluar' }).click();` |
| Filter Status Tab, Detail Modal & Riwayat Saldo `/bookings` | `page.getByRole('tab', { name: /Dibatalkan/i })`, `bookingCard.getByRole('button', { name: 'Detail' })`, `page.getByRole('region', { name: 'Riwayat Saldo' })` |
| Konfirmasi Cancel Modal | `const dialog = page.getByRole('dialog', { name: 'Batalkan booking ini?' }); await dialog.getByRole('button', { name: 'Ya, Batalkan' }).click();` |
| Pencarian, Baris Antrean & Detail Modal di `/approvals` | `page.getByLabel('Cari Pengajuan')`, `page.getByRole('row').filter({ hasText: 'Auditorium Sudirman' }).filter({ hasText: 'Budi Santoso' })`, `row.getByRole('button', { name: 'Detail' })` |
| Modal Reject & Validasi Alasan | `const dialog = page.getByRole('dialog'); await dialog.getByLabel('Alasan penolakan').fill('...'); await dialog.getByRole('button', { name: 'Tolak Booking' }).click();` |
| Pesan Error & Toast Sukses | `page.getByRole('alert')` / `dialog.getByRole('alert')` dan `page.getByRole('status')` |

### Catatan `page.route()` untuk Sesi 6
Ketika menyimulasikan error `500` atau list kosong pada `GET /spaces`:
- Jika tes langsung memanggil `page.goto('/spaces')` setelah mendaftarkan `page.route('**/spaces*', ...)`, biarkan request dokumen HTML lewat dengan memeriksa `route.request().resourceType() === 'document'` agar halaman SPA tetap termuat dan menampilkan error `role="alert"` + `Coba Lagi` atau empty state `role="status"`.
