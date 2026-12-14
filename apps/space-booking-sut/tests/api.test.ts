import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import type { Database } from 'bun:sqlite';
import { createApp } from '../src/server/app';
import { createDatabase } from '../src/server/db';
import { SEED_PASSWORD } from '../src/server/seed';

let db: Database;
let app: ReturnType<typeof createApp>;

const SANDBOX = 'api-suite-main';
const FUTURE_DATE = '2028-06-15';

async function req(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    sandboxId?: string;
    headers?: Record<string, string>;
  } = {},
) {
  const headers: Record<string, string> = {
    'X-Sandbox-Id': options.sandboxId ?? SANDBOX,
    ...(options.headers ?? {}),
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await app.fetch(
    new Request(`http://localhost:4000${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
  );

  const contentType = res.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

async function login(email: string, sandboxId = SANDBOX): Promise<{ token: string; user: any }> {
  const res = await req('/auth/login', {
    method: 'POST',
    sandboxId,
    body: { email, password: SEED_PASSWORD },
  });
  expect(res.status).toBe(200);
  return res.data;
}

beforeAll(() => {
  db = createDatabase(':memory:');
  app = createApp(db);
});

afterAll(() => {
  db.close();
});

beforeEach(async () => {
  const reset = await req('/testing/reset', { method: 'POST' });
  expect(reset.status).toBe(200);
});

describe('System, OpenAPI & Content Negotiation', () => {
  test('GET /health, /openapi.json, /docs, and 404 fallback', async () => {
    const health = await req('/health');
    expect(health.status).toBe(200);
    expect(health.data).toEqual({ status: 'ok' });

    const openapi = await req('/openapi.json');
    expect(openapi.status).toBe(200);
    expect(openapi.data.openapi).toBe('3.0.3');
    expect(openapi.data.paths['/bookings']).toBeDefined();
    expect(openapi.data.paths['/health'].get.parameters).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'X-Sandbox-Id', in: 'header' })]),
    );
    expect(openapi.data.paths['/health'].get.responses['422']).toBeDefined();

    const docs = await req('/docs');
    expect(docs.status).toBe(200);
    expect(typeof docs.data).toBe('string');
    expect(docs.data).toContain('swagger-ui');

    const notFound = await req('/endpoint-tidak-ada', {
      headers: { Accept: 'application/json' },
    });
    expect(notFound.status).toBe(404);
    expect(notFound.data.message).toBeTruthy();
  });

  test('POST /testing/reset runs in <100ms and rejects invalid X-Sandbox-Id with 422', async () => {
    const start = performance.now();
    const res = await req('/testing/reset', { method: 'POST', sandboxId: 'perf-check' });
    const elapsedMs = performance.now() - start;

    expect(res.status).toBe(200);
    expect(res.data).toEqual({ sandboxId: 'perf-check', reset: true });
    expect(elapsedMs).toBeLessThan(100);

    const invalid = await req('/health', { sandboxId: 'bad sandbox/../../' });
    expect(invalid.status).toBe(422);
    expect(invalid.data.errors['X-Sandbox-Id']).toBeDefined();
  });

  test('GET /spaces serves JSON for API clients and HTML for browser navigation', async () => {
    const apiRes = await req('/spaces', { headers: { Accept: '*/*' } });
    expect(apiRes.status).toBe(200);
    expect(Array.isArray(apiRes.data.items)).toBe(true);

    const htmlRes = await req('/spaces', {
      headers: { Accept: 'text/html,application/xhtml+xml', 'Sec-Fetch-Mode': 'navigate' },
    });
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get('content-type')).toContain('text/html');
    expect(String(htmlRes.data)).toContain(`content="${SANDBOX}"`);
  });
});

describe('Auth & RBAC (200, 201, 401, 403, 409, 422)', () => {
  test('register new member (201), duplicate email (409), invalid payload (422)', async () => {
    const created = await req('/auth/register', {
      method: 'POST',
      body: { name: 'Rina Putri', email: 'rina@twe.test', password: 'Password123!' },
    });
    expect(created.status).toBe(201);
    expect(created.data.token).toBeTruthy();
    expect(created.data.user.role).toBe('MEMBER');
    expect(created.data.user.walletBalance).toBe(1_000_000);

    const dup = await req('/auth/register', {
      method: 'POST',
      body: { name: 'Rina Dup', email: 'RINA@twe.test', password: 'Password123!' },
    });
    expect(dup.status).toBe(409);

    const invalid = await req('/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'bukan-email', password: '123' },
    });
    expect(invalid.status).toBe(422);
    expect(invalid.data.errors.name).toBeDefined();
    expect(invalid.data.errors.email).toBeDefined();
    expect(invalid.data.errors.password).toBeDefined();
  });

  test('concurrent duplicate registration returns [201, 409] without 500 race', async () => {
    const payload = {
      name: 'Race User',
      email: 'race@twe.test',
      password: 'Password123!',
    };
    const [r1, r2] = await Promise.all([
      req('/auth/register', { method: 'POST', body: payload }),
      req('/auth/register', { method: 'POST', body: payload }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const conflictRes = r1.status === 409 ? r1 : r2;
    expect(conflictRes.data.message).toBe('Email sudah terdaftar.');
  });

  test('login wrong credentials -> 401; /auth/me without/invalid/cross-sandbox token -> 401', async () => {
    const wrong = await req('/auth/login', {
      method: 'POST',
      body: { email: 'member1@twe.test', password: 'WrongPassword!' },
    });
    expect(wrong.status).toBe(401);

    const noToken = await req('/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await req('/auth/me', { token: 'invalid.jwt.token' });
    expect(badToken.status).toBe(401);

    const member1 = await login('member1@twe.test');
    const me = await req('/auth/me', { token: member1.token });
    expect(me.status).toBe(200);
    expect(me.data.user.email).toBe('member1@twe.test');
    expect(me.data.user.walletBalance).toBe(1_000_000);

    // Cross-sandbox token rejected
    const cross = await req('/auth/me', { token: member1.token, sandboxId: 'other-sandbox' });
    expect(cross.status).toBe(401);
  });
});

describe('Spaces Catalog & Filters', () => {
  test('GET /spaces supports city, minCapacity, date, q and returns 422 on invalid query', async () => {
    const jkt = await req('/spaces?city=Jakarta&minCapacity=10');
    expect(jkt.status).toBe(200);
    expect(jkt.data.items).toHaveLength(1);
    expect(jkt.data.items[0].id).toBe('space-jkt-sudirman');

    const search = await req('/spaces?q=Malioboro');
    expect(search.status).toBe(200);
    expect(search.data.items).toHaveLength(1);
    expect(search.data.items[0].city).toBe('Yogyakarta');

    const badCap = await req('/spaces?minCapacity=abc');
    expect(badCap.status).toBe(422);

    const badDate = await req('/spaces?date=2028-02-30');
    expect(badDate.status).toBe(422);

    const detail = await req('/spaces/space-jkt-merdeka');
    expect(detail.status).toBe(200);
    expect(detail.data.name).toBe('Ruang Merdeka');

    const missing = await req('/spaces/space-tidak-ada');
    expect(missing.status).toBe(404);
  });
});

describe('Bookings, Vouchers (5 DDT), Double-Booking, IDOR, Approval & Rollback', () => {
  test('booking < Rp 500.000 -> CONFIRMED; >= Rp 500.000 -> PENDING_APPROVAL + notifications', async () => {
    const member1 = await login('member1@twe.test');
    const approver = await login('approver@twe.test');

    // < 500k: Ruang Merdeka 2h = 300k
    const low = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 4,
      },
    });
    expect(low.status).toBe(201);
    expect(low.data.status).toBe('CONFIRMED');
    expect(low.data.totalAmount).toBe(300_000);

    // Exact boundary 500k: Boardroom Braga 2h = 500k -> PENDING_APPROVAL
    const high = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-bdg-braga',
        date: FUTURE_DATE,
        startTime: '13:00',
        endTime: '15:00',
        attendees: 8,
      },
    });
    expect(high.status).toBe(201);
    expect(high.data.status).toBe('PENDING_APPROVAL');
    expect(high.data.totalAmount).toBe(500_000);

    // Wallet reduced by 800k -> 200k left
    const me = await req('/auth/me', { token: member1.token });
    expect(me.data.user.walletBalance).toBe(200_000);

    // Notifications created for MEMBER (2) and APPROVER (1)
    const memberNotif = await req('/notifications', { token: member1.token });
    expect(memberNotif.status).toBe(200);
    expect(memberNotif.data.unreadCount).toBe(2);

    const approverNotif = await req('/notifications', { token: approver.token });
    expect(approverNotif.status).toBe(200);
    expect(approverNotif.data.unreadCount).toBe(1);
    expect(approverNotif.data.items[0].bookingId).toBe(high.data.id);
  });

  test('5 Voucher DDT scenarios: HEMAT20, EXPIRED10, HABIS50, MIN1JT, TIDAKADA', async () => {
    const member1 = await login('member1@twe.test');

    // 1. Valid HEMAT20 (20% off 300k = 60k discount -> 240k)
    const validRes = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 4,
        voucherCode: 'hemat20',
      },
    });
    expect(validRes.status).toBe(201);
    expect(validRes.data.voucherCode).toBe('HEMAT20');
    expect(validRes.data.discount).toBe(60_000);
    expect(validRes.data.totalAmount).toBe(240_000);

    // 2–5. 4 invalid voucher scenarios -> 422
    const invalidCases = [
      { code: 'EXPIRED10', expectedMsg: 'kedaluwarsa' },
      { code: 'HABIS50', expectedMsg: 'habis' },
      { code: 'MIN1JT', expectedMsg: 'Minimal transaksi' },
      { code: 'TIDAKADA', expectedMsg: 'tidak ditemukan' },
    ];

    for (const [idx, tc] of invalidCases.entries()) {
      const res = await req('/bookings', {
        method: 'POST',
        token: member1.token,
        body: {
          spaceId: 'space-jkt-merdeka',
          date: FUTURE_DATE,
          startTime: `${12 + idx}:00`,
          endTime: `${14 + idx}:00`,
          attendees: 2,
          voucherCode: tc.code,
        },
      });
      expect(res.status).toBe(422);
      expect(res.data.message.toLowerCase()).toContain(tc.expectedMsg.toLowerCase());
      expect(res.data.errors.voucherCode).toBeDefined();
    }
  });

  test('booking validations (422), missing space (404), double-booking (409), back-to-back allowed (201)', async () => {
    const member1 = await login('member1@twe.test');
    const member2 = await login('member2@twe.test');
    const approver = await login('approver@twe.test');

    // APPROVER cannot book (403)
    const approverBook = await req('/bookings', {
      method: 'POST',
      token: approver.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '10:00',
        attendees: 2,
      },
    });
    expect(approverBook.status).toBe(403);

    // Missing space (404)
    const noSpace = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-ghost',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '10:00',
        attendees: 2,
      },
    });
    expect(noSpace.status).toBe(404);

    // Past date, endTime <= startTime, attendees > capacity, insufficient wallet -> 422
    const past = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: '2020-01-01',
        startTime: '09:00',
        endTime: '10:00',
        attendees: 2,
      },
    });
    expect(past.status).toBe(422);

    const badTime = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '14:00',
        endTime: '12:00',
        attendees: 2,
      },
    });
    expect(badTime.status).toBe(422);

    const overCap = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '10:00',
        attendees: 99,
      },
    });
    expect(overCap.status).toBe(422);

    const lowWallet = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '12:00', // 3h * 350k = 1.05M > 1M
        attendees: 10,
      },
    });
    expect(lowWallet.status).toBe(422);

    // Valid booking 09:00-11:00
    const first = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 4,
      },
    });
    expect(first.status).toBe(201);

    // Overlapping 10:00-12:00 -> 409
    const overlap = await req('/bookings', {
      method: 'POST',
      token: member2.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '10:00',
        endTime: '12:00',
        attendees: 2,
      },
    });
    expect(overlap.status).toBe(409);

    // Back-to-back 11:00-13:00 -> 201
    const adjacent = await req('/bookings', {
      method: 'POST',
      token: member2.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '11:00',
        endTime: '13:00',
        attendees: 2,
      },
    });
    expect(adjacent.status).toBe(201);

    // Spaces date filter shows bookedSlots
    const spacesWithDate = await req(`/spaces?city=Jakarta&date=${FUTURE_DATE}`);
    const merdeka = spacesWithDate.data.items.find((s: any) => s.id === 'space-jkt-merdeka');
    expect(merdeka.bookedSlots).toHaveLength(2);
  });

  test('IDOR protection (403) on bookings and notifications + Cancel atomic rollback', async () => {
    const member1 = await login('member1@twe.test');
    const member2 = await login('member2@twe.test');
    const approver = await login('approver@twe.test');

    const created = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 3,
        voucherCode: 'HEMAT20',
      },
    });
    expect(created.status).toBe(201);
    const bookingId = created.data.id;

    // IDOR: member2 cannot read or cancel member1's booking
    expect((await req(`/bookings/${bookingId}`, { token: member2.token })).status).toBe(403);
    expect(
      (await req(`/bookings/${bookingId}/cancel`, { method: 'POST', token: member2.token })).status,
    ).toBe(403);

    // APPROVER can read detail (200) but cannot cancel (403)
    expect((await req(`/bookings/${bookingId}`, { token: approver.token })).status).toBe(200);
    expect(
      (await req(`/bookings/${bookingId}/cancel`, { method: 'POST', token: approver.token }))
        .status,
    ).toBe(403);

    // IDOR on notifications
    const m1Notifs = await req('/notifications', { token: member1.token });
    const notifId = m1Notifs.data.items[0].id;
    expect(
      (await req(`/notifications/${notifId}/read`, { method: 'PATCH', token: member2.token }))
        .status,
    ).toBe(403);

    // Owner marks notification read
    const readRes = await req(`/notifications/${notifId}/read`, {
      method: 'PATCH',
      token: member1.token,
    });
    expect(readRes.status).toBe(200);
    expect(readRes.data.isRead).toBe(true);
    expect((await req('/notifications', { token: member1.token })).data.unreadCount).toBe(0);

    // Cancel via PATCH alias -> rollback wallet, voucher quota, and slot
    const cancelled = await req(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      token: member1.token,
    });
    expect(cancelled.status).toBe(200);
    expect(cancelled.data.status).toBe('CANCELLED');

    // Double cancel -> 409
    expect(
      (await req(`/bookings/${bookingId}/cancel`, { method: 'POST', token: member1.token })).status,
    ).toBe(409);

    // Wallet refunded back to 1,000,000
    expect((await req('/auth/me', { token: member1.token })).data.user.walletBalance).toBe(
      1_000_000,
    );

    // Slot is now free for re-booking AND voucher quota was restored (still 5)
    const rebook = await req('/bookings', {
      method: 'POST',
      token: member2.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 3,
        voucherCode: 'HEMAT20',
      },
    });
    expect(rebook.status).toBe(201);
  });

  test('Approve & Reject state machine (403, 409, 422) + Reject rollback (wallet, voucher, slot, notification)', async () => {
    const member1 = await login('member1@twe.test');
    const member2 = await login('member2@twe.test');
    const approver = await login('approver@twe.test');

    // Create PENDING_APPROVAL booking with HEMAT20: 700k - 140k = 560k (>= 500k)
    const b1 = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 10,
        voucherCode: 'HEMAT20',
      },
    });
    expect(b1.status).toBe(201);
    expect(b1.data.status).toBe('PENDING_APPROVAL');
    expect(b1.data.totalAmount).toBe(560_000);
    expect((await req('/auth/me', { token: member1.token })).data.user.walletBalance).toBe(440_000);

    // MEMBER cannot approve or reject -> 403
    expect(
      (await req(`/bookings/${b1.data.id}/approve`, { method: 'POST', token: member1.token }))
        .status,
    ).toBe(403);
    expect(
      (
        await req(`/bookings/${b1.data.id}/reject`, {
          method: 'POST',
          token: member1.token,
          body: { reason: 'Coba' },
        })
      ).status,
    ).toBe(403);

    // Reject without reason or whitespace -> 422
    const emptyReject = await req(`/bookings/${b1.data.id}/reject`, {
      method: 'POST',
      token: approver.token,
      body: { reason: '   ' },
    });
    expect(emptyReject.status).toBe(422);
    expect(emptyReject.data.errors.reason).toBeDefined();

    // Valid Reject -> 200 REJECTED + full rollback
    const rejected = await req(`/bookings/${b1.data.id}/reject`, {
      method: 'POST',
      token: approver.token,
      body: { reason: 'Anggaran Q2 sedang dibekukan' },
    });
    expect(rejected.status).toBe(200);
    expect(rejected.data.status).toBe('REJECTED');
    expect(rejected.data.rejectionReason).toBe('Anggaran Q2 sedang dibekukan');

    // Invalid state transition: approve/reject/cancel on REJECTED -> 409
    expect(
      (await req(`/bookings/${b1.data.id}/approve`, { method: 'POST', token: approver.token }))
        .status,
    ).toBe(409);
    expect(
      (
        await req(`/bookings/${b1.data.id}/reject`, {
          method: 'POST',
          token: approver.token,
          body: { reason: 'Lagi' },
        })
      ).status,
    ).toBe(409);

    // Verify wallet refund
    expect((await req('/auth/me', { token: member1.token })).data.user.walletBalance).toBe(
      1_000_000,
    );

    // Verify notification includes rejection reason and voucher refund wording (used HEMAT20)
    const notifs = await req('/notifications', { token: member1.token });
    expect(notifs.data.items[0].type).toBe('BOOKING_REJECTED');
    expect(notifs.data.items[0].message).toContain('Anggaran Q2 sedang dibekukan');
    expect(notifs.data.items[0].message).toContain('dan kuota voucher sudah dikembalikan.');

    // Cancel & reject without voucher omit "dan kuota voucher "
    const noVoucherCancel = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-jkt-merdeka',
        date: FUTURE_DATE,
        startTime: '14:00',
        endTime: '16:00',
        attendees: 2,
      },
    });
    expect(noVoucherCancel.status).toBe(201);
    expect(
      (
        await req(`/bookings/${noVoucherCancel.data.id}/cancel`, {
          method: 'POST',
          token: member1.token,
        })
      ).status,
    ).toBe(200);
    const afterCancelNotifs = await req('/notifications', { token: member1.token });
    expect(afterCancelNotifs.data.items[0].type).toBe('BOOKING_CANCELLED');
    expect(afterCancelNotifs.data.items[0].message).toContain('sudah dikembalikan.');
    expect(afterCancelNotifs.data.items[0].message).not.toContain('kuota voucher');

    const noVoucherReject = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-bdg-braga',
        date: FUTURE_DATE,
        startTime: '14:00',
        endTime: '16:00',
        attendees: 4,
      },
    });
    expect(noVoucherReject.status).toBe(201);
    expect(noVoucherReject.data.status).toBe('PENDING_APPROVAL');
    expect(
      (
        await req(`/bookings/${noVoucherReject.data.id}/reject`, {
          method: 'POST',
          token: approver.token,
          body: { reason: 'Jadwal bentrok internal' },
        })
      ).status,
    ).toBe(200);
    const afterRejectNotifs = await req('/notifications', { token: member1.token });
    expect(afterRejectNotifs.data.items[0].type).toBe('BOOKING_REJECTED');
    expect(afterRejectNotifs.data.items[0].message).toContain('sudah dikembalikan.');
    expect(afterRejectNotifs.data.items[0].message).not.toContain('kuota voucher');

    // Verify slot is freed & can be rebooked and then Approved
    const b2 = await req('/bookings', {
      method: 'POST',
      token: member2.token,
      body: {
        spaceId: 'space-jkt-sudirman',
        date: FUTURE_DATE,
        startTime: '09:00',
        endTime: '11:00',
        attendees: 12,
        voucherCode: 'HEMAT20',
      },
    });
    expect(b2.status).toBe(201);
    expect(b2.data.status).toBe('PENDING_APPROVAL');

    const approved = await req(`/bookings/${b2.data.id}/approve`, {
      method: 'POST',
      token: approver.token,
    });
    expect(approved.status).toBe(200);
    expect(approved.data.status).toBe('CONFIRMED');
    expect(approved.data.approvedBy).toBe('user-approver-1');

    // Approving already CONFIRMED -> 409
    expect(
      (await req(`/bookings/${b2.data.id}/approve`, { method: 'POST', token: approver.token }))
        .status,
    ).toBe(409);

    // Exhaust HEMAT20 remaining 4 quotas (1 currently used by b2 -> 4 left -> 5th attempt fails 422)
    for (let i = 0; i < 4; i += 1) {
      const res = await req('/bookings', {
        method: 'POST',
        token: member1.token,
        body: {
          spaceId: 'space-bdg-dago',
          date: `2028-07-0${i + 1}`,
          startTime: '09:00',
          endTime: '11:00', // 240k - 48k = 192k
          attendees: 3,
          voucherCode: 'HEMAT20',
        },
      });
      expect(res.status).toBe(201);
    }

    // Quota is now 0 -> 422
    const exhausted = await req('/bookings', {
      method: 'POST',
      token: member1.token,
      body: {
        spaceId: 'space-bdg-dago',
        date: '2028-07-10',
        startTime: '09:00',
        endTime: '11:00',
        attendees: 3,
        voucherCode: 'HEMAT20',
      },
    });
    expect(exhausted.status).toBe(422);
    expect(exhausted.data.message.toLowerCase()).toContain('habis');
  });
});
