CREATE TABLE "wallet_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"managed_profile_id" text,
	"profile_key" text NOT NULL,
	"subject" text NOT NULL,
	"revision" integer NOT NULL,
	"values" jsonb NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_by" text NOT NULL,
	CONSTRAINT "wallet_record_key" CHECK ("wallet_records"."profile_key"=coalesce("wallet_records"."managed_profile_id",'self') and "wallet_records"."revision">0 and jsonb_typeof("wallet_records"."values")='object')
);
--> statement-breakpoint
ALTER TABLE "authorization_signatures" DROP CONSTRAINT "authorization_signatures_kind";--> statement-breakpoint
ALTER TABLE "wallet_records" ADD CONSTRAINT "wallet_records_user_id_identity_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_records" ADD CONSTRAINT "wallet_records_updated_by_identity_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."identity_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_records" ADD CONSTRAINT "wallet_records_user_id_managed_profile_id_managed_profiles_user_id_id_fk" FOREIGN KEY ("user_id","managed_profile_id") REFERENCES "public"."managed_profiles"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_records_scope" ON "wallet_records" USING btree ("user_id","profile_key","subject");--> statement-breakpoint
ALTER TABLE "authorization_signatures" ADD CONSTRAINT "authorization_signatures_kind" CHECK ("authorization_signatures"."kind" in ('procuration','mandate','information'));