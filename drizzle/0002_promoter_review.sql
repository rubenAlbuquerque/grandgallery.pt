ALTER TABLE "waitlist_entries" ADD COLUMN "promoter_status" text;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD COLUMN "promoter_reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD COLUMN "promoter_welcome_sent_at" timestamp with time zone;