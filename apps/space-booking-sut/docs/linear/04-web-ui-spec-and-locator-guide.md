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
3. **Navigasi Global, Notification Bell & Account Menu (`Layout`):**
   - `<header>` sticky memuat logo `TWE Space` (`Labs`), pill `Sandbox: <id>` (bila aktif), `<nav aria-label="Navigasi utama">` (`Daftar Ruang`, `Booking Saya` untuk `MEMBER`, `Approval` untuk `APPROVER`, `API Docs`), pill saldo wallet (untuk `MEMBER`), **Notification Bell Popover** (`<button aria-label="Notifikasi">`, `role="region" aria-label="Notifikasi terbaru"` dengan `{unreadCount} belum dibaca`, tombol `Tandai dibaca`, serta tautan `Lihat semua`), dan **User Account Menu Dropdown** (`<button>` menampilkan nama user → membuka dropdown berisi role pill `Member`/`Approver` dan tombol `Keluar`).
4. **Realistic Production Locators (Anti "Spoon-Fed" `aria-label`):**
   - Kartu ruang, kartu booking, item notifikasi, dan baris tabel approval **tidak** diberi `aria-label` sintetis khusus QA.
   - Peserta melatih teknik Playwright dunia nyata: memfilter kontainer dengan `.filter({ hasText })`, mengeksekusi aksi di dalam `getByRole('dialog')` (drawer/modal), dan melakukan *scoping* ke `getByRole('navigation')`, `getByRole('banner')`, atau `getByRole('row')`.
5. **Sinkronisasi Sandbox API ↔ Web:**
   - Frontend mendukung `extraHTTPHeaders: { 'X-Sandbox-Id': '...' }` dari Playwright (via `<meta name="twe-sandbox-id">`) maupun `?sandbox=<id>` di URL (disimpan di `sessionStorage` saja agar tidak bocor antar tab).

---

## 2. Spesifikasi 4 Halaman Web UI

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

### Halaman 2: `/spaces` (Daftar Ruang & Slide-Over Booking Drawer)

- **Heading:** `<h1>Cari Ruang Meeting</h1>`
- **Quick City Chips:** `Semua Kota`, `Jakarta`, `Bandung`, `Yogyakarta` (klik langsung memfilter ruang).
- **Bagian Filter Ruang (`<section aria-label="Filter ruang">`):**
  - Label `Kota` (`<select>`), Label `Min. Kapasitas` (`<input type="number">`), Label `Tanggal` (`<input type="date">`), Label `Kata Kunci` (`<input type="search">`).
  - Tombol **`Cari`** dan **`Reset`**.
- **Grid Kartu Ruang (`.spaces-grid` — 3 kolom responsif):**
  - Setiap ruang ditampilkan sebagai `<article className="space-card">` memuat ilustrasi SVG arsitektural ruang, badge kota & rating, `<h3>{space.name}</h3>`, alamat, kapasitas (`Maks. X orang`), deskripsi, tag fasilitas, slot terisi (`Sudah terisi:`, bila filter tanggal aktif), tarif (`Rp X / jam`), dan tombol **`Pesan Ruang`**.
  - **Loading State:** 3 skeleton card animasi (tanpa `role="status"`).
  - **Empty State:** Jika `items` kosong (`[]`), tampilkan `role="status"` dengan teks: `Belum ada ruang yang cocok dengan filter ini.` + tombol `Reset Filter`.
  - **Error State (`500` / jaringan):** Jika `GET /spaces` gagal/`500`, tampilkan `role="alert"` (`Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.`) + tombol **`Coba Lagi`**.
- **Slide-Over Booking Drawer (`<Modal variant="drawer">` — `role="dialog"`):**
  - Terbuka saat klik **`Pesan Ruang`** pada salah satu kartu ruang.
  - Form di dalam drawer (`noValidate`):
    - Label `Tanggal` (`<input type="date">`)
    - Label `Jam Mulai` (`<input type="time">`), Label `Jam Selesai` (`<input type="time">`), dan **Duration Quick Chips** (`1 Jam`, `2 Jam`, `3 Jam`, `4 Jam`)
    - Label `Jumlah Peserta` (`<input type="number">`)
    - Label `Kode Voucher` (`<input type="text">`)
    - Ringkasan `Durasi`, `Subtotal`, `Saldo kamu`, dan peringatan amber bila subtotal `>= Rp 500.000` (`PENDING_APPROVAL`).
    - Tombol submit: **`Buat Booking`**.
  - **Handling Error & Sukses di Drawer:**
    - Error `422` / `409` / `403` / `500` atau belum masuk → tampilkan pesan error pada `role="alert"` di dalam drawer.
    - Sukses `201` → judul drawer menjadi `Booking Berhasil!` menampilkan **Konfirmasi Receipt** dengan `role="status"` (`Booking berhasil dibuat! Status: CONFIRMED / PENDING_APPROVAL`), rincian `Total Bayar`, serta tombol **`Lihat Booking Saya`** dan **`Tutup`**.

---

### Halaman 3: `/bookings` (Booking Saya, Status Tabs, Cancel Modal & Notifikasi)

- **Heading:** `<h1>Booking Saya</h1>`
- **KPI Summary Strip:** 3 kartu (`Saldo Wallet`, `Booking Aktif`, `Menunggu Approval`).
- **Status Filter Tabs (`role="tablist"`):** `Semua`, `Menunggu Approval` (`PENDING_APPROVAL`), `Terkonfirmasi` (`CONFIRMED`), `Ditolak` (`REJECTED`), `Dibatalkan` (`CANCELLED`) beserta jumlah masing-masing.
- **Daftar Booking (`<section aria-label="Daftar Booking">`):**
  - Setiap booking ditampilkan sebagai `<article className="card">` berisi thumbnail mini, `<h3>{booking.spaceName}</h3>`, kota, jadwal & jumlah peserta, rincian subtotal/diskon/`Total Bayar`, badge status persis (`PENDING_APPROVAL`, `CONFIRMED`, `REJECTED`, `CANCELLED`), kotak `Alasan penolakan: <reason>` bila `REJECTED`, dan tombol **`Batalkan`** (khusus status aktif `PENDING_APPROVAL`/`CONFIRMED`).
  - Empty state: `<p className="empty-state">Belum ada booking.</p>` (atau `Belum ada booking di kategori ini.` saat tab terfilter kosong).
- **Modal Konfirmasi Pembatalan (`role="dialog"`):**
  - Klik **`Batalkan`** membuka dialog `"Batalkan booking ini?"` menampilkan nominal refund, dengan tombol **`Kembali`** dan **`Ya, Batalkan`**.
  - Konfirmasi memanggil `POST /bookings/:id/cancel`, memperbarui daftar/saldo/notifikasi, dan menampilkan floating toast `role="status"` (`Booking dibatalkan. Saldo ... sudah dikembalikan...`).
- **Panel Notifikasi (`<section aria-label="Notifikasi">`):**
  - Heading `<h2>Notifikasi</h2>`, badge `{unreadCount} belum dibaca`, daftar item notifikasi dengan status `Sudah dibaca`/`Baru` dan tombol **`Tandai dibaca`** (menyinkronkan panel dan Header Notification Bell sekaligus).

---

### Halaman 4: `/approvals` (Dashboard Approver, Data Table & Reject Modal)

- **Heading:** `<h1>Dashboard Approver</h1>`
- **Akses:** Khusus `APPROVER`. Jika `MEMBER` membuka `/approvals`, tampilkan `role="alert"` (`Akses ditolak. Halaman ini khusus untuk Approver.`) + tautan `Kembali ke Daftar Ruang`.
- **KPI Summary Strip:** `Perlu Persetujuan`, `Total Nominal Antrean`, `Sudah Diproses`.
- **Tabs (`role="tablist"`):** `Perlu Persetujuan` (default, antrean `PENDING_APPROVAL`) dan `Riwayat` (`CONFIRMED` & `REJECTED`).
- **Data Table (`<table className="data-table">`):**
  - Kolom: `Pemesan`, `Ruang & Jadwal`, `Total`, `Status`, `Aksi`.
  - Di tab `Perlu Persetujuan`, kolom `Aksi` memuat tombol **`Approve`** dan **`Reject`** (sedangkan di tab `Riwayat` menampilkan `Selesai`).
  - Klik **`Approve`** → memanggil `POST /bookings/:id/approve` dan memunculkan toast `role="status"` (`Booking disetujui (CONFIRMED).`).
  - Klik **`Reject`** → membuka **Reject Modal (`role="dialog"`)**:
    - Judul: `Tolak Booking` + ringkasan jadwal & `Saldo yang dikembalikan`.
    - Input `<textarea>` ber-`<label>` **`Alasan penolakan`**, tombol **`Batal`** dan **`Tolak Booking`**.
    - Jika diklik saat kosong/spasi saja → menampilkan `<div role="alert">Alasan penolakan wajib diisi.</div>` di dalam modal tanpa memanggil API.
    - Jika sukses → menutup modal, memperbarui antrean & riwayat, dan menampilkan toast `role="status"` (`Booking ditolak (REJECTED). ... sudah dikembalikan.`).

---

## 3. Cheatsheet Playwright Realistic Locators untuk QA

| Target | Rekomendasi Locator Playwright (Production Pattern) |
| :--- | :--- |
| Input Email / Password Login | `page.getByLabel('Email')`, `page.getByLabel('Password', { exact: true })` *(karena ada tombol `Tampilkan password`)* |
| Link `Daftar` di body `/login` (vs navbar) | `page.getByRole('main').getByRole('link', { name: 'Daftar' })` |
| Kartu Ruang & Tombol Pesan Ruang | `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' }).getByRole('button', { name: 'Pesan Ruang' })` |
| Form di dalam Booking Drawer | `const drawer = page.getByRole('dialog'); await drawer.getByLabel('Tanggal').fill('...'); await drawer.getByLabel('Kode Voucher').fill('HEMAT20');` |
| Tombol Filter `/spaces` | `page.getByRole('button', { name: 'Cari' })` / `page.getByRole('button', { name: 'Reset' })` |
| Buka Notification Bell Popover | `await page.getByRole('button', { name: 'Notifikasi' }).click();` (`getByRole('region', { name: 'Notifikasi terbaru' })`, tautan `Lihat semua`) |
| Logout lewat Account Menu Dropdown | `await page.getByRole('button', { name: /Andi Wijaya/i }).click(); await page.getByRole('button', { name: 'Keluar' }).click();` |
| Filter Status Tab di `/bookings` | `page.getByRole('tab', { name: /Dibatalkan/i })` |
| Konfirmasi Cancel Modal | `const dialog = page.getByRole('dialog'); await dialog.getByRole('button', { name: 'Ya, Batalkan' }).click();` |
| Baris Antrean di Table `/approvals` | `page.getByRole('row').filter({ hasText: 'Auditorium Sudirman' }).filter({ hasText: 'Budi Santoso' })` |
| Modal Reject & Validasi Alasan | `const dialog = page.getByRole('dialog'); await dialog.getByLabel('Alasan penolakan').fill('...'); await dialog.getByRole('button', { name: 'Tolak Booking' }).click();` |
| Pesan Error & Toast Sukses | `page.getByRole('alert')` / `dialog.getByRole('alert')` dan `page.getByRole('status')` |

### Catatan `page.route()` untuk Sesi 6
Ketika menyimulasikan error `500` atau list kosong pada `GET /spaces`:
- Jika tes langsung memanggil `page.goto('/spaces')` setelah mendaftarkan `page.route('**/spaces*', ...)`, biarkan request dokumen HTML lewat dengan memeriksa `route.request().resourceType() === 'document'` agar halaman SPA tetap termuat dan menampilkan error `role="alert"` + `Coba Lagi` atau empty state `role="status"`.
