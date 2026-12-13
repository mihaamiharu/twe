import { createServerFn } from '@tanstack/react-start';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { workshopApplications } from '@/db/schema';
import { logger } from '@/lib/logger';
import {
  WorkshopApplicationSchema,
  type WorkshopApplicationStatus,
} from '@/lib/workshop-application';
import { optionalAuthMiddleware } from './auth.mw';
import { sendWorkshopApplicationNotificationEmail } from './email.server';
import { createRateLimitMiddleware } from './rate-limit.mw';

export type SubmitWorkshopApplicationResponse =
  | { success: true; alreadyApplied: false; id: string }
  | {
      success: true;
      alreadyApplied: true;
      status: WorkshopApplicationStatus;
    }
  | { success: false; error: string };

export const submitWorkshopApplication = createServerFn({ method: 'POST' })
  .middleware([
    optionalAuthMiddleware,
    createRateLimitMiddleware({
      key: 'workshop-apply',
      limit: 5,
      windowMinutes: 60,
    }),
  ])
  .inputValidator((data: unknown) => WorkshopApplicationSchema.parse(data))
  .handler(
    async ({ data: input }): Promise<SubmitWorkshopApplicationResponse> => {
      try {
        const lowerEmail = input.email.toLowerCase();

        const existing = await db.query.workshopApplications.findFirst({
          where: and(
            eq(workshopApplications.cohortSlug, input.cohortSlug),
            eq(workshopApplications.email, lowerEmail),
          ),
        });

        if (existing) {
          return {
            success: true,
            alreadyApplied: true,
            status: existing.status,
          };
        }

        const waiverReason =
          input.depositPreference === 'WAIVER_REQUESTED'
            ? input.depositWaiverReason.trim()
            : null;

        const [created] = await db
          .insert(workshopApplications)
          .values({
            cohortSlug: input.cohortSlug,
            name: input.name,
            email: lowerEmail,
            contactHandle: input.contactHandle,
            qaExperience: input.qaExperience,
            codingExperience: input.codingExperience,
            motivation: input.motivation,
            depositPreference: input.depositPreference,
            depositWaiverReason: waiverReason,
            commitsSchedule: input.commitsSchedule,
            commitsAiSub: input.commitsAiSub,
            status: 'APPLIED',
          })
          .returning();

        if (!created) {
          throw new Error('Failed to create workshop application');
        }

        logger.info(
          `[Workshop] New application from ${lowerEmail} (ID: ${created.id}, deposit: ${created.depositPreference})`,
        );

        await sendWorkshopApplicationNotificationEmail({
          id: created.id,
          cohortSlug: created.cohortSlug,
          name: created.name,
          email: created.email,
          contactHandle: created.contactHandle,
          qaExperience: created.qaExperience,
          codingExperience: created.codingExperience,
          motivation: created.motivation,
          depositPreference: created.depositPreference,
          depositWaiverReason: created.depositWaiverReason,
          createdAt: created.createdAt,
        }).catch((err) => {
          logger.error('[Workshop] Failed to send admin notification:', err);
        });

        return {
          success: true,
          alreadyApplied: false,
          id: created.id,
        };
      } catch (error) {
        logger.error('Error submitting workshop application:', error);
        return {
          success: false,
          error: 'Failed to submit application. Please try again later.',
        };
      }
    },
  );
