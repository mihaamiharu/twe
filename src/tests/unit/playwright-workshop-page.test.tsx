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
  PlaywrightWorkshopPage,
} from '@/routes/$locale/kelas/playwright';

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

describe('Ngulik Playwright (API + Web) Cohort Page (Indonesian-only)', () => {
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
      expect(commonId.navigation.workshops).toBe('Kelas');

      expect(isWorkshopLocaleEnabled('id')).toBe(true);
      expect(isWorkshopLocaleEnabled('en')).toBe(false);
    });

    it('emits Indonesian-only canonical and alternate SEO links without /en hreflang or og:locale:alternate', () => {
      const head = createSeoHead({
        title: workshopsId.playwright.seo.title,
        description: workshopsId.playwright.seo.description,
        path: '/kelas/playwright',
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
        href: `${BASE_URL}/id/kelas/playwright`,
      });
      expect(head.links).toContainEqual({
        rel: 'alternate',
        hrefLang: 'id',
        href: `${BASE_URL}/id/kelas/playwright`,
      });
      expect(head.links.some((link) => link['hrefLang'] === 'en')).toBe(false);
    });
  });

  describe('Indonesian i18n content and wording guards', () => {
    it('includes Ngulik Playwright hybrid markers, flexible deposit wording, and AI policy without banned wording', () => {
      const serializedId = JSON.stringify(workshopsId);

      for (const marker of [
        'Ngulik Playwright',
        'Swagger',
        'API + Web',
        'Trace Viewer',
        'X-Sandbox-Id',
        '500',
        '$20',
        'Threads',
        'Coming Soon',
      ]) {
        expect(serializedId).toContain(marker);
      }

      const swaggerMatches = serializedId.match(/swagger/gi) ?? [];
      expect(swaggerMatches.length).toBeLessThanOrEqual(3);

      const commitmentText = JSON.stringify(
        workshopsId.playwright.commitment,
      ).toLowerCase();
      expect(commitmentText).toContain('tidak wajib');
      expect(commitmentText).toContain('tanpa deposit');

      expect(workshopsId.playwright.hero.eyebrow).not.toContain('Lab 001');
      expect(workshopsId.playwright.seo.title).not.toContain('Lab 001');

      const lowerId = serializedId.toLowerCase();
      for (const banned of [
        'codegen',
        'zero-coding',
        'zero coding',
        'nol coding',
        'webhook',
        '/users/me/avatar',
        'idempotency',
        'donasi',
        'telegram',
      ]) {
        expect(lowerId).not.toContain(banned);
      }
    });
  });

  describe('PlaywrightWorkshopPage rendering', () => {
    it('renders hero CTAs, commitment policy, all 8 curriculum sessions, 4 practice app groups, curation steps, application form, and 2-step series roadmap', () => {
      render(<PlaywrightWorkshopPage />);

      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
        'playwright.hero.title',
      );
      const heroCta = screen.getByRole('link', {
        name: 'playwright.hero.primaryCta',
      });
      expect(heroCta.getAttribute('href')).toBe('#daftar-batch-1');

      expect(screen.getByTestId('playwright-commitment-policy')).toBeTruthy();
      expect(
        screen.getByTestId('playwright-workshop-application-form'),
      ).toBeTruthy();

      for (const cardKey of ['deposit', 'aiSub', 'refundRule']) {
        expect(
          screen.getByText(`playwright.commitment.cards.${cardKey}.title`),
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
          screen.getByText(`playwright.curriculum.blocks.${blockKey}.title`),
        ).toBeTruthy();
      }

      for (const groupKey of [
        'authSandbox',
        'booking',
        'approval',
        'webAndBugs',
      ]) {
        expect(
          screen.getByText(`playwright.practiceApp.groups.${groupKey}.title`),
        ).toBeTruthy();
      }

      for (const stepKey of ['s1', 's2', 's3']) {
        expect(
          screen.getByText(`playwright.application.steps.${stepKey}.title`),
        ).toBeTruthy();
      }

      for (const toolKey of ['playwright', 'maestro']) {
        expect(
          screen.getByText(`playwright.series.items.${toolKey}.tool`),
        ).toBeTruthy();
      }
    });
  });
});
