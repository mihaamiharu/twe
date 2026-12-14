import { expect, test } from '../../fixtures/auth.fixture';
import { ApprovalsPage } from '../../pages/ApprovalsPage';
import { LoginPage } from '../../pages/LoginPage';

test.describe('Web Hybrid — Multi-Role Approval Flow (Sesi 5)', () => {
  test('Seed booking >= Rp 500.000 via memberApi -> Approve via Web UI -> verify API & notifikasi', async ({
    page,
    memberApi,
  }) => {
    const createRes = await memberApi.post('/bookings', {
      data: {
        spaceId: 'space-jkt-sudirman',
        date: '2028-11-20',
        startTime: '10:00',
        endTime: '12:00',
        attendees: 10,
      },
    });
    expect(createRes.status()).toBe(201);
    const seeded = await createRes.json();
    expect(seeded.status).toBe('PENDING_APPROVAL');

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(
      process.env.APPROVER_EMAIL ?? 'approver@twe.test',
      process.env.APPROVER_PASSWORD ?? 'Password123!',
    );

    await expect(page).toHaveURL(/\/approvals$/);
    const approvalsPage = new ApprovalsPage(page);
    await approvalsPage.approve('Auditorium Sudirman');

    await expect(page.getByRole('status')).toContainText('CONFIRMED');

    const verifyRes = await memberApi.get(`/bookings/${seeded.id}`);
    expect(verifyRes.status()).toBe(200);
    expect((await verifyRes.json()).status).toBe('CONFIRMED');

    const notifRes = await memberApi.get('/notifications');
    expect(notifRes.status()).toBe(200);
    const notifBody = await notifRes.json();
    expect(
      notifBody.items.some(
        (n: { type: string; bookingId: string | null }) =>
          n.type === 'BOOKING_APPROVED' && n.bookingId === seeded.id,
      ),
    ).toBe(true);
  });
});
