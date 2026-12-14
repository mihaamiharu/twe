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
});
