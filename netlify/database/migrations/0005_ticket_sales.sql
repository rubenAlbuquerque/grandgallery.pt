CREATE TABLE "ticket_sales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"promoter_id" uuid NOT NULL,
	"chapter" text NOT NULL,
	"lot" text NOT NULL,
	"commission_cents" integer NOT NULL,
	"order_ref" text NOT NULL,
	"refunded" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "ticket_sales_order_uq" ON "ticket_sales" USING btree ("order_ref");--> statement-breakpoint
CREATE INDEX "ticket_sales_promoter_idx" ON "ticket_sales" USING btree ("promoter_id","chapter");