ALTER TABLE "waitlist_entries" ADD COLUMN "client_code" text DEFAULT substr(md5(random()::text || clock_timestamp()::text), 1, 12) NOT NULL;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD COLUMN "pending_update" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "waitlist_client_code_uq" ON "waitlist_entries" USING btree ("client_code");