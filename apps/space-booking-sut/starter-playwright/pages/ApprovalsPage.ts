import type { Locator, Page } from '@playwright/test';

export class ApprovalsPage {
  constructor(private readonly page: Page) {}

  rowFor(spaceName: string): Locator {
    return this.page.getByRole('row').filter({ hasText: spaceName });
  }

  async approve(spaceName: string) {
    await this.rowFor(spaceName).getByRole('button', { name: 'Approve' }).click();
  }

  async reject(spaceName: string, reason: string) {
    await this.rowFor(spaceName).getByRole('button', { name: 'Reject' }).click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Alasan penolakan').fill(reason);
    await dialog.getByRole('button', { name: 'Tolak Booking' }).click();
  }
}
