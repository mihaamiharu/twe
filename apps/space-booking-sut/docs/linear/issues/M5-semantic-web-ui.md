# M5 — Semantic Web UI (4 Pages)

> **Milestone:** `M5 — Semantic Web UI (4 Pages)`  
> **Linear Project:** `TWE Labs — Space Booking SUT (Batch 1)`

---

## SUT-14 — Web UI: Halaman `/login` & `/register`
**Status:** `Done`

### User Story
Sebagai **MEMBER atau APPROVER**, saya ingin masuk atau mendaftar melalui halaman web berbahasa Indonesia kasual (*split-screen*) dengan form semantik agar dapat mengakses fitur booking/approval secara nyaman dan mudah diotomatisasi Playwright.

### Business Rules & Edge Cases
- Seluruh input menggunakan `<label htmlFor>` eksplisit: `Email`, `Password`, dan `Nama Lengkap` (khusus `/register`).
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
Implementasi selesai pada `src/client/pages/LoginPage.tsx`, `RegisterPage.tsx`, dan `components/Layout.tsx`. Layout split-screen 2 kolom berbahasa Indonesia natural dengan heading `Masuk ke TWE Space` / `Buat Akun Member`, toggle show/hide password, `<details>` `Lihat akun demo`, dropdown Account Menu (`Keluar`), serta form `noValidate` + `role="alert"` terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-15 — Web UI: Halaman `/spaces` (Daftar Ruang, Filter & Booking Drawer)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin menyaring daftar ruang pada grid visual dan memesan ruang melalui *slide-over booking drawer* lengkap dengan kode voucher agar pengalaman pemesanan terasa seperti aplikasi SaaS nyata.

### Business Rules & Edge Cases
- Quick city chips (`Semua Kota`, `Jakarta`, `Bandung`, `Yogyakarta`) + form filter (`Kota`, `Min. Kapasitas`, `Tanggal`, `Kata Kunci`) dengan tombol `Cari` dan `Reset`.
- Kartu ruang pada grid 3 kolom menampilkan ilustrasi ruang SVG, alamat, kapasitas (`Maks. X orang`), fasilitas, tarif/jam, slot terisi (`Sudah terisi:`), dan tombol `Pesan Ruang` (tanpa `aria-label` sintetis pada `<article>`).
- Klik `Pesan Ruang` membuka **Slide-Over Booking Drawer** (`role="dialog"`) memuat: `Tanggal`, `Jam Mulai`, `Jam Selesai`, quick chips durasi (`1–4 Jam`), `Jumlah Peserta`, `Kode Voucher`, ringkasan `Durasi` / `Subtotal` / `Saldo kamu`, dan tombol `Buat Booking`.
- Handling error & empty state wajib testable via `page.route()`:
  - `GET /spaces` status `500` → tampilkan `role="alert"` (`Gagal memuat daftar ruang. Coba muat ulang sebentar lagi ya.`) + tombol `Coba Lagi`.
  - `GET /spaces` dengan `{ items: [] }` → tampilkan `role="status"` (`Belum ada ruang yang cocok dengan filter ini.`) + tombol `Reset Filter`.
  - `POST /bookings` status `422`/`409`/`500` → tampilkan pesan error API di `role="alert"` di dalam drawer.

### Acceptance Criteria (Given / When / Then)
- **Happy Path:**
  - **Given** `member1` sudah login dan berada di `/spaces`
  - **When** klik `Pesan Ruang` pada kartu `Ruang Merdeka`, mengisi `Tanggal`, jam `09:00`–`11:00`, peserta `4`, voucher `HEMAT20`, dan klik `Buat Booking`
  - **Then** drawer berubah ke layar konfirmasi (`Booking Berhasil!`) menampilkan `role="status"` dengan status (`CONFIRMED` atau `PENDING_APPROVAL`), rincian `Total Bayar`, tombol `Lihat Booking Saya`, dan saldo wallet di header terbarui.
- **Negative / Validation Cases:**
  - **Given** `page.route()` mengembalikan HTTP `500` untuk request JSON `GET /spaces`
  - **When** halaman `/spaces` memuat daftar ruang
  - **Then** elemen `role="alert"` menampilkan pesan error ramah tanpa crash halaman.
  - **When** pengguna memasukkan voucher `EXPIRED10` atau slot yang bentrok (`409`)
  - **Then** elemen `role="alert"` di dalam drawer menampilkan pesan error spesifik dari API.
- **Side Effects:**
  - Booking baru langsung terlihat pada `/bookings` maupun Header Notification Bell popover.

### Contract Snapshot
- Route: `/spaces`
- Locators: `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' }).getByRole('button', { name: 'Pesan Ruang' })`, `const drawer = page.getByRole('dialog')`, `drawer.getByLabel('Tanggal')`, `drawer.getByLabel('Jam Mulai')`, `drawer.getByLabel('Jam Selesai')`, `drawer.getByLabel('Jumlah Peserta')`, `drawer.getByLabel('Kode Voucher')`, `drawer.getByRole('button', { name: 'Buat Booking' })`.

### QA Testing Notes
- Uji `page.route()` untuk skenario Sesi 6 (error `500` dan list kosong `{ items: [] }`), serta latih *scoping* kartu ruang dengan `.filter({ hasText })` karena semua kartu memakai tombol berlabel sama (`Pesan Ruang`).

### Completion Note
Implementasi selesai pada `src/client/pages/SpacesPage.tsx`, `components/SpaceThumbnail.tsx`, dan `components/Modal.tsx`. Grid 3 kolom dengan skeleton loading, quick city chips, tombol filter `Cari`/`Reset`, slide-over Booking Drawer (`role="dialog"`), duration quick chips, layar konfirmasi `Booking Berhasil!` (`role="status"`), dan penanganan error `500`/empty state via `page.route()` terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-16 — Web UI: Halaman `/bookings` (Booking Saya, Status Tabs, Cancel Modal & Notifikasi)
**Status:** `Done`

### User Story
Sebagai **MEMBER**, saya ingin melihat ringkasan KPI wallet & booking, menyaring riwayat dengan tab status berbahasa Indonesia, membatalkan booking via modal konfirmasi, serta membaca notifikasi di halaman `/bookings` maupun Header Bell popover.

### Business Rules & Edge Cases
- KPI Summary Strip menampilkan `Saldo Wallet`, `Booking Aktif`, dan `Menunggu Approval`.
- Status Filter Tabs (`role="tablist"`): `Semua`, `Menunggu Approval` (`PENDING_APPROVAL`), `Terkonfirmasi` (`CONFIRMED`), `Ditolak` (`REJECTED`), `Dibatalkan` (`CANCELLED`).
- Kartu booking (`<article>`) menampilkan badge status persis, rincian subtotal/diskon/`Total Bayar`, `Alasan penolakan: <reason>` bila `REJECTED`, dan tombol `Batalkan` untuk booking aktif (`PENDING_APPROVAL`/`CONFIRMED`).
- Klik `Batalkan` membuka **Cancel Confirmation Modal** (`role="dialog"`, judul `Batalkan booking ini?`) dengan tombol `Kembali` dan `Ya, Batalkan`; konfirmasi memunculkan floating toast `role="status"` (`Booking dibatalkan...`).
- Panel notifikasi menampilkan counter `{unreadCount} belum dibaca` dan tombol `Tandai dibaca` (tersinkronisasi dengan Header Notification Bell popover).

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
- Locators: `page.getByRole('tab', { name: /Dibatalkan/i })`, `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' })`, `getByRole('button', { name: 'Batalkan' })`, `page.getByRole('dialog').getByRole('button', { name: 'Ya, Batalkan' })`, `getByRole('button', { name: 'Tandai dibaca' })`.

### QA Testing Notes
- Gunakan *scoping* `bookingCard.getByText('REJECTED', { exact: true })` saat memeriksa badge status kartu di UI.

### Completion Note
Implementasi selesai pada `src/client/pages/BookingsPage.tsx` dan `components/Layout.tsx`. KPI strip, tab status natural (`Semua`, `Menunggu Approval`, `Terkonfirmasi`, `Ditolak`, `Dibatalkan`), cancel confirmation modal (`Batalkan booking ini?`), toast feedback `role="status"` kondisional voucher, serta sinkronisasi panel notifikasi dengan Header Bell popover (`Notifikasi terbaru` / `Lihat semua`) terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts`.

---

## SUT-17 — Web UI: Halaman `/approvals` (Dashboard Approver, Data Table & Reject Modal)
**Status:** `Done`

### User Story
Sebagai **APPROVER**, saya ingin meninjau antrean booking `PENDING_APPROVAL` dan riwayat keputusan dalam tabel yang rapi, lalu melakukan `Approve` atau `Reject` melalui modal alasan penolakan pada halaman `/approvals`.

### Business Rules & Edge Cases
- Halaman ini khusus user ber-role `APPROVER`. Jika `MEMBER` membuka `/approvals`, tampilkan pesan `role="alert"` (`Akses ditolak. Halaman ini khusus untuk Approver.`) dan tautan `Kembali ke Daftar Ruang`.
- KPI Summary Strip menampilkan `Perlu Persetujuan`, `Total Nominal Antrean`, dan `Sudah Diproses`.
- Tabs (`role="tablist"`): `Perlu Persetujuan` (`PENDING_APPROVAL`) dan `Riwayat` (`CONFIRMED` & `REJECTED`).
- Antrean ditampilkan dalam `<table>` (`Pemesan`, `Ruang & Jadwal`, `Total`, `Status`, `Aksi`) dengan tombol `Approve` dan `Reject` per baris (tanpa `aria-label` sintetis).
- Klik `Reject` membuka **Reject Modal (`role="dialog"`)** berjudul `Tolak Booking` berisi input `<textarea>` ber-`<label>` `Alasan penolakan`, tombol `Batal`, dan `Tolak Booking`.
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
- Locators: `page.getByRole('row').filter({ hasText: 'Auditorium Sudirman' }).filter({ hasText: 'Budi Santoso' })`, `row.getByRole('button', { name: 'Approve' })`, `row.getByRole('button', { name: 'Reject' })`, `const dialog = page.getByRole('dialog')`, `dialog.getByLabel('Alasan penolakan')`, `dialog.getByRole('button', { name: 'Tolak Booking' })`, `page.getByRole('tab', { name: /Riwayat/i })`.

### QA Testing Notes
- Halaman kunci untuk Hybrid E2E Flow Sesi 5 (`memberApi` seed → Chromium `/approvals` Approve/Reject via table row & modal → verify via UI & API).

### Completion Note
Implementasi selesai pada `src/client/pages/ApprovalsPage.tsx`. KPI summary strip, tabs `Perlu Persetujuan` / `Riwayat`, tabel data produksi (`<table>`), aksi `Approve` + toast `role="status"`, serta **Reject Modal (`Tolak Booking`)** dengan validasi alasan wajib (`dialog.getByRole('alert')`) dan toast kondisional voucher terverifikasi hijau di `tests/e2e/hybrid-smoke.spec.ts` dan `starter-playwright/tests/web/hybrid-approval.spec.ts`.
