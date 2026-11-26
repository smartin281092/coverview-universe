import { pgTable, integer, jsonb } from "drizzle-orm/pg-core";
import type { TerminationContact } from "@coverview/contracts/termination-contacts";
export const healthTerminationContacts = pgTable("health_termination_contacts", {
  id: integer("id").primaryKey(),
  contact: jsonb("contact").$type<TerminationContact>().notNull(),
});
