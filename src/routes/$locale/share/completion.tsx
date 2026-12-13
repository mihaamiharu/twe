import { createFileRoute, getRouteApi, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { getCompletionCardCopy } from '@/components/completion-og-image-template';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { normalizeCompletionLocale } from '@/lib/completion-card';
import {
  createCompletionShareFallbackSeoHead,
  createCompletionShareSeoHead,
} from '@/lib/completion-share-seo';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { resolvePublicCompletionShare } from '@/server/completion-cards.fn';

const CompletionShareSearchSchema = z.object({
  kind: z.string().optional().catch(undefined),
  slug: z.string().optional().catch(undefined),
  learner: z.string().optional().catch(undefined),
  sig: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/$locale/share/completion')({
  validateSearch: CompletionShareSearchSchema,
  loaderDeps: ({ search }) => ({
    kind: search.kind,
    slug: search.slug,
    learner: search.learner,
    sig: search.sig,
  }),
  loader: ({ params, deps }) =>
    resolvePublicCompletionShare({
      data: {
        locale: normalizeCompletionLocale(params.locale) ?? 'en',
        ...deps,
      },
    }),
  component: CompletionSharePage,
  head: ({ loaderData, params }) => {
    const locale = normalizeCompletionLocale(params.locale) ?? 'en';
    if (!loaderData?.valid) {
      return createCompletionShareFallbackSeoHead({ locale });
    }
    return createCompletionShareSeoHead({
      card: loaderData.card,
      imagePath: loaderData.imagePath,
      sharePath: loaderData.sharePath,
    });
  },
});

const routeApi = getRouteApi('/$locale/share/completion');

function CompletionSharePage() {
  const { locale } = routeApi.useParams();
  const data = routeApi.useLoaderData();
  const { t } = useTranslation('profile');
  const params = localeParams(locale);

  if (!data.valid) {
    return (
      <div className="min-h-[70vh] bg-[var(--warm-canvas)] text-[var(--graphite)]">
        <div className="mx-auto max-w-3xl px-6 py-16 sm:px-8 lg:py-24">
          <EmptyState
            eyebrow={t('completionCards.sharePage.invalidEyebrow')}
            title={t('completionCards.sharePage.invalidTitle')}
            description={t('completionCards.sharePage.invalidDescription')}
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button asChild>
                  <Link to={LocaleRoutes.learn} params={params}>
                    <BookOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t('completionCards.sharePage.exploreLearnCta')}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={LocaleRoutes.practice} params={params}>
                    <Code2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t('completionCards.sharePage.explorePracticeCta')}
                  </Link>
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const copy = getCompletionCardCopy(data.card);
  const statChips = [
    copy.modulesLabel,
    copy.lessonLabel,
    copy.practiceLabel,
  ].filter((value): value is string => Boolean(value));

  return (
    <div className="bg-[var(--warm-canvas)] text-[var(--graphite)]">
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-12 sm:px-8 lg:px-12 lg:pt-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {copy.eyebrow}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-orange)]/40 bg-[var(--orange-tint)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--brand-orange-deep)]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.badgeLabel}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
          {data.card.title}
        </h1>

        {data.card.learner && (
          <p className="mt-4 text-lg text-[var(--muted-graphite)]">
            {copy.completedByLabel}{' '}
            <strong className="font-semibold text-[var(--graphite)]">
              {data.card.learner}
            </strong>
          </p>
        )}

        <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--muted-graphite)] sm:text-lg">
          {data.card.subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {statChips.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3.5 py-1.5 text-sm font-semibold text-[var(--graphite)]"
            >
              <span
                className="h-2 w-2 rounded-full bg-[var(--brand-success)]"
                aria-hidden="true"
              />
              {chip}
            </span>
          ))}
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] shadow-sm">
          <div className="aspect-[1200/630] w-full bg-[var(--warm-canvas)]">
            <img
              src={data.imagePath}
              alt={t('completionCards.sharePage.cardAlt', {
                title: data.card.title,
              })}
              width={1200}
              height={630}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <p className="mt-4 flex items-center gap-2 text-xs text-[var(--muted-graphite)]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[var(--brand-success)]"
            aria-hidden="true"
          />
          <span>{t('completionCards.sharePage.verifiedNote')}</span>
        </p>

        <section className="mt-12 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6 sm:p-8">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('completionCards.sharePage.aboutCurriculumEyebrow')}
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            {t('completionCards.sharePage.aboutCurriculumTitle')}
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--muted-graphite)]">
            {t('completionCards.sharePage.aboutCurriculumDescription')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={LocaleRoutes.learn}
              params={params}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--brand-orange-deep)] px-5 text-sm font-medium text-white transition-colors hover:bg-[#9c3618] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
            >
              {t('completionCards.sharePage.exploreLearnCta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to={LocaleRoutes.practice}
              params={params}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] px-5 text-sm font-medium text-[var(--graphite)] transition-colors hover:border-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
            >
              {t('completionCards.sharePage.explorePracticeCta')}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
