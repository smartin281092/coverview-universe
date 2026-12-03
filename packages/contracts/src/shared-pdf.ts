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
    // The zone the signer was shown. Optional: pages loaded before 3 December 2026 do not send it.
    zone: signatureZoneSchema.optional(),
  })
  .strict();
export const sharedPdfPublicSchema = sharedPdfInfoSchema
  .omit({ shareUrl: true, emailState: true, createdAt: true })
  .extend({ ownerLabel: z.string().max(100) });
export const sharedPdfOwnerSchema = z.object({ csrfToken: z.string().min(1).max(512) });
/**
 * Where a drawn signature lands on its page: the bounding box of the strokes is scaled to fit the
 * zone, centred, with an 8 % inset. Pad coordinates are 0–1 on a pad three times wider than tall.
 * `page` is the displayed page size in PDF points; strokes come back as fractions of that page
 * (origin top-left) and `thickness` in points. The signed PDF and the live preview both use it.
 */
export function placeSignature(
  zone: SignatureZone,
  page: { width: number; height: number },
  drawing: readonly (readonly [number, number])[][],
) {
  const points = drawing.flat(),
    xs = points.map((p) => p[0] * 3),
    ys = points.map((p) => p[1]);
  const spanX = Math.max(...xs) - Math.min(...xs),
    spanY = Math.max(...ys) - Math.min(...ys);
  // An accepted signature is always larger than these floors: they only keep an unfinished
  // stroke of the live preview finite and centred.
  const width = Math.max(spanX, 0.12),
    height = Math.max(spanY, 0.02),
    left = Math.min(...xs) - (width - spanX) / 2,
    top = Math.min(...ys) - (height - spanY) / 2;
  const zoneWidth = zone.width * page.width,
    zoneHeight = zone.height * page.height,
    inset = Math.min(zoneWidth, zoneHeight) * 0.08;
  const scale = Math.min((zoneWidth - 2 * inset) / width, (zoneHeight - 2 * inset) / height);
  const ox = zone.x * page.width + (zoneWidth - width * scale) / 2,
    oy = zone.y * page.height + (zoneHeight - height * scale) / 2;
  return {
    thickness: Math.max(0.55, Math.min(1.5, scale * 0.012)),
    strokes: drawing.map((stroke) =>
      stroke.map((p): [number, number] => [
        (ox + (p[0] * 3 - left) * scale) / page.width,
        (oy + (p[1] - top) * scale) / page.height,
      ]),
    ),
  };
}
export type SignatureZone = z.infer<typeof signatureZoneSchema>;
export type SharedPdfInfo = z.infer<typeof sharedPdfInfoSchema>;
export type SharedPdfPublic = z.infer<typeof sharedPdfPublicSchema>;
export type SharedPdfSubmit = z.infer<typeof sharedPdfSubmitSchema>;
