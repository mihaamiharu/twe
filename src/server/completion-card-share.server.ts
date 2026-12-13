import {
  buildCompletionCardFilename,
  buildCompletionCardPath,
  buildCompletionSharePagePath,
  buildCompletionShareText,
  getSafeLearnerDisplayName,
  type CompletionCardPayload,
  type CompletionCardRenderProps,
} from '@/lib/completion-card';
import { logger } from '@/lib/logger';
import {
  checkUserCompletionEligibility,
  resolveCompletionCardFromCatalog,
  signCompletionCardPayload,
  type CompletionCardQueryInput,
  type CompletionEligibilityResult,
} from './completion-card.server';
import { OgRenderError } from './og-errors.server';

export interface CreateCompletionCardShareInput {
  kind: 'module' | 'track';
  slug: string;
  locale: 'en' | 'id';
  includeName: boolean;
}

export interface CompletionCardShareData {
  imagePath: string;
  sharePath: string;
  filename: string;
  title: string;
  learner: string | null;
  shareText: string;
}

export type CompletionCardShareResponse =
  | { success: true; data: CompletionCardShareData }
  | { success: false; error: string };

export interface CompletionCardShareDeps {
  checkEligibility?: (
    userId: string,
    kind: CreateCompletionCardShareInput['kind'],
    slug: string,
    locale: CreateCompletionCardShareInput['locale'],
  ) => Promise<CompletionEligibilityResult>;
  signPayload?: (payload: CompletionCardPayload) => Promise<string>;
}

export async function createCompletionCardShareHandler(
  {
    data,
    context,
  }: {
    data: CreateCompletionCardShareInput;
    context?: { user?: { id?: string; name?: string | null } } | undefined;
  },
  deps: CompletionCardShareDeps = {},
): Promise<CompletionCardShareResponse> {
  try {
    const userId = context?.user?.id;
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const checkEligibility =
      deps.checkEligibility ?? checkUserCompletionEligibility;
    const eligibility = await checkEligibility(
      userId,
      data.kind,
      data.slug,
      data.locale,
    );

    if (!eligibility.eligible) {
      return {
        success: false,
        error:
          eligibility.reason === 'not_found'
            ? 'Completion item not found.'
            : 'Complete all core lessons and practice challenges to unlock this shareable card.',
      };
    }

    // Opt-in privacy: only include a sanitized display name when requested,
    // and never derive or expose any email address or user identifier.
    const learner = data.includeName
      ? getSafeLearnerDisplayName(context.user?.name)
      : null;

    const payload: CompletionCardPayload = {
      kind: data.kind,
      slug: data.slug,
      locale: data.locale,
      learner,
    };

    const signPayload = deps.signPayload ?? signCompletionCardPayload;
    const signature = await signPayload(payload);

    return {
      success: true,
      data: {
        imagePath: buildCompletionCardPath(payload, signature),
        sharePath: buildCompletionSharePagePath(payload, signature),
        filename: buildCompletionCardFilename(data.kind, data.slug),
        title: eligibility.title,
        learner,
        shareText: buildCompletionShareText({
          kind: data.kind,
          locale: data.locale,
          title: eligibility.title,
          ...(eligibility.moduleOrder !== undefined
            ? { moduleOrder: eligibility.moduleOrder }
            : {}),
        }),
      },
    };
  } catch (error) {
    logger.error('Error generating completion card share link:', error);
    return {
      success: false,
      error: 'Unable to prepare your completion card right now.',
    };
  }
}

export interface PublicCompletionCardShareInput {
  kind?: string | undefined;
  slug?: string | undefined;
  locale?: string | undefined;
  learner?: string | undefined;
  sig?: string | undefined;
}

export type PublicCompletionCardShareResult =
  | {
      valid: true;
      card: CompletionCardRenderProps;
      imagePath: string;
      sharePath: string;
      filename: string;
      shareText: string;
    }
  | {
      valid: false;
      status: 400 | 403 | 404 | 422;
    };

export interface PublicCompletionCardShareDeps {
  resolveCard?: (
    input: CompletionCardQueryInput,
  ) => Promise<CompletionCardRenderProps>;
}

export async function resolvePublicCompletionShareHandler(
  {
    data,
  }: {
    data: PublicCompletionCardShareInput;
  },
  deps: PublicCompletionCardShareDeps = {},
): Promise<PublicCompletionCardShareResult> {
  try {
    const resolveCard = deps.resolveCard ?? resolveCompletionCardFromCatalog;
    const card = await resolveCard({
      kind: data.kind ?? null,
      slug: data.slug ?? null,
      locale: data.locale ?? null,
      learner: data.learner ?? null,
      sig: data.sig ?? null,
    });
    const sig = data.sig?.trim() ?? '';
    const payload: CompletionCardPayload = {
      kind: card.kind,
      slug: card.slug,
      locale: card.locale,
      learner: card.learner,
    };

    return {
      valid: true,
      card,
      imagePath: buildCompletionCardPath(payload, sig),
      sharePath: buildCompletionSharePagePath(payload, sig),
      filename: buildCompletionCardFilename(card.kind, card.slug),
      shareText: buildCompletionShareText({
        kind: card.kind,
        locale: card.locale,
        title: card.title,
        ...(card.moduleOrder !== undefined
          ? { moduleOrder: card.moduleOrder }
          : {}),
      }),
    };
  } catch (error) {
    if (error instanceof OgRenderError) {
      return {
        valid: false,
        status: error.status === 503 ? 403 : error.status,
      };
    }
    logger.error('Error resolving public completion card share:', error);
    return { valid: false, status: 403 };
  }
}
