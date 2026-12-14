# Ngulik Playwright (Batch 1) — Participant Starter Repo

Starter repository Playwright TypeScript untuk kelas live **Ngulik Playwright — Dari QA Manual ke API & Web Automation (Hybrid)** dengan target **TWE Labs — Space Booking SUT**.

## Struktur Folder
- `playwright.config.ts` — Konfigurasi 2 project saja (`api` + `chromium`), tanpa Firefox/WebKit agar cepat.
- `fixtures/auth.fixture.ts` — Custom multi-role fixtures (`memberApi`, `approverApi`) dengan isolasi `X-Sandbox-Id` dan cleanup `ctx.dispose()`.
- `pages/` — Page Object Model (POM) minimalis tanpa menyembunyikan assertion bisnis.
- `data/vouchers.json` — Matriks 5 kombinasi Data-Driven Testing voucher.
- `tests/api/` — Contoh API test & JSON DDT.
- `tests/web/` — Contoh Hybrid E2E (API seeding + Web UI verification).
- `.github/workflows/playwright.yml` — Template CI GitHub Actions (HTML Report + Trace on failure).

## Setup Sesi 0 (Pre-Flight)
```bash
cp .env.example .env
npm install
npx playwright install chromium
```

## Menjalankan Test
```bash
npm run test:api   # Hanya project API
npm run test:web   # Hanya project Chromium
npm test           # Seluruh suite (API + Chromium)
```
