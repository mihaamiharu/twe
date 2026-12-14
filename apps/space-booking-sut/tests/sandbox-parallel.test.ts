import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Database } from 'bun:sqlite';
import { createApp } from '../src/server/app';
import { createDatabase, pruneStaleSandboxes } from '../src/server/db';
import { SEED_PASSWORD } from '../src/server/seed';

let db: Database;
let app: ReturnType<typeof createApp>;

async function callApi(
  sandboxId: string,
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {
    'X-Sandbox-Id': sandboxId,
    Accept: 'application/json',
  };
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await app.fetch(
    new Request(`http://localhost:4000${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
  );
  return { status: res.status, data: await res.json() };
}

beforeAll(() => {
  db = createDatabase(':memory:');
  app = createApp(db);
});

afterAll(() => {
  db.close();
});

describe('Parallel Sandbox Isolation (sb-1 vs sb-2)', () => {
  test('sb-1 and sb-2 reset and book identical slots concurrently without interference', async () => {
    const [reset1, reset2] = await Promise.all([
      callApi('sb-1', '/testing/reset', { method: 'POST' }),
      callApi('sb-2', '/testing/reset', { method: 'POST' }),
    ]);

    expect(reset1.status).toBe(200);
    expect(reset1.data).toEqual({ sandboxId: 'sb-1', reset: true });
    expect(reset2.status).toBe(200);
    expect(reset2.data).toEqual({ sandboxId: 'sb-2', reset: true });

    const [login1, login2] = await Promise.all([
      callApi('sb-1', '/auth/login', {
        method: 'POST',
        body: { email: 'member1@twe.test', password: SEED_PASSWORD },
      }),
      callApi('sb-2', '/auth/login', {
        method: 'POST',
        body: { email: 'member1@twe.test', password: SEED_PASSWORD },
      }),
    ]);

    expect(login1.status).toBe(200);
    expect(login2.status).toBe(200);

    const payload = {
      spaceId: 'space-jkt-sudirman',
      date: '2028-08-20',
      startTime: '10:00',
      endTime: '12:00',
      attendees: 10,
      voucherCode: 'HEMAT20',
    };

    // Both sandboxes book the EXACT SAME space/date/time in parallel -> both must succeed (201), zero 409!
    const [book1, book2] = await Promise.all([
      callApi('sb-1', '/bookings', { method: 'POST', token: login1.data.token, body: payload }),
      callApi('sb-2', '/bookings', { method: 'POST', token: login2.data.token, body: payload }),
    ]);

    expect(book1.status).toBe(201);
    expect(book2.status).toBe(201);

    // Reset ONLY sb-1 -> sb-1 becomes clean while sb-2 retains its booking and reduced wallet!
    const resetOnly1 = await callApi('sb-1', '/testing/reset', { method: 'POST' });
    expect(resetOnly1.status).toBe(200);

    const [sb1Bookings, sb2Bookings, sb1Me, sb2Me] = await Promise.all([
      callApi('sb-1', '/bookings', { token: login1.data.token }),
      callApi('sb-2', '/bookings', { token: login2.data.token }),
      callApi('sb-1', '/auth/me', { token: login1.data.token }),
      callApi('sb-2', '/auth/me', { token: login2.data.token }),
    ]);

    expect(sb1Bookings.status).toBe(200);
    expect(sb1Bookings.data.items).toHaveLength(0);
    expect(sb1Me.data.user.walletBalance).toBe(1_000_000);

    expect(sb2Bookings.status).toBe(200);
    expect(sb2Bookings.data.items).toHaveLength(1);
    expect(sb2Bookings.data.items[0].id).toBe(book2.data.id);
    expect(sb2Me.data.user.walletBalance).toBe(440_000);
  });

  test('pruneStaleSandboxes removes expired worker sandboxes while keeping default and fresh sandboxes', async () => {
    const staleId = 'sb-stale-cleanup';
    const freshId = 'sb-fresh-keep';

    await Promise.all([
      callApi('default', '/testing/reset', { method: 'POST' }),
      callApi(staleId, '/testing/reset', { method: 'POST' }),
      callApi(freshId, '/testing/reset', { method: 'POST' }),
    ]);

    const staleLogin = await callApi(staleId, '/auth/login', {
      method: 'POST',
      body: { email: 'member1@twe.test', password: SEED_PASSWORD },
    });
    expect(staleLogin.status).toBe(200);

    const staleBooking = await callApi(staleId, '/bookings', {
      method: 'POST',
      token: staleLogin.data.token,
      body: {
        spaceId: 'space-jkt-sudirman',
        date: '2028-09-10',
        startTime: '09:00',
        endTime: '11:00',
        attendees: 6,
      },
    });
    expect(staleBooking.status).toBe(201);

    const expiredAt = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    db.query('UPDATE sandboxes SET seeded_at = ? WHERE sandbox_id IN (?, ?)').run(expiredAt, 'default', staleId);

    const prunedCount = pruneStaleSandboxes(db, 24);
    expect(prunedCount).toBe(1);

    const remainingSandboxes = db
      .query<{ sandbox_id: string }, []>('SELECT sandbox_id FROM sandboxes')
      .all()
      .map((row) => row.sandbox_id);

    expect(remainingSandboxes).toContain('default');
    expect(remainingSandboxes).toContain(freshId);
    expect(remainingSandboxes).not.toContain(staleId);

    const staleUsers = db.query<{ count: number }, [string]>('SELECT COUNT(*) as count FROM users WHERE sandbox_id = ?').get(staleId);
    const staleBookings = db.query<{ count: number }, [string]>('SELECT COUNT(*) as count FROM bookings WHERE sandbox_id = ?').get(staleId);
    const staleNotifications = db
      .query<{ count: number }, [string]>('SELECT COUNT(*) as count FROM notifications WHERE sandbox_id = ?')
      .get(staleId);
    const staleWalletTx = db
      .query<{ count: number }, [string]>('SELECT COUNT(*) as count FROM wallet_transactions WHERE sandbox_id = ?')
      .get(staleId);

    expect(staleUsers?.count).toBe(0);
    expect(staleBookings?.count).toBe(0);
    expect(staleNotifications?.count).toBe(0);
    expect(staleWalletTx?.count).toBe(0);
  });
});
