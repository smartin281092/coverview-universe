import { z } from "zod";
import { authorizationDrawingSchema } from "./authorizations.js";
export const sharedPdfIdSchema = z.uuid();
export const sharedPdfTokenSchema = z.string().regex(/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/);
export const signatureZoneSchema = z
  .object({
    page: z.number().int().min(1).max(30),
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().min(0.05).max(1),
    height: z.number().min(0.025).max(1),
  })
  .strict()
  .refine((v) => v.x + v.width <= 1.000001 && v.y + v.height <= 1.000001);
export const sharedPdfUploadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[^/\\]+\.pdf$/i)
      .refine((value) =>
        [...value].every((char) => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127),
      ),
    content: z
      .string()
      .min(8)
      .max(13981016)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  })
  .strict();
export const sharedPdfStateSchema = z.enum([
  "checking",
  "rejected",
  "draft",
  "shared",
  "received",
  "completed",
  "failed",
  "revoked",
]);
export const sharedPdfInfoSchema = z.object({
  id: sharedPdfIdSchema,
  name: z.string().max(120),
  state: sharedPdfStateSchema,
  pages: z.number().int().min(0).max(30),
  sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
  zone: signatureZoneSchema.nullable(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  signedAt: z.iso.datetime().nullable(),
  emailState: z.enum(["pending", "sent", "failed"]),
  shareUrl: z.url().nullable(),
});
export const sharedPdfListSchema = z.object({
  items: z.array(sharedPdfInfoSchema).max(50),
  nextCursor: z.uuid().nullable(),
});
export const sharedPdfAccessSchema = z.object({ token: sharedPdfTokenSchema }).strict();
export const sharedPdfPublishSchema = z
  .object({ zone: signatureZoneSchema, sourceHash: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
export const sharedPdfSubmitSchema = sharedPdfAccessSchema
  .extend({
    sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
    drawing: authorizationDrawingSchema,
    accepted: z.literal(true),
  })
  .strict();
export const sharedPdfPublicSchema = sharedPdfInfoSchema
  .omit({ shareUrl: true, emailState: true, createdAt: true })
  .extend({ ownerLabel: z.string().max(100) });
export const sharedPdfOwnerSchema = z.object({ csrfToken: z.string().min(1).max(512) });
export type SignatureZone = z.infer<typeof signatureZoneSchema>;
export type SharedPdfInfo = z.infer<typeof sharedPdfInfoSchema>;
export type SharedPdfPublic = z.infer<typeof sharedPdfPublicSchema>;
export type SharedPdfSubmit = z.infer<typeof sharedPdfSubmitSchema>;
