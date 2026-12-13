import {
  createFileRoute,
  getRouteApi,
  Link,
  notFound,
  rootRouteId,
} from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WorkshopApplicationForm } from '@/components/workshop-application-form';
import i18n from '@/lib/i18n';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { BASE_URL, createSeoHead, ORGANIZATION_ID } from '@/lib/seo';
import {
  WORKSHOP_CODING_EXPERIENCE_VALUES,
  WORKSHOP_QA_EXPERIENCE_VALUES,
} from '@/lib/workshop-application';

const HERO_META_KEYS = [
  'free',
  'format',
  'duration',
  'hybridStack',
  'aiReady',
] as const;

const COMMITMENT_KEYS = ['deposit', 'aiSub', 'refundRule'] as const;

const HIGHLIGHT_KEYS = ['hybridFoundation', 'aiPhased', 'realSystem'] as const;

const CURRICULUM_BLOCK_KEYS = [
  'block1',
  'block2',
  'block3',
  'block4',
  'block5',
  'block6',
  'block7',
  'block8',
] as const;

const TOPIC_KEYS = ['t1', 't2', 't3'] as const;

const PRACTICE_GROUP_KEYS = [
  'authSandbox',
  'booking',
  'approval',
  'webAndBugs',
] as const;

const CAPABILITY_KEYS = ['i1', 'i2', 'i3'] as const;

const AUDIENCE_KEYS = ['a1', 'a2', 'a3'] as const;

const CHECKLIST_KEYS = ['c1', 'c2', 'c3', 'c4'] as const;

const CURATION_STEP_KEYS = ['s1', 's2', 's3'] as const;

const SERIES_KEYS = ['playwright', 'maestro'] as const;

const PW_PREVIEW_LINES: readonly {
  num: string;
  content: React.ReactNode;
}[] = [
  {
    num: '01',
    content: (
      <>
        <span className="text-[#f28b5b]">test</span>(
        <span className="text-[#e7ba73]">
          &apos;seed via API, approve in UI &amp; verify state&apos;
        </span>
        ,
      </>
    ),
  },
  {
    num: '02',
    content: <>{'  '}async (&#123; page, memberApi &#125;) =&gt; &#123;</>,
  },
  {
    num: '03',
    content: (
      <>
        {'    '}const created = <span className="text-[#f28b5b]">await</span>{' '}
        memberApi.post(
        <span className="text-[#e7ba73]">&apos;/bookings&apos;</span>, &#123;
        data &#125;);
      </>
    ),
  },
  {
    num: '04',
    content: (
      <>
        {'    '}
        <span className="text-[#7ce3c1]">expect</span>(created.status()).toBe(
        <span className="text-[#e7ba73]">201</span>);
      </>
    ),
  },
  {
    num: '05',
    content: (
      <>
        {'    '}const &#123; id &#125; ={' '}
        <span className="text-[#f28b5b]">await</span> created.json();
      </>
    ),
  },
  {
    num: '06',
    content: (
      <>
        {'    '}
        <span className="text-[#f28b5b]">await</span> page.goto(
        <span className="text-[#e7ba73]">&apos;/approvals&apos;</span>);
      </>
    ),
  },
  {
    num: '07',
    content: (
      <>
        {'    '}
        <span className="text-[#f28b5b]">await</span> page.getByRole(
        <span className="text-[#e7ba73]">&apos;button&apos;</span>, &#123; name:{' '}
        <span className="text-[#e7ba73]">&apos;Approve&apos;</span> &#125;
        ).click();
      </>
    ),
  },
  {
    num: '08',
    content: (
      <>
        {'    '}
        <span className="text-[#f28b5b]">await</span>{' '}
        <span className="text-[#7ce3c1]">expect</span>(page.getByText(
        <span className="text-[#e7ba73]">&apos;CONFIRMED&apos;</span>
        )).toBeVisible();
      </>
    ),
  },
  {
    num: '09',
    content: (
      <>
        {'    '}const check = <span className="text-[#f28b5b]">await</span>{' '}
        memberApi.get(
        <span className="text-[#e7ba73]">
          &#96;/bookings/$&#123;id&#125;&#96;
        </span>
        );
      </>
    ),
  },
  {
    num: '10',
    content: (
      <>
        {'    '}
        <span className="text-[#7ce3c1]">expect</span>((await
        check.json()).status).toBe(
        <span className="text-[#e7ba73]">&apos;CONFIRMED&apos;</span>);
      </>
    ),
  },
  {
    num: '11',
    content: <>&#125;);</>,
  },
];

export function isWorkshopLocaleEnabled(locale: string): boolean {
  return locale === 'id';
}

function buildCourseSchema() {
  const title = i18n.t('workshops:playwright.seo.title', { lng: 'id' });
  const description = i18n.t('workshops:playwright.seo.description', {
    lng: 'id',
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: title,
    description,
    url: `${BASE_URL}/id/kelas/playwright`,
    inLanguage: 'id',
    isAccessibleForFree: true,
    provider: {
      '@id': ORGANIZATION_ID,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'PT12H',
    },
  };
}

export const Route = createFileRoute('/$locale/kelas/playwright')({
  beforeLoad: ({ params }) => {
    if (!isWorkshopLocaleEnabled(params.locale)) {
      notFound({ throw: true, routeId: rootRouteId });
    }
  },
  component: PlaywrightWorkshopPage,
  head: ({ params }) => {
    const locale = params.locale || 'en';
    if (!isWorkshopLocaleEnabled(locale)) {
      return {
        meta: [{ name: 'robots', content: 'noindex, nofollow' }],
      };
    }

    return createSeoHead({
      title: i18n.t('workshops:playwright.seo.title', { lng: 'id' }),
      description: i18n.t('workshops:playwright.seo.description', {
        lng: 'id',
      }),
      path: '/kelas/playwright',
      locale: 'id',
      supportedLocales: ['id'],
      jsonLd: [buildCourseSchema()],
    });
  },
});

const routeApi = getRouteApi('/$locale/kelas/playwright');

export function PlaywrightWorkshopPage() {
  const { locale } = routeApi.useParams();
  const { t } = useTranslation('workshops');
  const params = localeParams(isWorkshopLocaleEnabled(locale) ? locale : 'id');

  return (
    <div className="overflow-hidden bg-[var(--warm-canvas)] text-[var(--graphite)]">
      {/* 1. Left-Aligned 2-Column Split Hero (Live Rebrand V1) */}
      <section
        id="reserve-seat"
        className="mx-auto grid max-w-7xl items-start gap-10 px-4 pb-16 pt-10 sm:gap-12 sm:px-8 sm:pb-20 sm:pt-14 lg:grid-cols-[0.98fr_1.02fr] lg:gap-12 lg:px-12 lg:pb-24 lg:pt-20"
      >
        <div className="w-full min-w-0 max-w-xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('playwright.hero.eyebrow')}
          </p>
          <h1 className="reveal-solid mt-5 text-[clamp(2rem,7vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.045em] sm:leading-[0.98] sm:tracking-[-0.055em]">
            {t('playwright.hero.title')}
            <span className="text-[var(--brand-orange-text)]">.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--muted-graphite)] sm:text-xl">
            {t('playwright.hero.description')}
          </p>

          <ul
            aria-label="Cohort highlights"
            className="mt-6 flex flex-wrap gap-2"
          >
            {HERO_META_KEYS.map((metaKey) => (
              <li
                key={metaKey}
                className="break-words rounded-md border border-[var(--soft-border)] bg-[var(--paper-surface)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--graphite)]"
              >
                {t(`playwright.hero.meta.${metaKey}`)}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#daftar-batch-1"
              className="motion-hover-lift motion-press inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand-orange-deep)] px-5 text-[15px] font-medium text-white hover:bg-[#9c3618] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 sm:w-auto"
            >
              {t('playwright.hero.primaryCta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#biaya-deposit"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-4 text-sm font-medium text-[var(--graphite)] transition-colors hover:border-[var(--brand-orange)]/40 hover:bg-[var(--orange-tint)]/35 sm:w-auto"
            >
              {t('playwright.hero.secondaryCta')}
            </a>
          </div>
          <p className="mt-3 text-xs leading-5 text-[var(--muted-graphite)]">
            {t('playwright.hero.ctaNote')}
          </p>
        </div>

        {/* Framed Dark Technical Preview Card (Rebrand V1 PracticePreview grammar) */}
        <div className="relative mx-auto w-full min-w-0 max-w-[540px] lg:justify-self-end">
          <div className="pointer-events-none absolute -inset-2 rounded-[1.5rem] border border-[var(--brand-orange)]/20 sm:-inset-4 sm:rounded-[2rem]" />
          <div className="relative rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 shadow-sm sm:p-6">
            <div className="surface-dark overflow-hidden rounded-[10px] border border-[#393c38] bg-[#171918] text-[#f2f1ec]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#393c38] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#c74b42]" />
                  <span className="h-2 w-2 rounded-full bg-[#b78327]" />
                  <span className="h-2 w-2 rounded-full bg-[#23856d]" />
                  <span className="ml-1.5 font-mono text-[11px] text-[#c9c7bf]">
                    {t('playwright.preview.fileLabel')}
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7ce3c1]">
                  {t('playwright.preview.badge')}
                </span>
              </div>

              <div className="overflow-x-auto p-3.5 font-mono text-[11px] leading-6 sm:p-4 sm:text-[12px]">
                {PW_PREVIEW_LINES.map((line) => (
                  <div key={line.num} className="flex gap-3.5 whitespace-pre">
                    <span className="select-none text-[#5d615d]">
                      {line.num}
                    </span>
                    <span>{line.content}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-[#2b2e2b] bg-[#131514] px-3.5 py-3 font-mono text-[11px] sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="break-all text-[#c9c7bf] sm:break-normal">
                    npx playwright test tests/hybrid-approval.spec.ts
                  </span>
                  <span className="shrink-0 text-[#7ce3c1]">
                    1 passed (1.4s)
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="text-[#c9c7bf]">
                    API seed &middot; Chromium UI &middot; Trace &amp; HTML
                    Report
                  </span>
                  <span className="shrink-0 text-[#e7ba73]">VERIFIED</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[var(--muted-graphite)]">
              {t('playwright.preview.caption')}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--soft-border)] pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
              <span>{t('playwright.preview.footerLeft')}</span>
              <span className="text-[var(--brand-orange-text)]">
                {t('playwright.preview.footerRight')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Transparent Policy, Commitment Deposit & Requirements */}
      <section
        id="biaya-deposit"
        aria-labelledby="playwright-commitment-title"
        data-testid="playwright-commitment-policy"
        className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24"
      >
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('playwright.commitment.eyebrow')}
            </p>
            <h2
              id="playwright-commitment-title"
              className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
            >
              {t('playwright.commitment.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('playwright.commitment.description')}
            </p>
          </div>

          <div className="mt-9 grid gap-6 border-t border-[var(--soft-border)] pt-8 lg:grid-cols-3 lg:gap-0">
            {COMMITMENT_KEYS.map((key, index) => (
              <div
                key={key}
                className="border-t border-[var(--soft-border)] pt-6 first:border-t-0 first:pt-0 lg:border-t-0 lg:px-8 lg:pt-0 lg:first:pl-0 lg:last:pr-0 lg:not-first:border-l"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                    0{index + 1}
                  </span>
                  <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t(`playwright.commitment.cards.${key}.badge`)}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`playwright.commitment.cards.${key}.title`)}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`playwright.commitment.cards.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. How You Learn (Soft Blush Contained Card) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="rounded-xl bg-[var(--orange-tint)]/55 p-5 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('playwright.highlights.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('playwright.highlights.title')}
            </h2>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {HIGHLIGHT_KEYS.map((key) => (
              <div
                key={key}
                className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6"
              >
                <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                  {t(`playwright.highlights.items.${key}.number`)}
                </span>
                <div className="mt-3 h-px w-10 bg-[var(--brand-orange)]" />
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`playwright.highlights.items.${key}.title`)}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`playwright.highlights.items.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 8-Session Cohort Curriculum */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('playwright.curriculum.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            {t('playwright.curriculum.title')}
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--muted-graphite)]">
            {t('playwright.curriculum.description')}
          </p>
        </div>

        <div className="mt-9 grid gap-5 lg:grid-cols-2">
          {CURRICULUM_BLOCK_KEYS.map((blockKey) => (
            <article
              key={blockKey}
              className="flex flex-col justify-between rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--soft-border)] pb-4">
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                    {t(`playwright.curriculum.blocks.${blockKey}.number`)}
                    <span className="text-[var(--muted-graphite)]">
                      {' · '}
                      {t(`playwright.curriculum.blocks.${blockKey}.duration`)}
                    </span>
                  </span>
                  <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t('playwright.curriculum.checkpointLabel')}:{' '}
                    {t(`playwright.curriculum.blocks.${blockKey}.checkpoint`)}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`playwright.curriculum.blocks.${blockKey}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`playwright.curriculum.blocks.${blockKey}.summary`)}
                </p>

                <ul className="mt-4 space-y-2">
                  {TOPIC_KEYS.map((topicKey) => (
                    <li
                      key={topicKey}
                      className="flex items-start gap-2.5 text-sm leading-6 text-[var(--graphite)]"
                    >
                      <span
                        aria-hidden="true"
                        className="font-mono text-[var(--brand-orange-text)]"
                      >
                        —
                      </span>
                      <span>
                        {t(
                          `playwright.curriculum.blocks.${blockKey}.topics.${topicKey}`,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-5 border-l-2 border-[var(--brand-orange)] pl-3.5 text-xs leading-5 text-[var(--graphite)]">
                <span className="font-mono uppercase tracking-[0.12em] text-[var(--brand-orange-text)]">
                  {t('playwright.curriculum.handsOnLabel')}:{' '}
                </span>
                {t(`playwright.curriculum.blocks.${blockKey}.handsOn`)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Shared Complex Practice App (API + Web Lean SUT) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:p-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
                {t('playwright.practiceApp.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('playwright.practiceApp.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
                {t('playwright.practiceApp.description')}
              </p>
            </div>
            <p className="max-w-sm rounded-lg border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/55 px-4 py-3 text-xs leading-5 text-[var(--graphite)]">
              {t('playwright.practiceApp.isolationNote')}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {PRACTICE_GROUP_KEYS.map((groupKey) => (
              <div
                key={groupKey}
                className="rounded-xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-5"
              >
                <h3 className="text-lg font-semibold tracking-[-0.02em]">
                  {t(`playwright.practiceApp.groups.${groupKey}.title`)}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`playwright.practiceApp.groups.${groupKey}.description`)}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {CAPABILITY_KEYS.map((itemKey) => (
                    <li
                      key={itemKey}
                      className="flex flex-col gap-1 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                          {t(
                            `playwright.practiceApp.groups.${groupKey}.items.${itemKey}.badge`,
                          )}
                        </span>
                        <span className="text-xs font-medium text-[var(--graphite)]">
                          {t(
                            `playwright.practiceApp.groups.${groupKey}.items.${itemKey}.name`,
                          )}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--muted-graphite)]">
                        {t(
                          `playwright.practiceApp.groups.${groupKey}.items.${itemKey}.note`,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Who Should Join & Session 0 Checklist */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="grid gap-8 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:grid-cols-2 lg:gap-12 lg:p-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('playwright.prep.audienceEyebrow')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {t('playwright.prep.audienceTitle')}
            </h2>
            <ul className="mt-5 space-y-3">
              {AUDIENCE_KEYS.map((audienceKey) => (
                <li
                  key={audienceKey}
                  className="flex items-start gap-3 text-sm leading-6 text-[var(--muted-graphite)] sm:text-base"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-[var(--brand-orange-text)]"
                  >
                    —
                  </span>
                  <span>
                    {t(`playwright.prep.audienceItems.${audienceKey}`)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--soft-border)] pt-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('playwright.prep.checklistEyebrow')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {t('playwright.prep.checklistTitle')}
            </h2>
            <ul className="mt-5 divide-y divide-[var(--soft-border)] border-y border-[var(--soft-border)]">
              {CHECKLIST_KEYS.map((checkKey, index) => (
                <li
                  key={checkKey}
                  className="flex items-baseline gap-4 py-3 text-sm leading-6 text-[var(--graphite)] sm:text-base"
                >
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                    0{index + 1}
                  </span>
                  <span>{t(`playwright.prep.checklistItems.${checkKey}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 7. Ngulik Series Roadmap */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('playwright.series.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('playwright.series.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('playwright.series.description')}
            </p>
          </div>

          <div className="mt-9 grid gap-6 border-t border-[var(--soft-border)] pt-8 lg:grid-cols-2 lg:gap-0">
            {SERIES_KEYS.map((itemKey) => {
              const isPlaywright = itemKey === 'playwright';
              return (
                <div
                  key={itemKey}
                  className="flex flex-col justify-between border-t border-[var(--soft-border)] pt-6 first:border-t-0 first:pt-0 lg:border-t-0 lg:px-8 lg:pt-0 lg:first:pl-0 lg:last:pr-0 lg:not-first:border-l"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs tabular-nums text-[var(--brand-orange-text)]">
                        {t(`playwright.series.items.${itemKey}.number`)}
                      </span>
                      <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                        {t(`playwright.series.items.${itemKey}.status`)}
                      </span>
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold tracking-[-0.03em]">
                      {t(`playwright.series.items.${itemKey}.tool`)}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-[var(--muted-graphite)]">
                      {t(`playwright.series.items.${itemKey}.domain`)}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--muted-graphite)]">
                      {t(`playwright.series.items.${itemKey}.description`)}
                    </p>
                  </div>

                  {isPlaywright && (
                    <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-[var(--soft-border)] pt-3">
                      <Link
                        to={LocaleRoutes.learn}
                        params={params}
                        className="motion-hover-arrow-group inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                      >
                        {t('playwright.series.playwrightLearnCta')}
                        <ArrowRight
                          className="motion-hover-arrow h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                      <Link
                        to={LocaleRoutes.practice}
                        params={params}
                        className="motion-hover-arrow-group inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--graphite)] underline-offset-4 hover:underline"
                      >
                        {t('playwright.series.playwrightPracticeCta')}
                        <ArrowRight
                          className="motion-hover-arrow h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Application & Curation Form */}
      <section
        id="daftar-batch-1"
        aria-labelledby="playwright-application-title"
        className="mx-auto max-w-7xl px-4 pb-20 sm:px-8 sm:pb-24 lg:px-12 lg:pb-32"
      >
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:p-12">
          <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-12">
            <div className="min-w-0">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
                {t('playwright.application.eyebrow')}
              </p>
              <h2
                id="playwright-application-title"
                className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
              >
                {t('playwright.application.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
                {t('playwright.application.description')}
              </p>

              <ol className="mt-7 divide-y divide-[var(--soft-border)] border-y border-[var(--soft-border)]">
                {CURATION_STEP_KEYS.map((stepKey) => (
                  <li key={stepKey} className="flex gap-3.5 py-4">
                    <span className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                      {t(`playwright.application.steps.${stepKey}.number`)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--graphite)]">
                        {t(`playwright.application.steps.${stepKey}.title`)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[var(--muted-graphite)]">
                        {t(
                          `playwright.application.steps.${stepKey}.description`,
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-5">
                <Link
                  to={LocaleRoutes.contact}
                  params={params}
                  className="motion-hover-arrow-group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                >
                  {t('playwright.application.contactFallbackCta')}
                  <ArrowRight
                    className="motion-hover-arrow h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <WorkshopApplicationForm
              testId="playwright-workshop-application-form"
              copy={{
                formTitle: t('playwright.application.formTitle'),
                formSubtitle: t('playwright.application.formSubtitle'),
                nameLabel: t('playwright.application.nameLabel'),
                namePlaceholder: t('playwright.application.namePlaceholder'),
                emailLabel: t('playwright.application.emailLabel'),
                emailPlaceholder: t('playwright.application.emailPlaceholder'),
                contactLabel: t('playwright.application.contactLabel'),
                contactPlaceholder: t(
                  'playwright.application.contactPlaceholder',
                ),
                qaExperienceLabel: t(
                  'playwright.application.qaExperienceLabel',
                ),
                qaExperiencePlaceholder: t(
                  'playwright.application.qaExperiencePlaceholder',
                ),
                qaExperienceOptions: WORKSHOP_QA_EXPERIENCE_VALUES.map(
                  (value) => ({
                    value,
                    label: t(
                      `playwright.application.qaExperienceOptions.${value}`,
                    ),
                  }),
                ),
                codingExperienceLabel: t(
                  'playwright.application.codingExperienceLabel',
                ),
                codingExperiencePlaceholder: t(
                  'playwright.application.codingExperiencePlaceholder',
                ),
                codingExperienceOptions: WORKSHOP_CODING_EXPERIENCE_VALUES.map(
                  (value) => ({
                    value,
                    label: t(
                      `playwright.application.codingExperienceOptions.${value}`,
                    ),
                  }),
                ),
                motivationLabel: t('playwright.application.motivationLabel'),
                motivationPlaceholder: t(
                  'playwright.application.motivationPlaceholder',
                ),
                depositLabel: t('playwright.application.depositLabel'),
                willingLabel: t('playwright.application.willingLabel'),
                willingNote: t('playwright.application.willingNote'),
                waiverLabel: t('playwright.application.waiverLabel'),
                waiverNote: t('playwright.application.waiverNote'),
                waiverReasonLabel: t(
                  'playwright.application.waiverReasonLabel',
                ),
                waiverReasonPlaceholder: t(
                  'playwright.application.waiverReasonPlaceholder',
                ),
                commitsScheduleLabel: t(
                  'playwright.application.commitsScheduleLabel',
                ),
                commitsAiSubLabel: t(
                  'playwright.application.commitsAiSubLabel',
                ),
                submit: t('playwright.application.submit'),
                submitting: t('playwright.application.submitting'),
                helper: t('playwright.application.helper'),
                errors: {
                  name: t('playwright.application.errors.name'),
                  email: t('playwright.application.errors.email'),
                  contactHandle: t(
                    'playwright.application.errors.contactHandle',
                  ),
                  qaExperience: t('playwright.application.errors.qaExperience'),
                  codingExperience: t(
                    'playwright.application.errors.codingExperience',
                  ),
                  motivation: t('playwright.application.errors.motivation'),
                  depositWaiverReason: t(
                    'playwright.application.errors.depositWaiverReason',
                  ),
                  commitsSchedule: t(
                    'playwright.application.errors.commitsSchedule',
                  ),
                  commitsAiSub: t('playwright.application.errors.commitsAiSub'),
                },
                successTitle: t('playwright.application.successTitle'),
                successMessage: t('playwright.application.successMessage'),
                alreadyAppliedTitle: t(
                  'playwright.application.alreadyAppliedTitle',
                ),
                alreadyAppliedMessage: t(
                  'playwright.application.alreadyAppliedMessage',
                ),
                rateLimitError: t('playwright.application.rateLimitError'),
                errorMessage: t('playwright.application.errorMessage'),
                reset: t('playwright.application.reset'),
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
