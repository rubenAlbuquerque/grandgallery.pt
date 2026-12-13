CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`detail` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `link_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`promoter_id` text NOT NULL,
	`visitor_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `link_visits_promoter_visitor_uq` ON `link_visits` (`promoter_id`,`visitor_hash`);--> statement-breakpoint
CREATE INDEX `link_visits_created_idx` ON `link_visits` (`created_at`);--> statement-breakpoint
CREATE TABLE `passwords` (
	`entry_id` text PRIMARY KEY NOT NULL,
	`hash` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`window_start` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`visitor_hash` text NOT NULL,
	`page` text NOT NULL,
	`source` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_visits_day_visitor_page_uq` ON `site_visits` (`day`,`visitor_hash`,`page`);--> statement-breakpoint
CREATE INDEX `site_visits_created_idx` ON `site_visits` (`created_at`);--> statement-breakpoint
CREATE TABLE `ticket_sales` (
	`id` text PRIMARY KEY NOT NULL,
	`promoter_id` text NOT NULL,
	`chapter` text NOT NULL,
	`lot` text NOT NULL,
	`commission_cents` integer NOT NULL,
	`order_ref` text NOT NULL,
	`refunded` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_sales_order_uq` ON `ticket_sales` (`order_ref`);--> statement-breakpoint
CREATE INDEX `ticket_sales_promoter_idx` ON `ticket_sales` (`promoter_id`,`chapter`);--> statement-breakpoint
CREATE TABLE `tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`purpose` text NOT NULL,
	`entry_id` text,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tokens_hash_uq` ON `tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `tokens_entry_idx` ON `tokens` (`entry_id`);--> statement-breakpoint
CREATE TABLE `waitlist_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`email_raw` text NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`instagram` text,
	`favorite_chapter` text,
	`locale` text DEFAULT 'en' NOT NULL,
	`ref_code` text NOT NULL,
	`client_code` text NOT NULL,
	`pending_update` text,
	`referred_by` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`confirmed_at` integer,
	`flagged` integer DEFAULT false NOT NULL,
	`utm_source` text,
	`utm_medium` text,
	`utm_campaign` text,
	`utm_content` text,
	`referrer` text,
	`ip_hash` text,
	`consent_at` integer NOT NULL,
	`consent_version` text NOT NULL,
	`marketing_opt_in` integer DEFAULT false NOT NULL,
	`wants_promoter` integer DEFAULT false NOT NULL,
	`promoter_status` text,
	`promoter_reviewed_at` integer,
	`promoter_welcome_sent_at` integer,
	`last_moved_up_email_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `waitlist_email_uq` ON `waitlist_entries` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `waitlist_ref_code_uq` ON `waitlist_entries` (`ref_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `waitlist_client_code_uq` ON `waitlist_entries` (`client_code`);--> statement-breakpoint
CREATE INDEX `waitlist_referred_by_idx` ON `waitlist_entries` (`referred_by`);--> statement-breakpoint
CREATE INDEX `waitlist_status_idx` ON `waitlist_entries` (`status`);--> statement-breakpoint
CREATE INDEX `waitlist_created_idx` ON `waitlist_entries` (`created_at`);--> statement-breakpoint
CREATE INDEX `waitlist_confirmed_idx` ON `waitlist_entries` (`confirmed_at`);