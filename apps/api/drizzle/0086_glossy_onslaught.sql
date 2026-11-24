CREATE TABLE "public_lsa45_receipts" (
	"id" text PRIMARY KEY NOT NULL,
	"browser_hash" text NOT NULL,
	"submit_key" text NOT NULL,
	"submit_hash" text NOT NULL,
	"owner_email" text NOT NULL,
	"notify_email" text NOT NULL,
	"payload" jsonb NOT NULL,
	"signed_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"state" text DEFAULT 'received' NOT NULL,
	"object_key" text NOT NULL,
	"pdf_hash" text,
	"pdf_size" integer,
	"email_state" text DEFAULT 'pending' NOT NULL,
	"email_started_at" timestamp (3) with time zone,
	"email_sent_at" timestamp (3) with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"lease_token" text,
	"lease_until" timestamp (3) with time zone,
	CONSTRAINT "public_lsa45_state" CHECK ("public_lsa45_receipts"."state" in ('received','completed','failed')),
	CONSTRAINT "public_lsa45_email_state" CHECK ("public_lsa45_receipts"."email_state" in ('pending','sent','failed')),
	CONSTRAINT "public_lsa45_archive" CHECK ("public_lsa45_receipts"."state" <> 'completed' or ("public_lsa45_receipts"."pdf_hash" is not null and "public_lsa45_receipts"."pdf_size" > 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "public_lsa45_submit" ON "public_lsa45_receipts" USING btree ("browser_hash","submit_key");--> statement-breakpoint
CREATE INDEX "public_lsa45_owner" ON "public_lsa45_receipts" USING btree ("owner_email","signed_at","id");--> statement-breakpoint
CREATE INDEX "public_lsa45_pending" ON "public_lsa45_receipts" USING btree ("next_attempt_at");