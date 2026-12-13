import { z } from 'zod';

export const DEFAULT_WORKSHOP_COHORT = 'ngulik-playwright-batch-1';

export const WORKSHOP_QA_EXPERIENCE_VALUES = [
  'manual_lt_1y',
  'manual_1_3y',
  'manual_3y_plus',
  'junior_automation',
  'other',
] as const;

export type WorkshopQaExperience =
  (typeof WORKSHOP_QA_EXPERIENCE_VALUES)[number];

export const WORKSHOP_CODING_EXPERIENCE_VALUES = [
  'none',
  'postman_basic',
  'some_automation',
] as const;

export type WorkshopCodingExperience =
  (typeof WORKSHOP_CODING_EXPERIENCE_VALUES)[number];

export const WORKSHOP_DEPOSIT_PREFERENCES = [
  'WILLING',
  'WAIVER_REQUESTED',
] as const;

export type WorkshopDepositPreference =
  (typeof WORKSHOP_DEPOSIT_PREFERENCES)[number];

export const WORKSHOP_APPLICATION_STATUSES = [
  'APPLIED',
  'SHORTLISTED',
  'INVITED',
  'CONFIRMED',
  'WAITLISTED',
  'DECLINED',
] as const;

export type WorkshopApplicationStatus =
  (typeof WORKSHOP_APPLICATION_STATUSES)[number];

export const WorkshopApplicationSchema = z
  .object({
    cohortSlug: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .default(DEFAULT_WORKSHOP_COHORT),
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(255),
    contactHandle: z.string().trim().min(4).max(80),
    qaExperience: z.enum(WORKSHOP_QA_EXPERIENCE_VALUES),
    codingExperience: z.enum(WORKSHOP_CODING_EXPERIENCE_VALUES),
    motivation: z.string().trim().min(20).max(1000),
    depositPreference: z.enum(WORKSHOP_DEPOSIT_PREFERENCES),
    depositWaiverReason: z.string().trim().max(600).optional().default(''),
    commitsSchedule: z.literal(true),
    commitsAiSub: z.literal(true),
  })
  .superRefine((data, ctx) => {
    if (
      data.depositPreference === 'WAIVER_REQUESTED' &&
      data.depositWaiverReason.trim().length < 10
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['depositWaiverReason'],
        message: 'Deposit waiver reason must be at least 10 characters.',
      });
    }
  });

export type WorkshopApplicationInput = z.infer<
  typeof WorkshopApplicationSchema
>;

export const UpdateWorkshopApplicationSchema = z.object({
  id: z.string().min(1),
  status: z.enum(WORKSHOP_APPLICATION_STATUSES),
  adminNotes: z.string().max(2000).optional(),
});

export type UpdateWorkshopApplicationInput = z.infer<
  typeof UpdateWorkshopApplicationSchema
>;

/**
 * Escapes CSV cells and neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
 */
export function formatCsvCell(value: string): string {
  const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const escaped = safeValue.replace(/"/g, '""');
  return `"${escaped}"`;
}
