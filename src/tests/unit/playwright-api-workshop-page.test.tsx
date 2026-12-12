import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import commonEn from '@/lib/i18n/resources/en/common.json';
import commonId from '@/lib/i18n/resources/id/common.json';
import workshopsId from '@/lib/i18n/resources/id/workshops.json';
import { BASE_URL, createSeoHead } from '@/lib/seo';
import {
  isWorkshopLocaleEnabled,
  PlaywrightApiWorkshopPage,
} from '@/routes/$locale/workshops/playwright-api';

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

describe('Ngulik Playwright API Cohort Page (Indonesian-only)', () => {
  afterEach(() => {
    cleanup();
  });

  describe('Indonesian-only locale gating and SEO', () => {
    it('disables English workshop route and removes en/workshops.json while keeping common navigation parity', () => {
      expect(
        existsSync(
          resolve(process.cwd(), 'src/lib/i18n/resources/en/workshops.json'),
        ),
      ).toBe(false);
      expect(collectKeys(commonEn)).toEqual(collectKeys(commonId));

      expect(isWorkshopLocaleEnabled('id')).toBe(true);
      expect(isWorkshopLocaleEnabled('en')).toBe(false);
    });

    it('emits Indonesian-only canonical and alternate SEO links without /en hreflang or og:locale:alternate', () => {
      const head = createSeoHead({
        title: workshopsId.playwrightApi.seo.title,
        description: workshopsId.playwrightApi.seo.description,
        path: '/workshops/playwright-api',
        locale: 'id',
        supportedLocales: ['id'],
      });

      expect(head.meta).toContainEqual({
        property: 'og:locale',
        content: 'id_ID',
      });
      expect(
        head.meta.some((item) => item['property'] === 'og:locale:alternate'),
      ).toBe(false);
      expect(head.links).toContainEqual({
        rel: 'canonical',
        href: `${BASE_URL}/id/workshops/playwright-api`,
      });
      expect(head.links).toContainEqual({
        rel: 'alternate',
        hrefLang: 'id',
        href: `${BASE_URL}/id/workshops/playwright-api`,
      });
      expect(
        head.links.some((link) => link['hrefLang'] === 'en'),
      ).toBe(false);
    });
  });

  describe('Indonesian i18n content and wording guards', () => {
    it('includes Ngulik Playwright API, Swagger, expect.poll, Rp 500k refundable deposit, $20 AI sub, and Webhook without banned wording', () => {
      const serializedId = JSON.stringify(workshopsId);

      for (const marker of [
        'Ngulik Playwright API',
        'Swagger',
        'expect.poll',
        '500',
        '$20',
      ]) {
        expect(serializedId).toContain(marker);
      }

      expect(serializedId.toLowerCase()).toContain('webhook');
      expect(workshopsId.playwrightApi.hero.eyebrow).not.toContain('Lab 001');
      expect(workshopsId.playwrightApi.seo.title).not.toContain('Lab 001');

      const lowerId = serializedId.toLowerCase();
      for (const banned of [
        'codegen',
        'zero-coding',
        'zero coding',
        'nol coding',
      ]) {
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
