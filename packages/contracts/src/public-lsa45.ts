import { z } from "zod";
import { authorizationDrawingSchema } from "./authorizations.js";

export const lsa45Template = {
  version: "lsa45-coverview-2026-11-24",
  sha256: "a527f6f0b21a335c4b539b15a1378d49e783f23b4435e8fea876c60881d454cb",
} as const;
export const lsa45NameSchema = z
  .string()
  .trim()
  .min(1)
  .max(161)
  .regex(/^[\p{L}\p{M}\p{N} .’'()-]+$/u);
export const lsa45IdentitySchema = z
  .object({
    fullName: lsa45NameSchema.optional(),
    // Expand-contract: keep accepting the original separate-name submissions.
    lastName: lsa45NameSchema.max(80).optional(),
    firstName: lsa45NameSchema.max(80).optional(),
    email: z
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
  })
  .strict()
  .refine(
    (value) =>
      value.fullName !== undefined
        ? value.firstName === undefined && value.lastName === undefined
        : value.firstName !== undefined && value.lastName !== undefined,
    { message: "Provide a full name or both separate names", path: ["fullName"] },
  );
export const lsa45SubmitSchema = lsa45IdentitySchema
  .safeExtend({
    version: z.literal(lsa45Template.version),
    sourceHash: z.literal(lsa45Template.sha256),
    accepted: z.literal(true),
    drawing: authorizationDrawingSchema,
    website: z.literal(""),
  })
  .strict();
export const lsa45IdSchema = z.string().regex(/^lsa_[0-9a-f-]{36}$/);
export const lsa45StatusSchema = z.object({
  id: lsa45IdSchema,
  state: z.enum(["received", "completed", "failed"]),
  signedAt: z.iso.datetime(),
});
export const lsa45BrowserSchema = z.object({
  csrfToken: z.string().length(64),
  available: z.boolean(),
});
export const lsa45ReceiptSchema = lsa45StatusSchema.extend({
  fullName: z.string().optional(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  place: z.literal("Genève"),
  emailState: z.enum(["pending", "sent", "failed"]),
  pdfHash: z.string().nullable(),
});
export const lsa45ListSchema = z.object({
  canManage: z.boolean(),
  items: z.array(lsa45ReceiptSchema).max(20),
  nextCursor: z.string().max(500).nullable(),
});
export const lsa45QuerySchema = z.object({ cursor: z.string().max(500).optional() }).strict();
export const lsa45ErrorCodes = [
  "LSA45_UNAVAILABLE",
  "LSA45_NOT_FOUND",
  "LSA45_KEY_REUSED",
  "LSA45_CAPACITY",
  "LSA45_ACCESS_DENIED",
] as const;
export type Lsa45Submit = z.infer<typeof lsa45SubmitSchema>;
export type Lsa45Status = z.infer<typeof lsa45StatusSchema>;
export type Lsa45Receipt = z.infer<typeof lsa45ReceiptSchema>;
export function lsa45FullName(identity: Pick<Lsa45Submit, "fullName" | "firstName" | "lastName">) {
  return identity.fullName ?? `${identity.lastName ?? ""} ${identity.firstName ?? ""}`.trim();
}
