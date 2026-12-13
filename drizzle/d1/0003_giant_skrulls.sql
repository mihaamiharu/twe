CREATE TABLE `workshop_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_slug` text DEFAULT 'ngulik-playwright-batch-1' NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`contact_handle` text NOT NULL,
	`qa_experience` text NOT NULL,
	`coding_experience` text NOT NULL,
	`motivation` text NOT NULL,
	`deposit_preference` text NOT NULL,
	`deposit_waiver_reason` text,
	`commits_schedule` integer DEFAULT false NOT NULL,
	`commits_ai_sub` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'APPLIED' NOT NULL,
	`admin_notes` text,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	CONSTRAINT "workshopApplications_status_enum" CHECK("workshop_applications"."status" IN ('APPLIED', 'SHORTLISTED', 'INVITED', 'CONFIRMED', 'WAITLISTED', 'DECLINED')),
	CONSTRAINT "workshopApplications_deposit_preference_enum" CHECK("workshop_applications"."deposit_preference" IN ('WILLING', 'WAIVER_REQUESTED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workshop_applications_cohort_email` ON `workshop_applications` (`cohort_slug`,`email`);--> statement-breakpoint
CREATE INDEX `idx_workshop_applications_cohort_status` ON `workshop_applications` (`cohort_slug`,`status`);