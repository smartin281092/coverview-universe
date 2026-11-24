import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import type { Lsa45Submit } from "@coverview/contracts/public-lsa45";
const instant = (name: string) => timestamp(name, { withTimezone: true, precision: 3 });
// Private intake owned by CoverView, never by the unverified visitor email. The row is also
// the durable outbox and the reception notification; retries cannot create another receipt.
export const publicLsa45Receipts = pgTable(
  "public_lsa45_receipts",
  {
    id: text("id").primaryKey(),
    browserHash: text("browser_hash").notNull(),
    submitKey: text("submit_key").notNull(),
    submitHash: text("submit_hash").notNull(),
    ownerEmail: text("owner_email").notNull(),
    notifyEmail: text("notify_email").notNull(),
    payload: jsonb("payload").$type<Lsa45Submit>().notNull(),
    signedAt: instant("signed_at").notNull().defaultNow(),
    state: text("state").notNull().default("received"),
    objectKey: text("object_key").notNull(),
    pdfHash: text("pdf_hash"),
    pdfSize: integer("pdf_size"),
    emailState: text("email_state").notNull().default("pending"),
    emailStartedAt: instant("email_started_at"),
    emailSentAt: instant("email_sent_at"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: instant("next_attempt_at").notNull().defaultNow(),
    leaseToken: text("lease_token"),
    leaseUntil: instant("lease_until"),
  },
  (table) => [
    uniqueIndex("public_lsa45_submit").on(table.browserHash, table.submitKey),
    index("public_lsa45_owner").on(table.ownerEmail, table.signedAt, table.id),
    index("public_lsa45_pending").on(table.nextAttemptAt),
    check("public_lsa45_state", sql`${table.state} in ('received','completed','failed')`),
    check("public_lsa45_email_state", sql`${table.emailState} in ('pending','sent','failed')`),
    check(
      "public_lsa45_archive",
      sql`${table.state} <> 'completed' or (${table.pdfHash} is not null and ${table.pdfSize} > 0)`,
    ),
  ],
);
