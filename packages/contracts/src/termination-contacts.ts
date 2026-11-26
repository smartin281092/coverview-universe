import { z } from "zod";
export const terminationContactSchema = z.object({
  id: z.number().int(),
  name: z.string().max(100),
  aliases: z.array(z.string()).max(10),
  street: z.string().max(100),
  postalCode: z.string().regex(/^\d{4}$/),
  city: z.string().max(60),
  sourceUrl: z.url(),
  verifiedOn: z.iso.date(),
  addressKind: z.enum(["official", "termination"]),
});
export const terminationContactsSchema = z.object({
  contacts: z.array(terminationContactSchema).max(100),
});
export type TerminationContact = z.infer<typeof terminationContactSchema>;
