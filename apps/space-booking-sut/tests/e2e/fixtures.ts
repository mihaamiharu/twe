import { test as base, expect, type APIRequestContext } from '@playwright/test';

export interface HybridFixtures {
  sandboxId: string;
  memberApi: APIRequestContext;
  approverApi: APIRequestContext;
}

export const test = base.extend<HybridFixtures>({
  sandboxId: async ({}, use, testInfo) => {
    const id = `e2e-w${testInfo.parallelIndex}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    await use(id);
  },

  // Attach X-Sandbox-Id to the browser context so API seeding and Web UI share the exact same sandbox
  context: async ({ browser, baseURL, sandboxId }, use) => {
    const context = await browser.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': sandboxId,
      },
    });
    await use(context);
    await context.close();
  },

  memberApi: async ({ playwright, baseURL, sandboxId }, use) => {
    const anonCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    const resetRes = await anonCtx.post('/testing/reset');
    expect(resetRes.status()).toBe(200);

    const loginRes = await anonCtx.post('/auth/login', {
      data: { email: 'member1@twe.test', password: 'Password123!' },
    });
    expect(loginRes.status()).toBe(200);
    const { token } = (await loginRes.json()) as { token: string };
    await anonCtx.dispose();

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
    // Depend on memberApi so /testing/reset runs before approver logs in
    void memberApi;
    const anonCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Sandbox-Id': sandboxId },
    });
    const loginRes = await anonCtx.post('/auth/login', {
      data: { email: 'approver@twe.test', password: 'Password123!' },
    });
    expect(loginRes.status()).toBe(200);
    const { token } = (await loginRes.json()) as { token: string };
    await anonCtx.dispose();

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
