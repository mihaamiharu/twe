import { test as base, expect, type APIRequestContext } from '@playwright/test';

export interface SpaceBookingFixtures {
  sandboxId: string;
  memberApi: APIRequestContext;
  approverApi: APIRequestContext;
}

const MEMBER1_EMAIL = process.env.MEMBER1_EMAIL ?? 'member1@twe.test';
const MEMBER1_PASSWORD = process.env.MEMBER1_PASSWORD ?? 'Password123!';
const APPROVER_EMAIL = process.env.APPROVER_EMAIL ?? 'approver@twe.test';
const APPROVER_PASSWORD = process.env.APPROVER_PASSWORD ?? 'Password123!';

export const test = base.extend<SpaceBookingFixtures>({
  sandboxId: async ({}, use, testInfo) => {
    const id = `starter-w${testInfo.parallelIndex}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    await use(id);
  },

  context: async ({ browser, baseURL, sandboxId }, use) => {
    const context = await browser.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    await use(context);
    await context.close();
  },

  memberApi: async ({ playwright, baseURL, sandboxId }, use) => {
    const setupCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    const resetRes = await setupCtx.post('/testing/reset');
    expect(resetRes.status()).toBe(200);

    const loginRes = await setupCtx.post('/auth/login', {
      data: { email: MEMBER1_EMAIL, password: MEMBER1_PASSWORD },
    });
    expect(loginRes.status()).toBe(200);
    const { token } = (await loginRes.json()) as { token: string };
    await setupCtx.dispose();

    const memberCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': sandboxId,
        Authorization: `Bearer ${token}`,
      },
    });
    await use(memberCtx);
    await memberCtx.dispose();
  },

  approverApi: async ({ playwright, baseURL, sandboxId, memberApi }, use) => {
    void memberApi;
    const setupCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    const loginRes = await setupCtx.post('/auth/login', {
      data: { email: APPROVER_EMAIL, password: APPROVER_PASSWORD },
    });
    expect(loginRes.status()).toBe(200);
    const { token } = (await loginRes.json()) as { token: string };
    await setupCtx.dispose();

    const approverCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': sandboxId,
        Authorization: `Bearer ${token}`,
      },
    });
    await use(approverCtx);
    await approverCtx.dispose();
  },
});

export { expect };
