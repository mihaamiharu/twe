import voucherCases from '../../data/vouchers.json' with { type: 'json' };
import { expect, test } from '../../fixtures/auth.fixture';

test.describe('API — Data-Driven Testing 5 Skenario Voucher (Sesi 6)', () => {
  for (const tc of voucherCases) {
    test(tc.name, async ({ memberApi }) => {
      const res = await memberApi.post('/bookings', {
        data: {
          spaceId: 'space-jkt-merdeka',
          date: '2028-10-15',
          startTime: '09:00',
          endTime: '11:00', // subtotal Rp 300.000
          attendees: 4,
          voucherCode: tc.voucherCode,
        },
      });

      expect(res.status()).toBe(tc.expectedStatus);
      const body = await res.json();

      if (tc.expectedStatus === 201) {
        expect(body.discount).toBe(tc.expectedDiscount);
        expect(body.totalAmount).toBe(tc.expectedTotal);
        expect(body.status).toBe('CONFIRMED');
      } else {
        expect(body.message.toLowerCase()).toContain(
          (tc.expectedErrorSubstring ?? '').toLowerCase(),
        );
      }
    });
  }
});
