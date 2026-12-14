import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(CURRENT_DIR, '../..');
const PORT = Number(process.env.E2E_PORT ?? 4123);
const BASE_URL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;
const SYSTEM_CHROME = '/usr/bin/google-chrome';

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    ...(fs.existsSync(SYSTEM_CHROME)
      ? { launchOptions: { executablePath: SYSTEM_CHROME } }
      : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `PORT=${PORT} DATABASE_PATH=${path.resolve(APP_ROOT, 'data/e2e-sut.sqlite')} bun src/server/index.ts`,
    cwd: APP_ROOT,
    url: `${BASE_URL}/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
