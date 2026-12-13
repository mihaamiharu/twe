import { createServerFn } from '@tanstack/react-start';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { workshopApplications } from '@/db/schema';
import { UpdateWorkshopApplicationSchema } from '@/lib/workshop-application';
import { adminMiddleware } from '../auth.mw';

export const getAdminWorkshopApplications = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const list = await db
        .select()
        .from(workshopApplications)
        .orderBy(desc(workshopApplications.createdAt));

      return { success: true as const, data: list };
    } catch {
      console.error('Failed to fetch workshop applications');
      return { success: false as const, error: 'Internal Server Error' };
    }
  });

export const updateWorkshopApplication = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) =>
    UpdateWorkshopApplicationSchema.parse(data),
  )
  .handler(async ({ data: input }) => {
    try {
      await db
        .update(workshopApplications)
        .set({
          status: input.status,
          updatedAt: new Date(),
          ...(input.adminNotes !== undefined
            ? { adminNotes: input.adminNotes }
            : {}),
        })
        .where(eq(workshopApplications.id, input.id));

      return { success: true as const, message: 'Application updated' };
    } catch {
      console.error('Failed to update workshop application');
      return { success: false as const, error: 'Internal Server Error' };
    }
  });
