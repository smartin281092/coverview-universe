import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  uuid,
  timestamp,
  jsonb,
  integer,
  date,
  index,
  uniqueIndex,
  check,
  foreignKey,
  primaryKey,
} from "drizzle-orm/pg-core";
import { identityUsers } from "../identity/index.js";
import { managedProfiles } from "../profiles/index.js";
const instant = (name: string) =>
  timestamp(name, { withTimezone: true, precision: 3 }).notNull().defaultNow();
const owner = () => ({
  userId: text("user_id")
    .notNull()
    .references(() => identityUsers.id),
  managedProfileId: text("managed_profile_id"),
});
export const walletManual = pgTable(
  "wallet_manual_policies",
  {
    id: uuid("id").primaryKey(),
    ...owner(),
    theme: text("theme").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    subject: text("subject"),
    number: text("policy_number"),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    premium: jsonb("premium"),
    createdAt: instant("created_at"),
  },
  (t) => [
    foreignKey({
      columns: [t.userId, t.managedProfileId],
      foreignColumns: [managedProfiles.userId, managedProfiles.id],
    }),
    index("wallet_manual_scope").on(t.userId, t.managedProfileId, t.createdAt),
    check(
      "wallet_manual_order",
      sql`${t.endsOn} is null or ${t.startsOn} is null or ${t.endsOn}>=${t.startsOn}`,
    ),
    check(
      "wallet_manual_money",
      sql`${t.premium} is null or (jsonb_typeof(${t.premium})='object' and ${t.premium} ?& array['amountMinor','period','currency'] and jsonb_typeof(${t.premium}->'amountMinor')='number' and (${t.premium}->>'amountMinor') ~ '^[0-9]{1,12}$' and ${t.premium}->>'currency' in ('CHF','EUR','USD') and ${t.premium}->>'period' in ('month','quarter','half_year','year','once','unknown'))`,
    ),
  ],
);
export const walletCases = pgTable(
  "wallet_cases",
  {
    id: uuid("id").primaryKey(),
    ...owner(),
    kind: text("kind").notNull(),
    subject: text("subject").notNull(),
    status: text("status").notNull(),
    revision: integer("revision").notNull(),
    seen: integer("seen").notNull().default(0),
    assigned: text("assigned").references(() => identityUsers.id),
    policyId: text("policy_id"),
    documentId: text("document_id"),
    occurredOn: date("occurred_on"),
    createdAt: instant("created_at"),
    updatedAt: instant("updated_at"),
  },
  (t) => [
    foreignKey({
      columns: [t.userId, t.managedProfileId],
      foreignColumns: [managedProfiles.userId, managedProfiles.id],
    }),
    check("wallet_cases_subject", sql`char_length(${t.subject}) between 1 and 140`),
    check(
      "wallet_cases_state",
      sql`${t.status} in ('open','assigned','waiting','resolved') and ${t.revision}>=1 and ${t.seen} between 0 and ${t.revision}`,
    ),
    check(
      "wallet_cases_kind",
      sql`${t.kind} in ('chat','help','claim','offer','review','change','assistance') and (${t.occurredOn} is null or ${t.kind}='claim')`,
    ),
    index("wallet_cases_owner").on(t.userId, t.managedProfileId, t.updatedAt, t.id),
    index("wallet_cases_admin").on(t.status, t.updatedAt, t.id),
    index("wallet_cases_latest").on(t.updatedAt, t.id),
  ],
);
export const walletCaseEvents = pgTable(
  "wallet_case_events",
  {
    caseId: uuid("case_id")
      .notNull()
      .references(() => walletCases.id),
    version: integer("version").notNull(),
    actor: text("actor")
      .notNull()
      .references(() => identityUsers.id),
    author: text("author").notNull(),
    action: text("action").notNull(),
    message: text("message"),
    at: instant("at"),
  },
  (t) => [
    primaryKey({ columns: [t.caseId, t.version] }),
    check(
      "wallet_events_shape",
      sql`${t.version}>=1 and ${t.author} in ('wallet','admin') and ((${t.action} in ('create','reply') and ${t.message} is not null and char_length(btrim(${t.message})) between 1 and 4000) or (${t.action} in ('resolve','assign','reopen') and ${t.author}='admin' and ${t.message} is null))`,
    ),
  ],
);
export const walletReceipts = pgTable(
  "wallet_receipts",
  {
    actor: text("actor")
      .notNull()
      .references(() => identityUsers.id),
    key: text("key").notNull(),
    fingerprint: text("fingerprint").notNull(),
    target: uuid("target").notNull(),
    revision: integer("revision").notNull(),
    at: instant("at"),
  },
  (t) => [primaryKey({ columns: [t.actor, t.key] }), index("wallet_receipt_date").on(t.at)],
);

export const walletRecords = pgTable(
  "wallet_records",
  {
    id: uuid("id").primaryKey(),
    ...owner(),
    profileKey: text("profile_key").notNull(),
    subject: text("subject").notNull(),
    revision: integer("revision").notNull(),
    values: jsonb("values").notNull(),
    updatedAt: instant("updated_at"),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => identityUsers.id),
  },
  (t) => [
    foreignKey({
      columns: [t.userId, t.managedProfileId],
      foreignColumns: [managedProfiles.userId, managedProfiles.id],
    }),
    uniqueIndex("wallet_records_scope").on(t.userId, t.profileKey, t.subject),
    check(
      "wallet_record_key",
      sql`${t.profileKey}=coalesce(${t.managedProfileId},'self') and ${t.revision}>0 and jsonb_typeof(${t.values})='object'`,
    ),
  ],
);
