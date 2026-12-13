import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { isValidCompletionSlugFormat } from '@/lib/completion-card';
import { authMiddleware } from './auth.mw';
import {
  createCompletionCardShareHandler,
  resolvePublicCompletionShareHandler,
  type CreateCompletionCardShareInput,
  type PublicCompletionCardShareInput,
} from './completion-card-share.server';

export type {
  CompletionCardShareData,
  CompletionCardShareResponse,
  CreateCompletionCardShareInput,
  PublicCompletionCardShareInput,
  PublicCompletionCardShareResult,
} from './completion-card-share.server';

const CreateCompletionCardShareSchema = z.object({
  kind: z.enum(['module', 'track']),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .refine(isValidCompletionSlugFormat, 'Invalid completion card slug'),
  locale: z.enum(['en', 'id']).default('en'),
  includeName: z.boolean().default(false),
});

const ResolvePublicCompletionShareSchema = z.object({
  kind: z.string().optional().catch(undefined),
  slug: z.string().optional().catch(undefined),
  locale: z.string().optional().catch(undefined),
  learner: z.string().optional().catch(undefined),
  sig: z.string().optional().catch(undefined),
});

export const createCompletionCardShare = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) =>
    CreateCompletionCardShareSchema.parse(data) satisfies CreateCompletionCardShareInput,
  )
  .handler(async ({ data, context }) =>
    createCompletionCardShareHandler({ data, context }),
  );

export const resolvePublicCompletionShare = createServerFn({ method: 'GET' })
  .inputValidator((data: unknown) =>
    ResolvePublicCompletionShareSchema.parse(data) satisfies PublicCompletionCardShareInput,
  )
  .handler(async ({ data }) => resolvePublicCompletionShareHandler({ data }));
