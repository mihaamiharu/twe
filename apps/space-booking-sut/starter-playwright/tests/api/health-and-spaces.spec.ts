import { expect, test } from '../../fixtures/auth.fixture';

test.describe('API — Health & Katalog Ruang (Sesi 1)', () => {
  test('GET /health mengembalikan status ok', async ({ request }) => {
    const res = await request.get('/health');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  test('GET /spaces dengan filter kota Jakarta dan kapasitas minimal 10', async ({ memberApi }) => {
    const res = await memberApi.get('/spaces?city=Jakarta&minCapacity=10');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.items.length).toBeGreaterThanOrEqual(1);
    for (const space of body.items) {
      expect(space.city).toBe('Jakarta');
      expect(space.capacity).toBeGreaterThanOrEqual(10);
    }
  });
});
