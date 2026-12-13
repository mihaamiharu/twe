import type { APIRequestContext, BrowserContext, Page } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://localhost:3000';

export function getE2EAdminCredentials(): {
  email: string;
  password: string;
} {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD must be set by the disposable E2E runner before an admin test runs.',
    );
  }

  return { email, password };
}

export async function loginViaApi(
  context: BrowserContext,
  request: APIRequestContext,
  page?: Page,
  email?: string,
  password?: string,
) {
  const usesDisposableUser = email === undefined && password === undefined;
  if (!usesDisposableUser && (!email || !password)) {
    throw new Error('Explicit E2E login requires both email and password.');
  }
  const seedSecret = process.env.E2E_SECRET;
  if (usesDisposableUser && !seedSecret) {
    throw new Error(
      'E2E_SECRET is missing. Run bun run test:e2e to create an isolated test environment.',
    );
  }
  const userSuffix = crypto.randomUUID();
  const resolvedEmail = usesDisposableUser
    ? `kikkawa23+${userSuffix}@example.com`
    : email;
  const resolvedPassword = usesDisposableUser
    ? `e2e-password-${userSuffix}`
    : password;

  const requester = page ? page.request : request;

  // Default authenticated tests mutate progress. Give each test its own
  // disposable account so parallel tests cannot change each other's state.
  if (usesDisposableUser && seedSecret) {
    const seedResponse = await requester.post(`${baseURL}/api/test/seed-user`, {
      headers: {
        'content-type': 'application/json',
        'x-e2e-secret': seedSecret,
      },
      data: {
        email: resolvedEmail,
        password: resolvedPassword,
        name: 'kikkawa23',
      },
    });

    if (!seedResponse.ok()) {
      const text = await seedResponse.text();
      throw new Error(`E2E user seed failed: ${seedResponse.status()} ${text}`);
    }
  }

  if (page) {
    await page.goto(`${baseURL}/en/login`);
    await page.waitForLoadState('domcontentloaded');
  }

  const response = await requester.post(`${baseURL}/api/auth/sign-in/email`, {
    headers: {
      'content-type': 'application/json',
      origin: baseURL,
      referer: `${baseURL}/en/login`,
    },
    data: { email: resolvedEmail, password: resolvedPassword },
  });

  if (!response.ok()) {
    const text = await response.text();
    throw new Error(`API Login failed: ${response.status()} ${text}`);
  }

  if (!page) {
    const responseHeaders = response.headersArray();
    const setCookieHeaders = responseHeaders.filter(
      (h) => h.name.toLowerCase() === 'set-cookie',
    );
    const cookiesToAdd = setCookieHeaders.flatMap((header) => {
      const cookiePair = header.value.split(';')[0];
      if (cookiePair === undefined) return [];
      const parts = cookiePair.split('=');
      const name = parts[0];
      if (parts.length < 2 || name === undefined) return [];
      return {
        name: name.trim(),
        value: parts.slice(1).join('=').trim(),
        url: baseURL,
        httpOnly: true,
        secure: false,
        sameSite: 'Lax' as const,
      };
    });
    if (cookiesToAdd.length > 0) {
      await context.addCookies(cookiesToAdd);
    }
  }

  return response;
}
