import { createFileRoute, getRouteApi, Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NewsletterSignup } from '@/components/newsletter-signup';
import i18n from '@/lib/i18n';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { BASE_URL, createSeoHead, ORGANIZATION_ID } from '@/lib/seo';

const HERO_META_KEYS = [
  'free',
  'format',
  'duration',
  'practiceApi',
  'aiReady',
] as const;

const COMMITMENT_KEYS = ['deposit', 'aiSub', 'refundRule'] as const;

const HIGHLIGHT_KEYS = ['gitNative', 'aiMcp', 'realApi'] as const;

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
  'auth',
  'catalog',
  'orders',
  'advanced',
] as const;

const ENDPOINT_KEYS = ['e1', 'e2', 'e3'] as const;

const AUDIENCE_KEYS = ['a1', 'a2', 'a3'] as const;

const CHECKLIST_KEYS = ['c1', 'c2', 'c3', 'c4'] as const;

const TRILOGY_KEYS = ['bruno', 'playwright', 'maestro'] as const;

const BRU_PREVIEW_LINES: readonly {
  num: string;
  content: React.ReactNode;
}[] = [
  {
    num: '01',
    content: (
      <>
        <span className="text-[#f28b5b]">meta</span> &#123;
      </>
    ),
  },
  {
    num: '02',
    content: (
      <>
        {'  '}name:{' '}
        <span className="text-[#e7ba73]">Approver Confirms Booking</span>
      </>
    ),
  },
  {
    num: '03',
    content: (
      <>
        {'  '}type: <span className="text-[#9fa39c]">http</span> · seq:{' '}
        <span className="text-[#9fa39c]">4</span>
      </>
    ),
  },
  {
    num: '04',
    content: <>&#125;</>,
  },
  {
    num: '05',
    content: (
      <>
        <span className="text-[#f28b5b]">post</span> &#123;
      </>
    ),
  },
  {
    num: '06',
    content: (
      <>
        {'  '}url:{' '}
        <span className="text-[#e7ba73]">
          &#123;&#123;baseUrl&#125;&#125;/bookings/&#123;&#123;bookingId&#125;&#125;/approve
        </span>
      </>
    ),
  },
  {
    num: '07',
    content: (
      <>
        {'  '}auth: <span className="text-[#9fa39c]">bearer</span>
      </>
    ),
  },
  {
    num: '08',
    content: <>&#125;</>,
  },
  {
    num: '09',
    content: (
      <>
        <span className="text-[#f28b5b]">assert</span> &#123;
      </>
    ),
  },
  {
    num: '10',
    content: (
      <>
        {'  '}res.status: <span className="text-[#7ce3c1]">eq 200</span>
      </>
    ),
  },
  {
    num: '11',
    content: (
      <>
        {'  '}res.body.status:{' '}
        <span className="text-[#7ce3c1]">eq CONFIRMED</span>
      </>
    ),
  },
  {
    num: '12',
    content: (
      <>
        {'  '}res.responseTime: <span className="text-[#7ce3c1]">lt 500</span>
      </>
    ),
  },
  {
    num: '13',
    content: <>&#125;</>,
  },
  {
    num: '14',
    content: (
      <>
        <span className="text-[#f28b5b]">script:post-response</span> &#123;
      </>
    ),
  },
  {
    num: '15',
    content: (
      <>
        {'  '}bru.setVar(
        <span className="text-[#e7ba73]">&quot;webhookEventId&quot;</span>,
        res.body.eventId);
      </>
    ),
  },
  {
    num: '16',
    content: <>&#125;</>,
  },
];

function buildCourseSchema(locale: string) {
  const title = i18n.t('workshops:bruno.seo.title', { lng: locale });
  const description = i18n.t('workshops:bruno.seo.description', {
    lng: locale,
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: title,
    description,
    url: `${BASE_URL}/${locale}/workshops/bruno`,
    inLanguage: locale,
    isAccessibleForFree: true,
    provider: {
      '@id': ORGANIZATION_ID,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'PT150M',
    },
  };
}

export const Route = createFileRoute('/$locale/workshops/bruno')({
  component: BrunoWorkshopPage,
  head: ({ params }) => {
    const locale = params.locale || 'en';
    return createSeoHead({
      title: i18n.t('workshops:bruno.seo.title', { lng: locale }),
      description: i18n.t('workshops:bruno.seo.description', { lng: locale }),
      path: '/workshops/bruno',
      locale,
      jsonLd: [buildCourseSchema(locale)],
    });
  },
});

const routeApi = getRouteApi('/$locale/workshops/bruno');

export function BrunoWorkshopPage() {
  const { locale } = routeApi.useParams();
  const { t } = useTranslation('workshops');
  const params = localeParams(locale);

  return (
    <div className="overflow-hidden bg-[var(--warm-canvas)] text-[var(--graphite)]">
      {/* 1. Left-Aligned 2-Column Split Hero (Live Rebrand V1) */}
      <section
        id="reserve-seat"
        className="mx-auto grid max-w-7xl items-start gap-12 px-6 pb-20 pt-14 sm:px-8 lg:grid-cols-[0.98fr_1.02fr] lg:gap-12 lg:px-12 lg:pb-24 lg:pt-20"
      >
        <div className="max-w-xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('bruno.hero.eyebrow')}
          </p>
          <h1 className="reveal-solid mt-5 text-[clamp(2.6rem,5.6vw,4.3rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
            {t('bruno.hero.title')}
            <span className="text-[var(--brand-orange-text)]">.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--muted-graphite)] sm:text-xl">
            {t('bruno.hero.description')}
          </p>

          <ul
            aria-label="Workshop highlights"
            className="mt-6 flex flex-wrap gap-2"
          >
            {HERO_META_KEYS.map((metaKey) => (
              <li
                key={metaKey}
                className="rounded-md border border-[var(--soft-border)] bg-[var(--paper-surface)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--graphite)]"
              >
                {t(`bruno.hero.meta.${metaKey}`)}
              </li>
            ))}
          </ul>

          <NewsletterSignup
            variant="editorial"
            testId="bruno-workshop-signup"
            className="mt-8"
            copy={{
              eyebrow: t('bruno.signup.eyebrow'),
              title: t('bruno.signup.title'),
              description: t('bruno.signup.description'),
              emailLabel: t('bruno.signup.emailLabel'),
              emailPlaceholder: t('bruno.signup.emailPlaceholder'),
              submit: t('bruno.signup.submit'),
              submitting: t('bruno.signup.submitting'),
              helper: t('bruno.signup.helper'),
              invalidEmail: t('bruno.signup.invalidEmail'),
              successTitle: t('bruno.signup.successTitle'),
              successMessage: t('bruno.signup.successMessage'),
              alreadySubscribedTitle: t('bruno.signup.alreadySubscribedTitle'),
              alreadySubscribedMessage: t(
                'bruno.signup.alreadySubscribedMessage',
              ),
              rateLimitError: t('bruno.signup.rateLimitError'),
              errorMessage: t('bruno.signup.errorMessage'),
              reset: t('bruno.signup.reset'),
            }}
          />
        </div>

        {/* Framed Dark Technical Preview Card (Rebrand V1 PracticePreview grammar) */}
        <div className="relative mx-auto w-full max-w-[520px] lg:justify-self-end">
          <div className="absolute -inset-4 rounded-[2rem] border border-[var(--brand-orange)]/20" />
          <div className="relative rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 shadow-sm sm:p-6">
            <div className="surface-dark overflow-hidden rounded-[10px] border border-[#393c38] bg-[#171918] text-[#f2f1ec]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#393c38] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#c74b42]" />
                  <span className="h-2 w-2 rounded-full bg-[#b78327]" />
                  <span className="h-2 w-2 rounded-full bg-[#23856d]" />
                  <span className="ml-1.5 font-mono text-[11px] text-[#c9c7bf]">
                    {t('bruno.preview.fileLabel')}
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7ce3c1]">
                  {t('bruno.preview.badge')}
                </span>
              </div>

              <div className="overflow-x-auto p-4 font-mono text-[12px] leading-6">
                {BRU_PREVIEW_LINES.map((line) => (
                  <div key={line.num} className="flex gap-3.5 whitespace-pre">
                    <span className="select-none text-[#5d615d]">
                      {line.num}
                    </span>
                    <span>{line.content}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-[#2b2e2b] bg-[#131514] px-4 py-3 font-mono text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#c9c7bf]">
                    POST /bookings/&#123;&#123;bookingId&#125;&#125;/approve
                  </span>
                  <span className="text-[#7ce3c1]">200 · 94ms</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#c9c7bf]">
                    Secrets redacted: Authorization, .env
                  </span>
                  <span className="text-[#e7ba73]">SAFE</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[var(--muted-graphite)]">
              {t('bruno.preview.caption')}
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--soft-border)] pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
              <span>{t('bruno.preview.footerLeft')}</span>
              <span className="text-[var(--brand-orange-text)]">
                {t('bruno.preview.footerRight')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Transparent Policy, Commitment Fee & Requirements */}
      <section
        aria-labelledby="bruno-commitment-title"
        data-testid="bruno-commitment-policy"
        className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24"
      >
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-7 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('bruno.commitment.eyebrow')}
            </p>
            <h2
              id="bruno-commitment-title"
              className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
            >
              {t('bruno.commitment.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('bruno.commitment.description')}
            </p>
          </div>

          <div className="mt-9 grid gap-8 border-t border-[var(--soft-border)] pt-8 lg:grid-cols-3 lg:gap-0">
            {COMMITMENT_KEYS.map((key, index) => (
              <div
                key={key}
                className="border-[var(--soft-border)] lg:px-8 lg:first:pl-0 lg:last:pr-0 lg:not-first:border-l"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                    0{index + 1}
                  </span>
                  <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t(`bruno.commitment.cards.${key}.badge`)}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`bruno.commitment.cards.${key}.title`)}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`bruno.commitment.cards.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Why AI-Assisted Bruno (Soft Blush Contained Card) */}
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="rounded-xl bg-[var(--orange-tint)]/55 p-7 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('bruno.highlights.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('bruno.highlights.title')}
            </h2>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {HIGHLIGHT_KEYS.map((key) => (
              <div
                key={key}
                className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6"
              >
                <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                  {t(`bruno.highlights.items.${key}.number`)}
                </span>
                <div className="mt-3 h-px w-10 bg-[var(--brand-orange)]" />
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`bruno.highlights.items.${key}.title`)}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`bruno.highlights.items.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 150-Minute AI-Assisted Curriculum */}
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('bruno.curriculum.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            {t('bruno.curriculum.title')}
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--muted-graphite)]">
            {t('bruno.curriculum.description')}
          </p>
        </div>

        <div className="mt-9 grid gap-5 lg:grid-cols-2">
          {CURRICULUM_BLOCK_KEYS.map((blockKey) => (
            <article
              key={blockKey}
              className="flex flex-col justify-between rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--soft-border)] pb-4">
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--brand-orange-text)]">
                    {t(`bruno.curriculum.blocks.${blockKey}.number`)}
                    <span className="text-[var(--muted-graphite)]">
                      {' · '}
                      {t(`bruno.curriculum.blocks.${blockKey}.duration`)}
                    </span>
                  </span>
                  <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t('bruno.curriculum.checkpointLabel')}:{' '}
                    {t(`bruno.curriculum.blocks.${blockKey}.checkpoint`)}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em]">
                  {t(`bruno.curriculum.blocks.${blockKey}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`bruno.curriculum.blocks.${blockKey}.summary`)}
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
                          `bruno.curriculum.blocks.${blockKey}.topics.${topicKey}`,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-5 border-l-2 border-[var(--brand-orange)] pl-3.5 text-xs leading-5 text-[var(--graphite)]">
                <span className="font-mono uppercase tracking-[0.12em] text-[var(--brand-orange-text)]">
                  {t('bruno.curriculum.handsOnLabel')}:{' '}
                </span>
                {t(`bruno.curriculum.blocks.${blockKey}.handsOn`)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Custom Practice Target: TWE Shop API */}
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-7 sm:p-10 lg:p-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
                {t('bruno.practiceApi.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('bruno.practiceApi.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
                {t('bruno.practiceApi.description')}
              </p>
            </div>
            <p className="max-w-sm rounded-lg border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/55 px-4 py-3 text-xs leading-5 text-[var(--graphite)]">
              {t('bruno.practiceApi.isolationNote')}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {PRACTICE_GROUP_KEYS.map((groupKey) => (
              <div
                key={groupKey}
                className="rounded-xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-5"
              >
                <h3 className="text-lg font-semibold tracking-[-0.02em]">
                  {t(`bruno.practiceApi.groups.${groupKey}.title`)}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted-graphite)]">
                  {t(`bruno.practiceApi.groups.${groupKey}.description`)}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {ENDPOINT_KEYS.map((epKey) => (
                    <li
                      key={epKey}
                      className="flex flex-col gap-1 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                          {t(
                            `bruno.practiceApi.groups.${groupKey}.endpoints.${epKey}.method`,
                          )}
                        </span>
                        <code className="font-mono text-xs text-[var(--graphite)]">
                          {t(
                            `bruno.practiceApi.groups.${groupKey}.endpoints.${epKey}.path`,
                          )}
                        </code>
                      </div>
                      <span className="text-xs text-[var(--muted-graphite)]">
                        {t(
                          `bruno.practiceApi.groups.${groupKey}.endpoints.${epKey}.note`,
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

      {/* 6. Who Should Join & Pre-Workshop Checklist */}
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="grid gap-8 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-7 sm:p-10 lg:grid-cols-2 lg:gap-12 lg:p-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('bruno.prep.audienceEyebrow')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {t('bruno.prep.audienceTitle')}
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
                  <span>{t(`bruno.prep.audienceItems.${audienceKey}`)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--soft-border)] pt-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('bruno.prep.checklistEyebrow')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {t('bruno.prep.checklistTitle')}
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
                  <span>{t(`bruno.prep.checklistItems.${checkKey}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 7. Modern QA Trilogy Roadmap */}
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-7 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('bruno.trilogy.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('bruno.trilogy.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('bruno.trilogy.description')}
            </p>
          </div>

          <div className="mt-9 grid gap-8 border-t border-[var(--soft-border)] pt-8 lg:grid-cols-3 lg:gap-0">
            {TRILOGY_KEYS.map((itemKey) => {
              const isPlaywright = itemKey === 'playwright';
              return (
                <div
                  key={itemKey}
                  className="flex flex-col justify-between border-[var(--soft-border)] lg:px-8 lg:first:pl-0 lg:last:pr-0 lg:not-first:border-l"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs tabular-nums text-[var(--brand-orange-text)]">
                        {t(`bruno.trilogy.items.${itemKey}.number`)}
                      </span>
                      <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                        {t(`bruno.trilogy.items.${itemKey}.status`)}
                      </span>
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold tracking-[-0.03em]">
                      {t(`bruno.trilogy.items.${itemKey}.tool`)}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-[var(--muted-graphite)]">
                      {t(`bruno.trilogy.items.${itemKey}.domain`)}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[var(--muted-graphite)]">
                      {t(`bruno.trilogy.items.${itemKey}.description`)}
                    </p>
                  </div>

                  {isPlaywright && (
                    <div className="mt-5 flex flex-wrap gap-4 border-t border-[var(--soft-border)] pt-4">
                      <Link
                        to={LocaleRoutes.learn}
                        params={params}
                        className="motion-hover-arrow-group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                      >
                        {t('bruno.trilogy.playwrightLearnCta')}
                        <ArrowRight
                          className="motion-hover-arrow h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                      <Link
                        to={LocaleRoutes.practice}
                        params={params}
                        className="motion-hover-arrow-group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--graphite)] underline-offset-4 hover:underline"
                      >
                        {t('bruno.trilogy.playwrightPracticeCta')}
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

      {/* 8. Contained Dark Charcoal Closing CTA Card (Matches Live /id Footer CTA) */}
      <section className="mx-auto max-w-7xl px-6 pb-24 sm:px-8 lg:px-12 lg:pb-32">
        <div className="reveal-scroll surface-dark rounded-xl bg-[var(--graphite)] px-7 py-12 text-[var(--paper-surface)] sm:px-12 sm:py-14 lg:flex lg:items-center lg:justify-between lg:gap-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--orange-tint)]">
              {t('bruno.cta.eyebrow')}
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('bruno.cta.title')}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#d2d0c9]">
              {t('bruno.cta.description')}
            </p>
          </div>
          <div className="mt-8 flex shrink-0 flex-col items-start gap-4 sm:flex-row lg:mt-0 lg:flex-col lg:items-start">
            <a
              href="#reserve-seat"
              className="motion-hover-lift motion-press inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--brand-orange-deep)] px-5 text-[15px] font-medium text-white hover:bg-[#9c3618] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--graphite)]"
            >
              {t('bruno.cta.reserveCta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              to={LocaleRoutes.contact}
              params={params}
              className="motion-hover-arrow-group inline-flex items-center gap-2 text-[15px] font-medium text-[var(--orange-tint)] hover:text-white"
            >
              {t('bruno.cta.contactCta')}
              <ArrowRight
                className="motion-hover-arrow h-3.5 w-3.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
