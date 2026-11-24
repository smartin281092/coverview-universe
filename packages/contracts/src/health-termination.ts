import { z } from "zod";
import { authorizationDrawingSchema } from "./authorizations.js";

// Local document contract. No submission, account or server-side cancellation is implied.
const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[\p{L}\p{M}\p{N} .,’'()&+/#:–-]+$/u);
export const healthTerminationDetailsSchema = z
  .object({
    fullName: line(120),
    street: line(100),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{4}$/),
    city: line(60),
    email: z.union([z.literal(""), z.email().max(254)]),
    insurer: line(100),
    insurerStreet: line(100),
    insurerPostalCode: z
      .string()
      .trim()
      .regex(/^\d{4}$/),
    insurerCity: line(60),
    policyNumber: line(60),
    terminationDate: z.iso.date().refine((value) => /-(12-31|06-30)$/.test(value)),
    ordinaryModelConfirmed: z.boolean(),
    place: line(60),
  })
  .strict();

export const healthTerminationSchema = healthTerminationDetailsSchema
  .extend({
    issuedOn: z.iso.date(),
    accepted: z.literal(true),
    drawing: authorizationDrawingSchema,
  })
  .superRefine((value, ctx) => {
    if (value.terminationDate <= value.issuedOn)
      ctx.addIssue({ code: "custom", path: ["terminationDate"], message: "FUTURE_DATE_REQUIRED" });
    if (value.terminationDate.endsWith("06-30") && !value.ordinaryModelConfirmed)
      ctx.addIssue({
        code: "custom",
        path: ["ordinaryModelConfirmed"],
        message: "ORDINARY_MODEL_REQUIRED",
      });
  });
export type HealthTerminationDetails = z.infer<typeof healthTerminationDetailsSchema>;
export type HealthTermination = z.infer<typeof healthTerminationSchema>;
