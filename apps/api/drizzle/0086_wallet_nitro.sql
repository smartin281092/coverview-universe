CREATE TABLE "wallet_case_events" (
	"case_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"actor" text NOT NULL,
	"author" text NOT NULL,
	"action" text NOT NULL,
	"message" text,
	"at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_case_events_case_id_version_pk" PRIMARY KEY("case_id","version"),
	CONSTRAINT "wallet_events_shape" CHECK ("wallet_case_events"."version">=1 and "wallet_case_events"."author" in ('wallet','admin') and (("wallet_case_events"."action" in ('create','reply') and "wallet_case_events"."message" is not null and char_length(btrim("wallet_case_events"."message")) between 1 and 4000) or ("wallet_case_events"."action" in ('resolve','assign','reopen') and "wallet_case_events"."author"='admin' and "wallet_case_events"."message" is null)))
);
--> statement-breakpoint
CREATE TABLE "wallet_cases" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"managed_profile_id" text,
	"kind" text NOT NULL,
	"subject" text NOT NULL,
	"status" text NOT NULL,
	"revision" integer NOT NULL,
	"seen" integer DEFAULT 0 NOT NULL,
	"assigned" text,
	"policy_id" text,
	"document_id" text,
	"occurred_on" date,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_cases_subject" CHECK (char_length("wallet_cases"."subject") between 1 and 140),
	CONSTRAINT "wallet_cases_state" CHECK ("wallet_cases"."status" in ('open','assigned','waiting','resolved') and "wallet_cases"."revision">=1 and "wallet_cases"."seen" between 0 and "wallet_cases"."revision"),
	CONSTRAINT "wallet_cases_kind" CHECK ("wallet_cases"."kind" in ('chat','help','claim','offer','review','change','assistance') and ("wallet_cases"."occurred_on" is null or "wallet_cases"."kind"='claim'))
);
--> statement-breakpoint
CREATE TABLE "wallet_manual_policies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"managed_profile_id" text,
	"theme" text NOT NULL,
	"title" text NOT NULL,
	"company" text NOT NULL,
	"subject" text,
	"policy_number" text,
	"starts_on" date,
	"ends_on" date,
	"premium" jsonb,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_manual_order" CHECK ("wallet_manual_policies"."ends_on" is null or "wallet_manual_policies"."starts_on" is null or "wallet_manual_policies"."ends_on">="wallet_manual_policies"."starts_on"),
	CONSTRAINT "wallet_manual_money" CHECK ("wallet_manual_policies"."premium" is null or (jsonb_typeof("wallet_manual_policies"."premium")='object' and "wallet_manual_policies"."premium" ?& array['amountMinor','period','currency'] and jsonb_typeof("wallet_manual_policies"."premium"->'amountMinor')='number' and ("wallet_manual_policies"."premium"->>'amountMinor') ~ '^[0-9]{1,12}$' and "wallet_manual_policies"."premium"->>'currency' in ('CHF','EUR','USD') and "wallet_manual_policies"."premium"->>'period' in ('month','quarter','half_year','year','once','unknown')))
);
--> statement-breakpoint
CREATE TABLE "wallet_receipts" (
	"actor" text NOT NULL,
	"key" text NOT NULL,
	"fingerprint" text NOT NULL,
	"target" uuid NOT NULL,
	"revision" integer NOT NULL,
	"at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_receipts_actor_key_pk" PRIMARY KEY("actor","key")
);
--> statement-breakpoint
ALTER TABLE "managed_profiles" ADD COLUMN "wallet_relationship" text;--> statement-breakpoint
ALTER TABLE "wallet_case_events" ADD CONSTRAINT "wallet_case_events_case_id_wallet_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."wallet_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_case_events" ADD CONSTRAINT "wallet_case_events_actor_identity_users_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_cases" ADD CONSTRAINT "wallet_cases_user_id_identity_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_cases" ADD CONSTRAINT "wallet_cases_assigned_identity_users_id_fk" FOREIGN KEY ("assigned") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_cases" ADD CONSTRAINT "wallet_cases_user_id_managed_profile_id_managed_profiles_user_id_id_fk" FOREIGN KEY ("user_id","managed_profile_id") REFERENCES "public"."managed_profiles"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_manual_policies" ADD CONSTRAINT "wallet_manual_policies_user_id_identity_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_manual_policies" ADD CONSTRAINT "wallet_manual_policies_user_id_managed_profile_id_managed_profiles_user_id_id_fk" FOREIGN KEY ("user_id","managed_profile_id") REFERENCES "public"."managed_profiles"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_receipts" ADD CONSTRAINT "wallet_receipts_actor_identity_users_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wallet_cases_owner" ON "wallet_cases" USING btree ("user_id","managed_profile_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "wallet_cases_admin" ON "wallet_cases" USING btree ("status","updated_at","id");--> statement-breakpoint
CREATE INDEX "wallet_cases_latest" ON "wallet_cases" USING btree ("updated_at","id");--> statement-breakpoint
CREATE INDEX "wallet_manual_scope" ON "wallet_manual_policies" USING btree ("user_id","managed_profile_id","created_at");--> statement-breakpoint
CREATE INDEX "wallet_receipt_date" ON "wallet_receipts" USING btree ("at");--> statement-breakpoint
ALTER TABLE "managed_profiles" ADD CONSTRAINT "managed_profiles_relationship" CHECK ("managed_profiles"."wallet_relationship" is null or ("managed_profiles"."kind" = 'person' and "managed_profiles"."wallet_relationship" in ('partner','child','other')));