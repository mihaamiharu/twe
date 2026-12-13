import type { CompletionCardRenderProps } from './completion-card';
import i18n from './i18n';
import { BASE_URL, createSeoHead } from './seo';

function buildSharePageTitle(card: CompletionCardRenderProps): string {
  const isId = card.locale === 'id';
  const moduleCode =
    card.moduleOrder !== undefined
      ? String(card.moduleOrder).padStart(2, '0')
      : null;

  if (card.kind === 'track') {
    if (isId) {
      return card.learner
        ? `${card.learner} menyelesaikan ${card.title} — TestingWithEkki`
        : `${card.title} Selesai — TestingWithEkki`;
    }
    return card.learner
      ? `${card.learner} completed the ${card.title} — TestingWithEkki`
      : `${card.title} Completed — TestingWithEkki`;
  }

  if (isId) {
    const moduleLabel = moduleCode ? `Modul ${moduleCode}: ` : '';
    return card.learner
      ? `${card.learner} menyelesaikan ${moduleLabel}${card.title} — TestingWithEkki`
      : `${moduleCode ? `Modul ${moduleCode} Selesai` : 'Modul Selesai'}: ${card.title} — TestingWithEkki`;
  }

  const moduleLabel = moduleCode ? `Module ${moduleCode}: ` : '';
  return card.learner
    ? `${card.learner} completed ${moduleLabel}${card.title} — TestingWithEkki`
    : `${moduleCode ? `Module ${moduleCode} Completed` : 'Module Completed'}: ${card.title} — TestingWithEkki`;
}

export function createCompletionShareSeoHead({
  card,
  imagePath,
  sharePath,
}: {
  card: CompletionCardRenderProps;
  imagePath: string;
  sharePath: string;
}) {
  const title = buildSharePageTitle(card);
  const description = card.subtitle;
  const ogUrl = `${BASE_URL}${sharePath}`;
  const ogImage = `${BASE_URL}${imagePath}`;
  const imageAlt =
    card.locale === 'id'
      ? `Kartu penyelesaian ${card.title} di TestingWithEkki`
      : `${card.title} completion card on TestingWithEkki`;
  const ogLocale = card.locale === 'id' ? 'id_ID' : 'en_US';

  const meta: Record<string, string>[] = [
    { title },
    { name: 'description', content: description },
    { name: 'robots', content: 'noindex, nofollow' },
    // Open Graph
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: ogUrl },
    { property: 'og:image', content: ogImage },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:alt', content: imageAlt },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'TestingWithEkki' },
    { property: 'og:locale', content: ogLocale },
    // Twitter
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:site', content: '@ekkisyam2310' },
    { name: 'twitter:creator', content: '@ekkisyam2310' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: ogImage },
    { name: 'twitter:image:alt', content: imageAlt },
  ];

  const links: Record<string, string>[] = [{ rel: 'canonical', href: ogUrl }];

  return { meta, links, scripts: [] };
}

export function createCompletionShareFallbackSeoHead({
  locale,
}: {
  locale: string;
}) {
  return createSeoHead({
    title: i18n.t('profile:completionCards.sharePage.invalidSeoTitle', {
      lng: locale,
    }),
    description: i18n.t(
      'profile:completionCards.sharePage.invalidSeoDescription',
      { lng: locale },
    ),
    path: '/share/completion',
    locale,
    noIndex: true,
  });
}
