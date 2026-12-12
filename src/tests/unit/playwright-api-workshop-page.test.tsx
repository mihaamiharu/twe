import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import commonEn from '@/lib/i18n/resources/en/common.json';
import commonId from '@/lib/i18n/resources/id/common.json';
import workshopsEn from '@/lib/i18n/resources/en/workshops.json';
import workshopsId from '@/lib/i18n/resources/id/workshops.json';
import { PlaywrightApiWorkshopPage } from '@/routes/$locale/workshops/playwright-api';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const nextKey = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return collectKeys(value as Record<string, unknown>, nextKey);
      }
      return [nextKey];
    })
    .sort();
}

describe('Ngulik Playwright API Cohort Page', () => {
  afterEach(() => {
    cleanup();
  });

  describe('Bilingual i18n parity and locked cohort positioning', () => {
    it('maintains matching key structures in en and id for workshops and common navigation', () => {
      expect(collectKeys(workshopsEn)).toEqual(collectKeys(workshopsId));
      expect(collectKeys(commonEn)).toEqual(collectKeys(commonId));
    });

    it('includes Ngulik Playwright API, Swagger, expect.poll, Rp 500k refundable deposit, $20 AI sub, and Webhook coverage without Lab 001 hero branding', () => {
      const serializedEn = JSON.stringify(workshopsEn);
      const serializedId = JSON.stringify(workshopsId);

      for (const marker of [
        'Ngulik Playwright API',
        'Swagger',
        'expect.poll',
        '500',
        '$20',
      ]) {
        expect(serializedEn).toContain(marker);
        expect(serializedId).toContain(marker);
      }

      expect(serializedEn.toLowerCase()).toContain('webhook');
      expect(serializedId.toLowerCase()).toContain('webhook');
      expect(workshopsEn.playwrightApi.hero.eyebrow).not.toContain('Lab 001');
      expect(workshopsId.playwrightApi.hero.eyebrow).not.toContain('Lab 001');
      expect(workshopsEn.playwrightApi.seo.title).not.toContain('Lab 001');
      expect(workshopsId.playwrightApi.seo.title).not.toContain('Lab 001');

      const lowerEn = serializedEn.toLowerCase();
      const lowerId = serializedId.toLowerCase();
      for (const banned of ['codegen', 'zero-coding', 'zero coding', 'nol coding']) {
        expect(lowerEn).not.toContain(banned);
        expect(lowerId).not.toContain(banned);
      }
    });
  });

  describe('PlaywrightApiWorkshopPage rendering', () => {
    it('renders hero, seat application form, commitment policy, all 8 curriculum sessions, 4 practice API groups, and trilogy roadmap', () => {
      render(<PlaywrightApiWorkshopPage />);

      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
        'playwrightApi.hero.title',
      );
      expect(screen.getByTestId('playwright-api-workshop-signup')).toBeTruthy();
      expect(
        screen.getByTestId('playwright-api-commitment-policy'),
      ).toBeTruthy();

      for (const cardKey of ['deposit', 'aiSub', 'refundRule']) {
        expect(
          screen.getByText(`playwrightApi.commitment.cards.${cardKey}.title`),
        ).toBeTruthy();
      }

      for (const blockKey of [
        'block1',
        'block2',
        'block3',
        'block4',
        'block5',
        'block6',
        'block7',
        'block8',
      ]) {
        expect(
          screen.getByText(
            `playwrightApi.curriculum.blocks.${blockKey}.title`,
          ),
        ).toBeTruthy();
      }

      for (const groupKey of ['auth', 'catalog', 'orders', 'advanced']) {
        expect(
          screen.getByText(
            `playwrightApi.practiceApi.groups.${groupKey}.title`,
          ),
        ).toBeTruthy();
      }

      for (const toolKey of ['playwrightApi', 'playwrightWeb', 'maestro']) {
        expect(
          screen.getByText(`playwrightApi.trilogy.items.${toolKey}.tool`),
        ).toBeTruthy();
      }
    });
  });
});
