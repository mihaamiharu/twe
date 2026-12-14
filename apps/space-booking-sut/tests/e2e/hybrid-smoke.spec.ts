import { expect, test } from './fixtures';

const FUTURE_DATE = '2028-09-15';

test.describe('TWE Labs Space Booking — Hybrid E2E Smoke Suite', () => {
  test('Hybrid Approve Flow: seed PENDING_APPROVAL via API -> Approve in Chromium /approvals -> verify UI & API', async ({
    page,
    memberApi,
  }) => {
    // 1. Seed booking >= Rp 500.000 via memberApi (<100ms)
    const createRes = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 10,
      },
    });
    expect(createRes.status()).toBe(201);
    const seeded = await createRes.json();
    expect(seeded.status).toBe('PENDING_APPROVAL');
    expect(seeded.totalAmount).toBe(700_000);

    // 2. Login as APPROVER in Chromium UI
    await page.goto('/login');
    await page.getByLabel('Email').fill('approver@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page).toHaveURL(/\/approvals$/);
    await expect(page.getByRole('heading', { name: 'Dashboard Approver' })).toBeVisible();

    const row = page
      .getByRole('row')
      .filter({ hasText: 'Auditorium Sudirman' })
      .filter({ hasText: 'Budi Santoso' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Approve' }).click();

    await expect(page.getByRole('status')).toContainText('CONFIRMED');
    await expect(page.getByText('Belum ada booking yang menunggu persetujuan.')).toBeVisible();

    // Check Riwayat tab shows the approved item
    await page.getByRole('tab', { name: /Riwayat/i }).click();
    const historyRow = page
      .getByRole('row')
      .filter({ hasText: 'Auditorium Sudirman' })
      .filter({ hasText: 'Budi Santoso' });
    await expect(historyRow.getByText('CONFIRMED', { exact: true })).toBeVisible();

    // 3. Verify via API: status CONFIRMED & MEMBER notification exists
    const detailRes = await memberApi.get(`/bookings/${seeded.id}`);
    expect(detailRes.status()).toBe(200);
    const updated = await detailRes.json();
    expect(updated.status).toBe('CONFIRMED');

    const notifRes = await memberApi.get('/notifications');
    const notifBody = await notifRes.json();
    expect(notifBody.items.some((n: { type: string }) => n.type === 'BOOKING_APPROVED')).toBe(true);

    // 4. Logout via account menu & verify in MEMBER Web UI (/bookings)
    await page.getByRole('button', { name: /Andi Wijaya/i }).click();
    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page
      .getByRole('navigation', { name: 'Navigasi utama' })
      .getByRole('link', { name: 'Booking Saya' })
      .click();

    await expect(page.getByRole('heading', { name: 'Booking Saya' })).toBeVisible();
    const bookingCard = page.getByRole('article').filter({ hasText: 'Auditorium Sudirman' });
    await expect(bookingCard.getByText('CONFIRMED', { exact: true })).toBeVisible();
    await expect(page.getByText(/disetujui Approver/i)).toBeVisible();
  });

  test('Hybrid Reject Flow: Reject modal validation -> Reject with reason -> verify REJECTED, reason, wallet & voucher rollback', async ({
    page,
    memberApi,
  }) => {
    // Seed booking >= 500k using HEMAT20 (700k - 140k = 560k)
    const createRes = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '13:00',
        endTime: '15:00',
        attendees: 12,
        voucherCode: 'HEMAT20',
      },
    });
    expect(createRes.status()).toBe(201);
    const seeded = await createRes.json();
    expect(seeded.status).toBe('PENDING_APPROVAL');
    expect(seeded.totalAmount).toBe(560_000);

    // Login APPROVER -> /approvals
    await page.goto('/login');
    await page.getByLabel('Email').fill('approver@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/approvals$/);

    const row = page
      .getByRole('row')
      .filter({ hasText: 'Auditorium Sudirman' })
      .filter({ hasText: 'Budi Santoso' });
    await expect(row).toBeVisible();

    // Click Reject -> opens Reject confirmation modal
    await row.getByRole('button', { name: 'Reject' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Submit empty reason -> shows alert validation inside modal
    await dialog.getByRole('button', { name: 'Tolak Booking' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Alasan penolakan wajib diisi');

    // Fill reason and submit Reject
    const rejectionReason = 'Agenda divisi dipindah ke minggu depan';
    await dialog.getByLabel('Alasan penolakan').fill(rejectionReason);
    await dialog.getByRole('button', { name: 'Tolak Booking' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status')).toContainText('REJECTED');

    // Verify API rollback: status REJECTED, wallet refunded to 1,000,000, slot & voucher freed
    const meRes = await memberApi.get('/auth/me');
    const meBody = await meRes.json();
    expect(meBody.user.walletBalance).toBe(1_000_000);

    const detailRes = await memberApi.get(`/bookings/${seeded.id}`);
    const detail = await detailRes.json();
    expect(detail.status).toBe('REJECTED');
    expect(detail.rejectionReason).toBe(rejectionReason);

    // Verify slot can be rebooked with HEMAT20
    const rebook = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '13:00',
        endTime: '15:00',
        attendees: 12,
        voucherCode: 'HEMAT20',
      },
    });
    expect(rebook.status()).toBe(201);

    // Logout via account menu & verify rejection reason appears in MEMBER Web UI (/bookings)
    await page.getByRole('button', { name: /Andi Wijaya/i }).click();
    await page.getByRole('button', { name: 'Keluar' }).click();

    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page
      .getByRole('navigation', { name: 'Navigasi utama' })
      .getByRole('link', { name: 'Booking Saya' })
      .click();

    const bookingCard = page
      .getByRole('article')
      .filter({ hasText: 'Auditorium Sudirman' })
      .filter({ hasText: 'REJECTED' });
    await expect(bookingCard.getByText('REJECTED', { exact: true })).toBeVisible();
    await expect(bookingCard.getByText(rejectionReason)).toBeVisible();
  });

  test('Network Interception: page.route() simulates HTTP 500 and empty list on /spaces', async ({
    page,
  }) => {
    // Intercept JSON API call to GET /spaces with HTTP 500 (let HTML document navigation pass)
    await page.route('**/spaces*', async (route) => {
      if (route.request().resourceType() === 'document') {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      });
    });

    await page.goto('/spaces');
    await expect(page.getByRole('alert')).toContainText('Gagal memuat daftar ruang');
    await expect(page.getByRole('button', { name: 'Coba Lagi' })).toBeVisible();

    // Switch route mock to return empty list -> friendly empty state
    await page.unroute('**/spaces*');
    await page.route('**/spaces*', async (route) => {
      if (route.request().resourceType() === 'document') {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [] }),
      });
    });

    await page.getByRole('button', { name: 'Coba Lagi' }).click();
    await expect(page.getByRole('status')).toContainText(
      'Belum ada ruang yang cocok dengan filter ini.',
    );
  });

  test('Member Web UI flow: Booking Drawer -> Header Bell popover -> Bookings tabs & Cancel modal', async ({
    page,
    memberApi,
  }) => {
    void memberApi; // triggers reset for this sandbox
    await page.goto('/login');
    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page).toHaveURL(/\/spaces$/);

    // Open Booking Drawer from Ruang Merdeka card
    const merdekaCard = page.getByRole('article').filter({ hasText: 'Ruang Merdeka' });
    await merdekaCard.getByRole('button', { name: 'Pesan Ruang' }).click();

    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await drawer.getByLabel('Tanggal').fill(FUTURE_DATE);
    await drawer.getByLabel('Jam Mulai').fill('15:00');
    await drawer.getByLabel('Jam Selesai').fill('17:00');
    await drawer.getByLabel('Jumlah Peserta').fill('4');
    await drawer.getByLabel('Kode Voucher').fill('HEMAT20');
    await drawer.getByRole('button', { name: 'Buat Booking' }).click();

    await expect(drawer.getByRole('status')).toContainText('Booking berhasil dibuat');
    await expect(drawer.getByRole('status')).toContainText('CONFIRMED');
    await drawer.getByRole('button', { name: 'Tutup' }).last().click();
    await expect(drawer).toBeHidden();

    // Check Header Notification Bell popover and navigate via popover link
    await page.getByRole('button', { name: 'Notifikasi' }).click();
    const bellPopover = page.getByRole('region', { name: 'Notifikasi terbaru' });
    await expect(bellPopover).toBeVisible();
    await expect(bellPopover).toContainText('Booking Dikonfirmasi');
    await bellPopover.getByRole('link', { name: 'Lihat semua' }).click();

    await expect(page).toHaveURL(/\/bookings$/);
    await expect(
      page.getByRole('banner').getByRole('link', { name: /Rp 760\.000/i }),
    ).toBeVisible();

    // Mark notification as read
    await page.getByRole('button', { name: 'Tandai dibaca' }).first().click();
    await expect(page.getByText('0 belum dibaca')).toBeVisible();

    // Cancel booking via confirmation modal and verify wallet refunded back to Rp 1.000.000
    const bookingCard = page.getByRole('article').filter({ hasText: 'Ruang Merdeka' });
    await bookingCard.getByRole('button', { name: 'Batalkan' }).click();

    const cancelDialog = page.getByRole('dialog');
    await expect(cancelDialog).toBeVisible();
    await cancelDialog.getByRole('button', { name: 'Ya, Batalkan' }).click();

    await expect(cancelDialog).toBeHidden();
    await expect(page.getByRole('status')).toContainText('Booking dibatalkan');

    // Filter via Dibatalkan (CANCELLED) status tab
    await page.getByRole('tab', { name: /Dibatalkan/i }).click();
    const cancelledCard = page.getByRole('article').filter({ hasText: 'Ruang Merdeka' });
    await expect(cancelledCard.getByText('CANCELLED', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('banner').getByRole('link', { name: /Rp 1\.000\.000/i }),
    ).toBeVisible();
  });

  test('Catalog v2.0.0: clean header vs footer, pagination (1–6/12 & page 2), Surabaya chip, sorting, facility chips', async ({
    page,
    sandboxId,
    memberApi,
  }) => {
    void memberApi;
    await page.goto('/spaces');

    // Clean header (no Labs / API Docs / Sandbox:) vs editorial footer (API Docs & Sandbox:)
    const header = page.getByRole('banner');
    await expect(header).toContainText('TWE Space');
    await expect(header).not.toContainText('Labs');
    await expect(header).not.toContainText('API Docs');
    await expect(header).not.toContainText('Sandbox:');

    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('Jakarta · Bandung · Yogyakarta · Surabaya');
    await expect(footer).toContainText('Senin–Minggu, 08:00–21:00 WIB');
    await expect(footer.getByRole('link', { name: 'API Docs' })).toHaveAttribute('href', '/docs');
    await expect(footer.getByRole('link', { name: 'OpenAPI' })).toHaveAttribute(
      'href',
      '/openapi.json',
    );
    await expect(footer).toContainText(`Sandbox: ${sandboxId}`);

    // Initial catalog page 1: 6 of 12 spaces
    await expect(page.getByRole('heading', { name: 'Daftar Ruang (12)' })).toBeVisible();
    await expect(page.getByText('Menampilkan 1–6 dari 12 ruang')).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByRole('article').first()).toContainText('Ruang Merdeka');

    // Verify first space WebP image loaded cleanly
    const firstImg = page.getByRole('article').first().locator('img');
    await expect(firstImg).toBeVisible();
    expect(
      await firstImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
    ).toBe(true);

    // Navigate to page 2
    const pagination = page.getByRole('navigation', { name: 'Paginasi daftar ruang' });
    await pagination.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByText('Menampilkan 7–12 dari 12 ruang')).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByRole('article').first()).toContainText('Creative Loft Kemang');

    // Surabaya quick city chip
    const cityGroup = page.getByRole('group', { name: 'Filter cepat kota' });
    await cityGroup.getByRole('button', { name: 'Surabaya' }).click();
    await expect(page.getByRole('heading', { name: 'Daftar Ruang (2)' })).toBeVisible();
    await expect(page.getByText('Menampilkan 1–2 dari 2 ruang')).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: 'Boardroom Tunjungan' })).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: 'Ruang Pakuwon' })).toBeVisible();

    // Back to all cities & test sorting
    await cityGroup.getByRole('button', { name: 'Semua Kota' }).click();
    await expect(page.getByRole('heading', { name: 'Daftar Ruang (12)' })).toBeVisible();

    await page.getByLabel('Urutkan').selectOption('price_asc');
    await expect(page.getByRole('article').first()).toContainText('Pod Malioboro');

    await page.getByLabel('Urutkan').selectOption('capacity_desc');
    await expect(page.getByRole('article').first()).toContainText('Auditorium Sudirman');

    // Facility chips multi-filter (Whiteboard + Smart TV -> 3 spaces)
    const facilityGroup = page.getByRole('group', { name: 'Filter fasilitas' });
    await facilityGroup.getByRole('button', { name: 'Whiteboard' }).click();
    await facilityGroup.getByRole('button', { name: 'Smart TV' }).click();
    await expect(page.getByRole('heading', { name: 'Daftar Ruang (3)' })).toBeVisible();
    await expect(page.getByText('Menampilkan 1–3 dari 3 ruang')).toBeVisible();

    // Reset restores all 12 spaces
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Daftar Ruang (12)' })).toBeVisible();
    await expect(page.getByText('Menampilkan 1–6 dari 12 ruang')).toBeVisible();
  });

  test('Space Detail (/spaces/:id), Booking Drawer voucher preview & purpose, /bookings Detail modal & Riwayat Saldo ledger', async ({
    page,
    memberApi,
  }) => {
    // Seed an existing slot on Ruang Merdeka so Cek Ketersediaan Slot displays it
    const seededRes = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '15:00',
        endTime: '17:00',
        attendees: 2,
      },
    });
    expect(seededRes.status()).toBe(201);

    await page.goto('/login');
    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/spaces$/);

    // Navigate to /spaces/space-jkt-merdeka via Lihat Detail
    await page
      .getByRole('article')
      .filter({ hasText: 'Ruang Merdeka' })
      .getByRole('link', { name: 'Lihat Detail' })
      .click();

    await expect(page).toHaveURL(/\/spaces\/space-jkt-merdeka$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Ruang Merdeka' })).toBeVisible();

    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(breadcrumb.getByRole('link', { name: 'Daftar Ruang' })).toHaveAttribute(
      'href',
      '/spaces',
    );
    await expect(breadcrumb).toContainText('Ruang Merdeka');

    // Hero image loads cleanly
    const heroImg = page.getByRole('img', { name: 'Ruang Merdeka' });
    await expect(heroImg).toBeVisible();
    expect(
      await heroImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
    ).toBe(true);

    // Check slot availability on FUTURE_DATE
    await page.getByLabel('Cek Ketersediaan Slot').fill(FUTURE_DATE);
    await expect(page.getByText('15:00–17:00 (CONFIRMED)')).toBeVisible();
    await expect(page.getByText('Terisi (2 slot)')).toBeVisible();

    // Open Booking Drawer directly from detail page
    await page.getByRole('button', { name: 'Pesan Ruang' }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByLabel('Tanggal')).toHaveValue(FUTURE_DATE);

    // 5h (09:00-14:00 = Rp 750.000) -> preview HEMAT20 yields Rp 600.000 (>= 500k, keeps approval warning)
    await drawer.getByLabel('Jam Mulai').fill('09:00');
    await drawer.getByLabel('Jam Selesai').fill('14:00');
    await drawer.getByLabel('Jumlah Peserta').fill('4');
    await drawer.getByLabel('Keperluan Meeting').fill('Sprint Planning Q4');

    // Invalid voucher error via Terapkan
    await drawer.getByLabel('Kode Voucher').fill('EXPIRED10');
    await drawer.getByRole('button', { name: 'Terapkan' }).click();
    await expect(drawer.getByRole('alert')).toContainText('Voucher sudah kedaluwarsa');

    // Valid HEMAT20 preview (750k -> 600k: effective total still >= 500k -> warning visible)
    await drawer.getByLabel('Kode Voucher').fill('HEMAT20');
    await drawer.getByRole('button', { name: 'Terapkan' }).click();
    await expect(drawer).toContainText('Voucher HEMAT20 diterapkan');
    await expect(drawer).toContainText('-Rp 150.000');
    await expect(drawer).toContainText('Rp 600.000');
    await expect(drawer).toContainText('PENDING_APPROVAL');

    // Switch to 4h (09:00-13:00 = 600k): before preview warning visible; after HEMAT20 (480k) warning hides!
    await drawer.getByRole('button', { name: '4 Jam' }).click();
    await expect(drawer).toContainText('PENDING_APPROVAL');
    await drawer.getByRole('button', { name: 'Terapkan' }).click();
    await expect(drawer).toContainText('-Rp 120.000');
    await expect(drawer).toContainText('Rp 480.000');
    await expect(drawer).not.toContainText('PENDING_APPROVAL');

    // Submit booking & verify receipt shows bookingCode & purpose
    await drawer.getByRole('button', { name: 'Buat Booking' }).click();
    await expect(drawer.getByRole('status')).toContainText('Booking berhasil dibuat');
    await expect(drawer.getByRole('status')).toContainText('CONFIRMED');
    await expect(drawer).toContainText('Sprint Planning Q4');
    const codeText = (await drawer.locator('strong').filter({ hasText: /^BK-/ }).textContent()) ?? '';
    expect(codeText).toMatch(/^BK-[A-F0-9]{6}$/);

    await drawer.getByRole('button', { name: 'Tutup' }).last().click();
    await expect(drawer).toBeHidden();

    // Detail page slots refreshed automatically with new booking
    await expect(page.getByText('09:00–13:00 (CONFIRMED)')).toBeVisible();

    // Navigate to /bookings to inspect Detail modal, Cancel modal & Riwayat Saldo ledger
    await page
      .getByRole('navigation', { name: 'Navigasi utama' })
      .getByRole('link', { name: 'Booking Saya' })
      .click();
    await expect(page).toHaveURL(/\/bookings$/);

    const card = page.getByRole('article').filter({ hasText: codeText });
    await expect(card).toContainText('Sprint Planning Q4');

    // Open Detail modal
    await card.getByRole('button', { name: 'Detail' }).click();
    const detailDialog = page.getByRole('dialog', { name: 'Detail Booking' });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog).toContainText(codeText);
    await expect(detailDialog).toContainText('Sprint Planning Q4');
    await expect(detailDialog).toContainText('Rp 480.000');
    await detailDialog.getByRole('button', { name: 'Tutup' }).last().click();
    await expect(detailDialog).toBeHidden();

    // Cancel booking & verify Riwayat Saldo ledger
    await card.getByRole('button', { name: 'Batalkan' }).click();
    const cancelDialog = page.getByRole('dialog', { name: 'Batalkan booking ini?' });
    await cancelDialog.getByRole('button', { name: 'Ya, Batalkan' }).click();
    await expect(cancelDialog).toBeHidden();
    await expect(page.getByRole('status')).toContainText('Booking dibatalkan');

    const ledger = page.getByRole('region', { name: 'Riwayat Saldo' });
    await expect(ledger).toBeVisible();
    await expect(ledger).toContainText('Saldo Awal');
    await expect(ledger).toContainText('+Rp 1.000.000');
    await expect(ledger).toContainText('Pembayaran Booking');
    await expect(ledger).toContainText('-Rp 480.000');
    await expect(ledger).toContainText('Refund Pembatalan');
    await expect(ledger).toContainText('+Rp 480.000');
    await expect(ledger).toContainText('Saldo: Rp 700.000');
  });

  test('Approvals v2.0.0: Cari Pengajuan search bar, bookingCode & purpose in table, Detail modal, Reject refund ledger', async ({
    page,
    playwright,
    baseURL,
    sandboxId,
    memberApi,
  }) => {
    // Seed 2 PENDING_APPROVAL bookings from 2 members so search & ledger can both be verified
    const b1Res = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 10,
        purpose: 'Townhall Engineering Q4',
        voucherCode: 'HEMAT20',
      },
    });
    expect(b1Res.status()).toBe(201);
    const b1 = await b1Res.json();

    const anonCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    const m2Login = await anonCtx.post('/auth/login', {
      data: { email: 'member2@twe.test', password: 'Password123!' },
    });
    expect(m2Login.status()).toBe(200);
    const { token: m2Token } = (await m2Login.json()) as { token: string };
    await anonCtx.dispose();

    const m2Ctx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': sandboxId,
        Authorization: `Bearer ${m2Token}`,
      },
    });
    const b2Res = await m2Ctx.post('/bookings', {
      data: {
        spaceId: 'space-bdg-braga',
        date: FUTURE_DATE,
        startTime: '13:00',
        endTime: '15:00',
        attendees: 6,
        purpose: 'Review Kontrak Vendor',
      },
    });
    expect(b2Res.status()).toBe(201);
    const b2 = await b2Res.json();
    await m2Ctx.dispose();

    // Login as APPROVER
    await page.goto('/login');
    await page.getByLabel('Email').fill('approver@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/approvals$/);

    const rowB1 = page.getByRole('row').filter({ hasText: b1.bookingCode });
    const rowB2 = page.getByRole('row').filter({ hasText: b2.bookingCode });
    await expect(rowB1).toContainText('Townhall Engineering Q4');
    await expect(rowB2).toContainText('Review Kontrak Vendor');

    // Search by purpose
    await page.getByLabel('Cari Pengajuan').fill('Townhall');
    await page.getByRole('button', { name: 'Cari', exact: true }).click();
    await expect(rowB1).toBeVisible();
    await expect(rowB2).toBeHidden();

    // Reset & search by bookingCode
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(rowB2).toBeVisible();

    await page.getByLabel('Cari Pengajuan').fill(b2.bookingCode);
    await page.getByRole('button', { name: 'Cari', exact: true }).click();
    await expect(rowB2).toBeVisible();
    await expect(rowB1).toBeHidden();

    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(rowB1).toBeVisible();

    // Detail modal in /approvals
    await rowB1.getByRole('button', { name: 'Detail' }).click();
    const detailDialog = page.getByRole('dialog', { name: 'Detail Pengajuan Booking' });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog).toContainText(b1.bookingCode);
    await expect(detailDialog).toContainText('Townhall Engineering Q4');
    await expect(detailDialog).toContainText('Budi Santoso');
    await detailDialog.getByRole('button', { name: 'Tutup' }).last().click();
    await expect(detailDialog).toBeHidden();

    // Reject b1 and Approve b2
    await rowB1.getByRole('button', { name: 'Reject' }).click();
    const rejectDialog = page.getByRole('dialog', { name: 'Tolak Booking' });
    await rejectDialog.getByLabel('Alasan penolakan').fill('Anggaran dialihkan ke Q1');
    await rejectDialog.getByRole('button', { name: 'Tolak Booking' }).click();
    await expect(rejectDialog).toBeHidden();
    await expect(page.getByRole('status')).toContainText('REJECTED');

    await rowB2.getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByRole('status')).toContainText('CONFIRMED');

    // Login as member1 -> check Refund Penolakan in Riwayat Saldo ledger
    await page.getByRole('button', { name: /Andi Wijaya/i }).click();
    await page.getByRole('button', { name: 'Keluar' }).click();
    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page
      .getByRole('navigation', { name: 'Navigasi utama' })
      .getByRole('link', { name: 'Booking Saya' })
      .click();

    const ledger = page.getByRole('region', { name: 'Riwayat Saldo' });
    await expect(ledger).toContainText('Refund Penolakan');
    await expect(ledger).toContainText('+Rp 560.000');
    await expect(ledger).toContainText('Saldo: Rp 1.000.000');
  });
});
