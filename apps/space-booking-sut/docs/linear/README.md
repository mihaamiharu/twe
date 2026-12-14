# TWE Labs — Space Booking SUT (Batch 1) · Linear Documentation Hub

Direktori ini berisi seluruh dokumentasi software bergaya tim engineering nyata untuk project Linear **`TWE Labs — Space Booking SUT (Batch 1)`**. Seluruh dokumen ditulis *spec-first* dalam Markdown standar agar:
1. Bisa langsung di-mirror secara idempoten ke **Linear** (Project, **6 Project Documents**, **6 Milestones**, dan **20 Issues**) dengan 1 perintah (`bun run linear:sync`) begitu `LINEAR_API_KEY` tersedia.
2. Mudah di-export dan dibagikan ulang ke peserta **Ngulik Playwright Batch 1** (GitHub, Notion, atau halaman materi TestingWithEkki).

---

## 6 Project Documents

1. [01 — PRD & Business Rules](./01-prd-and-business-rules.md)
2. [02 — Architecture, Data Model & Sandbox Isolation](./02-architecture-data-model-and-sandbox.md)
3. [03 — API Contract & Error Matrix](./03-api-contract-and-error-matrix.md)
4. [04 — Web UI Spec & Accessibility/Locator Guide](./04-web-ui-spec-and-locator-guide.md)
5. [05 — Engineering Log & Release Notes](./05-engineering-log-and-release-notes.md)
6. [06 — QA Scenario Matrix (API + Web E2E)](./06-qa-scenario-matrix.md)

---

## 6 Milestones & 20 Issues

| Milestone | File Tiket | Daftar Issues |
| :--- | :--- | :--- |
| **M1 — Foundation, Sandbox Isolation & Seed** | [M1-foundation-sandbox-seed.md](./issues/M1-foundation-sandbox-seed.md) | `SUT-01`, `SUT-02`, `SUT-03` |
| **M2 — Auth & RBAC** | [M2-auth-and-rbac.md](./issues/M2-auth-and-rbac.md) | `SUT-04`, `SUT-05`, `SUT-06` |
| **M3 — Spaces Catalog & Booking Engine** | [M3-spaces-and-booking-engine.md](./issues/M3-spaces-and-booking-engine.md) | `SUT-07`, `SUT-08`, `SUT-09`, `SUT-10` |
| **M4 — Voucher, Wallet, Approval Flow & Notifications** | [M4-voucher-wallet-approval-notifications.md](./issues/M4-voucher-wallet-approval-notifications.md) | `SUT-11`, `SUT-12`, `SUT-13` |
| **M5 — Semantic Web UI (5 Pages)** | [M5-semantic-web-ui.md](./issues/M5-semantic-web-ui.md) | `SUT-14`, `SUT-15`, `SUT-16`, `SUT-17` |
| **M6 — QA Verification & Release** | [M6-qa-verification-and-release.md](./issues/M6-qa-verification-and-release.md) | `SUT-18`, `SUT-19`, `SUT-20` |

---

## Cara Sync Otomatis ke Linear

Setelah memiliki Personal API Key dari `https://linear.app/settings/api`:

```bash
cd apps/space-booking-sut
# Validasi lokal sebelum sync:
bun run scripts/sync-linear.ts --dry-run

# Mirror penuh ke Linear:
LINEAR_API_KEY=lin_api_... LINEAR_TEAM_KEY=TWE bun run linear:sync
```

Script `scripts/sync-linear.ts` bersifat **idempotent & bebas duplikat**:
- Mengecek apakah project `TWE Labs — Space Booking SUT (Batch 1)` sudah ada (membuat baru bila belum).
- Membuat/memperbarui **6 Project Documents**.
- Membuat/memperbarui nama **6 Project Milestones (`M1`–`M6`)** berdasarkan prefix kode milestone (`M5`, dst.) sehingga perubahan nama di rilis v2.0 tidak membuat duplikat.
- Membuat/memperbarui seluruh **20 Issues (`SUT-01`–`SUT-20`)** berdasarkan prefix ID (`SUT-XX`), lengkap dengan User Story, Business Rules, Acceptance Criteria (Given/When/Then), Contract Snapshot, QA Testing Notes, dan Completion Note.
