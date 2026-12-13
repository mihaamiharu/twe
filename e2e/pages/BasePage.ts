import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export abstract class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(path: string) {
    await this.page.goto(path);
  }

  async waitForUrl(url: string | RegExp) {
    await this.page.waitForURL(url);
  }

  async waitForHydration(timeout = 20_000) {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.page.locator('body')).toHaveAttribute(
      'data-app-hydrated',
      'true',
      { timeout },
    );
  }
}
