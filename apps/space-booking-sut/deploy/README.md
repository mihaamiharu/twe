# Deployment VPS & Cloudflare Tunnel (`TWE Labs — Space Booking SUT`)

Deployment berjalan **tanpa `root`** dan **tanpa Docker** di bawah user `dev` menggunakan `systemd --user` (dengan `Linger=yes` sehingga service tetap hidup setelah logout/reboot) dan SQLite WAL di luar repositori Git.

---

## 1. Struktur File Runtime (Di Luar Repo Git)

| Komponen | Lokasi di VPS | Keterangan |
| :--- | :--- | :--- |
| Config & Secret SUT | `~/.config/twe-labs/sut.env` | Permission `600`, berisi `HOST`, `PORT`, `DATABASE_PATH`, `SANDBOX_TTL_HOURS`, dan `JWT_SECRET` acak |
| Kredensial & Config Tunnel | `~/.cloudflared/` | Permission `600` pada `cert.pem`, `<UUID>.json`, dan `config.yml` (CLI-managed tunnel `twe-labs-sut`) |
| Database SQLite | `~/.local/share/twe-labs/sut.sqlite` | Mode WAL, terisolasi penuh dari workspace Git |
| Log Service | `~/.local/state/twe-labs/sut.log` & `tunnel.log` | Output stdout/stderr dari `systemd --user` |
| Unit Systemd | `~/.config/systemd/user/twe-labs-*.service` | Disalin oleh `deploy/deploy.sh` |

---

## 2. Deploy & Update Aplikasi

Jalankan dari direktori aplikasi:

```bash
cd /home/dev/projects/twe/apps/space-booking-sut
./deploy/deploy.sh
```

Script `deploy.sh` akan:
1. Membuat `~/.config/twe-labs/sut.env` (hanya jika belum ada) beserta `JWT_SECRET` 64-karakter hex dengan permission `600`.
2. Menjalankan `bun run build:client` untuk membangun aset Web UI React + Vite ke `dist/client`.
3. Menyalin unit file ke `~/.config/systemd/user/`, menjalankan `systemctl --user daemon-reload`, mengaktifkan, dan me-restart `twe-labs-sut.service`.
4. Menunggu `GET /health` siap dan memanggil `POST /testing/reset` untuk memastikan seed sandbox `default` siap pakai.

---

## 3. Operasional Harian (Status, Log, Restart)

```bash
# Cek status service & pemakaian memori
systemctl --user status twe-labs-sut.service --no-pager

# Lihat log realtime
tail -f ~/.local/state/twe-labs/sut.log

# Restart setelah ubah sut.env
systemctl --user restart twe-labs-sut.service
```

> **Pembersihan Sandbox Otomatis:** Server menjalankan `pruneStaleSandboxes` saat startup dan setiap 1 jam untuk menghapus sandbox worker selain `'default'` yang berusia lebih dari `SANDBOX_TTL_HOURS` (default `24` jam), menjaga ukuran DB dan pemakaian RAM tetap kecil (`MemoryMax=256M`).

---

## 4. Menghubungkan `https://labs.testingwithekki.com` lewat Cloudflare Tunnel (CLI)

Binary `cloudflared` sudah terpasang di `/usr/local/bin/cloudflared` dan tunnel dikelola langsung lewat CLI + file konfigurasi lokal `~/.cloudflared/config.yml` (tanpa membuka port 80/443 VPS atau memasang Nginx/Caddy tambahan).

### Langkah 1 — Otorisasi, Buat Tunnel & Route DNS
1. Login 1x via browser OAuth dan pilih zone `testingwithekki.com` (menyimpan `~/.cloudflared/cert.pem` ber-permission `600`):
   ```bash
   cloudflared tunnel login
   chmod 600 ~/.cloudflared/cert.pem
   ```
2. Buat tunnel `twe-labs-sut` dan arahkan DNS `labs.testingwithekki.com`:
   ```bash
   cloudflared tunnel create twe-labs-sut
   chmod 600 ~/.cloudflared/*.json
   cloudflared tunnel route dns twe-labs-sut labs.testingwithekki.com
   ```
3. Tulis ingress config di `~/.cloudflared/config.yml` (`chmod 600`) yang meneruskan `labs.testingwithekki.com` ke `http://127.0.0.1:4000` (dan `http_status:404` sebagai fallback), lalu validasi:
   ```bash
   cloudflared tunnel --config ~/.cloudflared/config.yml ingress validate
   ```

### Langkah 2 — Jalankan Service Tunnel (`systemd --user`)

```bash
cp deploy/twe-labs-tunnel.service ~/.config/systemd/user/twe-labs-tunnel.service
systemctl --user daemon-reload
systemctl --user enable --now twe-labs-tunnel.service
systemctl --user status twe-labs-tunnel.service --no-pager
```

Verifikasi koneksi & akses publik:

```bash
tail -n 25 ~/.local/state/twe-labs/tunnel.log
curl -fsS https://labs.testingwithekki.com/health
```

### Langkah 3 — Penguncian Binding Localhost (`127.0.0.1`)
Secara default, `sut.env` menggunakan `HOST=127.0.0.1` sehingga port `4000` hanya melayani koneksi lokal dari Cloudflare Tunnel (`http://127.0.0.1:4000`) tanpa terekspos di interface jaringan lain. Jika sewaktu-waktu butuh akses langsung sementara lewat jaringan lokal/Tailscale:

1. Ubah `HOST=127.0.0.1` menjadi `HOST=0.0.0.0` di `~/.config/twe-labs/sut.env`.
2. Restart service:
   ```bash
   systemctl --user restart twe-labs-sut.service
   ```

---

## 5. Penting: Aturan WAF Cloudflare untuk Automation Playwright & CI

Karena `labs.testingwithekki.com` dipakai sebagai target live test Playwright headless dan GitHub Actions pada paket Cloudflare Free:
1. Buka **Cloudflare Dashboard (`testingwithekki.com`) → Security → WAF → Custom rules → Create rule**.
2. Isi:
   - **Rule name:** `Bypass Automation SUT`
   - **When incoming requests match:** `Hostname` `equals` `labs.testingwithekki.com`
   - **Then take action:** `Skip` (lewati *All remaining custom rules*, *Security Level*, dan *Browser Integrity Check* bila tersedia).
3. Pastikan fitur **Bot Fight Mode** tidak menantang request headless Chromium atau `request` API Playwright (`/openapi.json`, `/testing/reset`, `/auth/*`) dengan halaman challenge / Turnstile.

---

## 6. Continuous Deployment (CD) via GitHub Actions

Repository memiliki workflow CD murni (tanpa CI test) di `.github/workflows/deploy-labs-sut.yml` yang berjalan otomatis setiap ada perubahan di `apps/space-booking-sut/**` pada branch `main` (atau manual lewat **Actions → Deploy Labs SUT → Run workflow**).

- **Direktori rilis produksi:** `/home/dev/deployments/twe-labs-sut` (terpisah dari checkout pengembangan di `/home/dev/projects/twe`).
- **GitHub Environment:** `labs-production` (menyimpan secret `LABS_VPS_HOST`, `LABS_VPS_USER`, `LABS_VPS_SSH_KEY`, dan `LABS_VPS_KNOWN_HOSTS`).
- **Alur deploy:** Checkout `apps/space-booking-sut` → sinkronisasi kode via `rsync --delete` over SSH (menjaga `node_modules/`, `dist/`, dan `data/` tidak tertimpa/hilang) → jalankan `./deploy/deploy.sh` (`bun install --frozen-lockfile`, build Web UI, restart `twe-labs-sut.service`, reset sandbox `default`) → verifikasi endpoint publik `https://labs.testingwithekki.com/health`.
