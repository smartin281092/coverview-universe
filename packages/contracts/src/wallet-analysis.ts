import { z } from "zod";
import { managedProfileIdSchema as profileId } from "./managed-profiles.js";
import { documentIdSchema } from "./documents.js";
import { walletThemes } from "./wallet-nitro.js";
const integer = z.number().int().nonnegative();
const amount = integer.max(1_000_000_000_000);
const year = z.number().int().min(1900).max(2150);
const label = z.string().trim().min(1).max(200);
const optionalText = z.string().trim().max(160).optional();
export const walletSettings = z
  .strictObject({
    birthPlace: optionalText,
    residencePermit: optionalText,
    crossBorder: z.boolean().optional(),
    frenchTaxId: optionalText,
    drivingSince: z.iso.date().optional(),
    licenceCountry: optionalText,
    licenceClass: optionalText,
    goalMinor: amount.positive().optional(),
    goalYear: year.optional(),
    inflation: z.boolean().default(true),
    alerts: z.boolean().default(true),
  })
  .refine((p) => !p.frenchTaxId || p.crossBorder);
export const walletPreferences = z.strictObject({
  profileId,
  revision: integer,
  values: walletSettings,
});
const amountOrNone = amount.nullable();
const series = z
  .array(
    z.strictObject({
      year,
      paidMinor: amountOrNone,
      valueMinor: amountOrNone,
      returnBps: z.number().int().min(-10000).max(100000).nullable(),
    }),
  )
  .max(120)
  .refine((rows) => rows.every((r, i) => !i || r.year > rows[i - 1]!.year));
export const walletPillar = z
  .strictObject({
    kind: z.enum(["3a", "3b"]),
    asOf: z.iso.date(),
    capitalMinor: amount,
    totalPaidMinor: amount,
    monthlyMinor: amount.max(100_000_000),
    annualFeeBps: integer.max(10000),
    waiverMinor: amountOrNone,
    disabilityMinor: amountOrNone,
    deathMinor: amountOrNone,
    maturityYear: year.nullable(),
    alternatives: z
      .array(
        z.strictObject({
          name: label,
          source: label,
          startingMinor: amount,
          monthlyNetMinor: amount.max(100_000_000),
          feeBps: integer.max(10000),
          annual: z
            .array(z.strictObject({ year, bps: z.number().int().min(-10000).max(100000) }))
            .min(3)
            .max(120)
            .refine((rows) => rows.every((r, i) => i === 0 || r.year > rows[i - 1]!.year)),
        }),
      )
      .max(10)
      .optional(),
    series,
  })
  .refine((p) => p.series.every((r) => r.year <= Number(p.asOf.slice(0, 4))));
const policyId = z.union([documentIdSchema, z.uuid()]);
export const walletClauseLimit = 200;
export const walletValueLimit = 12;
export const walletCoverageValue = z.strictObject({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(240),
});
export const walletTerms = z.strictObject({
  source: label,
  documentId: documentIdSchema.nullable(),
  assistance: z
    .string()
    .regex(/^[+0-9 ()-]{5,35}$/)
    .nullable(),
  clauses: z
    .array(
      z.strictObject({
        kind: z.enum(["included", "excluded", "conditional", "missing"]),
        risk: label,
        detail: z.string().trim().min(1).max(1500),
        // Missing on legacy records. An explicit empty list clears the automatic display.
        values: z.array(walletCoverageValue).max(walletValueLimit).optional(),
        page: integer.positive().max(10000).nullable(),
      }),
    )
    .max(walletClauseLimit),
  pillar: walletPillar.nullable(),
});
export const walletAdminScope = z.strictObject({ userId: label, profileId });
export const walletEditTerms = walletAdminScope.extend({
  policyId,
  revision: integer,
  terms: walletTerms,
});
export const walletTermRow = z.strictObject({
  policyId,
  revision: integer,
  terms: walletTerms,
});
const point = z.strictObject({ year, paidMinor: integer, valueMinor: integer });
const scenario = z.strictObject({
  low: z.array(point),
  median: z.array(point),
  high: z.array(point),
  historical: z.array(point),
});
const solution = z.strictObject({
  policyId,
  projected: scenario,
  annualBps: z.number().nullable(),
  contributionMinor: integer,
  alternatives: z
    .array(
      z.strictObject({
        name: label,
        source: label,
        probability: z.number().min(0).max(1),
        medianMinor: integer,
      }),
    )
    .optional(),
});
export const walletForecast = z.strictObject({
  year,
  targetMinor: integer.nullable(),
  probability: z.number().min(0).max(1).nullable(),
  medianMinor: integer,
  solutions: z.array(solution),
  missing: z.array(policyId),
  asOfYear: year,
  extraMinor: integer.nullable(),
  samples: integer,
});
export const walletAnalysis = z.strictObject({
  terms: z.array(walletTermRow),
  preferences: walletPreferences,
  forecast: walletForecast,
});
export const walletAdminTerms = z.strictObject({
  policies: z.array(
    z.strictObject({
      id: policyId,
      title: label,
      company: label,
      documentIds: z.array(documentIdSchema),
      theme: z.enum(walletThemes),
    }),
  ),
  terms: z.array(walletTermRow),
});
export type WalletPreferences = z.infer<typeof walletPreferences>;
export type WalletPillar = z.infer<typeof walletPillar>;
export type WalletTerms = z.infer<typeof walletTerms>;
export type WalletTermRow = z.infer<typeof walletTermRow>;
export type WalletForecast = z.infer<typeof walletForecast>;
export type WalletAnalysis = z.infer<typeof walletAnalysis>;
export type WalletEditTerms = z.infer<typeof walletEditTerms>;
