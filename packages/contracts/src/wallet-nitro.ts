import { z } from "zod";
import { managedProfileIdSchema as profileId } from "./managed-profiles.js";
import { insurancePremiumSchema, documentIdSchema } from "./documents.js";

export const walletThemes = [
  "auto",
  "sante",
  "menage",
  "prevoyance",
  "voyages",
  "juridique",
  "moto",
  "scooter",
  "entreprise",
  "autre",
  "laa",
  "pgm",
  "cyber",
  "lpp",
  "complementaire",
  "laac",
  "batiment",
  "rcprivee",
  "rcpro",
  "deces",
  "invalidite",
  "animaux",
  "velo",
  "bateau",
  "valeurs",
  "inventaire",
  "exploitation",
  "construction",
  "loyer",
] as const;
const theme = z.enum(walletThemes);
const text = (n: number) => z.string().trim().min(1).max(n);
const revision = z.number().int().nonnegative();
const id = z.uuid();
const policyId = z.union([documentIdSchema, id]);
export const nitroScope = z.strictObject({ profileId });
export const nitroPolicyInput = z
  .strictObject({
    profileId,
    theme,
    title: text(140),
    company: text(160),
    subject: text(240).nullable(),
    number: text(240).nullable(),
    startsOn: z.iso.date().nullable(),
    endsOn: z.iso.date().nullable(),
    premium: insurancePremiumSchema.nullable(),
  })
  .refine((p) => !p.startsOn || !p.endsOn || p.endsOn >= p.startsOn, {
    message: "Dates incohérentes",
  });
const editTag = z.string().regex(/^[a-f0-9]{64}$/);
export const nitroPolicyChange = z.strictObject({
  id,
  expected: editTag,
  policy: nitroPolicyInput,
});
export type WalletPolicyChange = z.infer<typeof nitroPolicyChange>;
export const nitroPolicy = nitroPolicyInput.safeExtend({
  editTag: editTag.optional(),
  id: policyId,
  annualMinor: z.number().int().nonnegative().nullable(),
  source: z.enum(["manual", "document"]),
  documentIds: z.array(documentIdSchema),
  state: z.enum(["active", "unknown", "expired", "upcoming"]),
});
export const nitroPortfolio = z.object({
  profileId,
  totals: z.object({
    partial: z.boolean(),
    lines: z.array(
      z.object({
        currency: insurancePremiumSchema.shape.currency,
        annualMinor: z.number().int().nonnegative(),
      }),
    ),
  }),
  documentsEnabled: z.boolean(),
  policies: z.array(nitroPolicy),
  unassigned: z.number().int().min(0),
  billedIds: z.array(policyId).optional(),
});
export const nitroKinds = [
  "chat",
  "help",
  "claim",
  "offer",
  "review",
  "change",
  "assistance",
] as const;
const kind = z.enum(nitroKinds);
const status = z.enum(["open", "assigned", "waiting", "resolved"]);
const entry = text(4000);
export const nitroCreate = z
  .strictObject({
    profileId,
    kind,
    subject: text(140),
    message: entry,
    policyId: policyId.nullable(),
    occurredOn: z.iso.date().nullable(),
    documentId: documentIdSchema.nullable(),
  })
  .refine((v) => !v.occurredOn || v.kind === "claim");
export const nitroList = z.strictObject({
  profileId,
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
});
export const nitroAdminList = z.strictObject({
  status: status.optional(),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
});
const beforeVersion = z.coerce.number().int().min(2).max(2147483647).optional();
export const nitroTarget = z.strictObject({ id, profileId, beforeVersion });
export const nitroAdminTarget = z.strictObject({ id, beforeVersion });
export const nitroReply = z.strictObject({ id, profileId, revision, message: entry });
export const nitroAdminCommand = z.discriminatedUnion("action", [
  z.strictObject({ id, revision, action: z.literal("reply"), message: entry }),
  z.strictObject({ id, revision, action: z.literal("assign") }),
  z.strictObject({ id, revision, action: z.literal("resolve") }),
  z.strictObject({ id, revision, action: z.literal("reopen") }),
]);
export const nitroAck = z.strictObject({ id, revision, profileId });
export const nitroReceipt = z.object({ id, revision });
const instant = z.iso.datetime();
export const nitroSummary = z.object({
  id,
  profileId,
  kind,
  status,
  subject: text(140),
  policyId: policyId.nullable(),
  revision,
  createdAt: instant,
  updatedAt: instant,
  unread: z.boolean(),
  owned: z.boolean(),
  assigned: z.boolean(),
  // Staff-only values. Client projections never set them.
  userId: z.string().optional(),
  profileName: z.string().optional(),
});
export const nitroPending = z.object({ count: z.number().int().nonnegative() });
export const nitroQueue = z.object({
  unreadCount: z.number().int().nonnegative(),
  items: z.array(nitroSummary),
  nextOffset: z.number().nullable(),
});
export const nitroThread = nitroSummary.extend({
  occurredOn: z.iso.date().nullable(),
  documentId: documentIdSchema.nullable(),
  events: z.array(
    z.object({
      version: revision,
      at: instant,
      author: z.enum(["wallet", "admin"]),
      action: z.enum(["create", "reply", "resolve", "assign", "reopen"]),
      message: entry.nullable(),
    }),
  ),
});
export type WalletPolicy = z.infer<typeof nitroPolicy>;
export type WalletPolicyInput = z.infer<typeof nitroPolicyInput>;
export type WalletRequest = z.infer<typeof nitroCreate>;
export type WalletThread = z.infer<typeof nitroThread>;
export type WalletSummary = z.infer<typeof nitroSummary>;
export type WalletCommand = z.infer<typeof nitroAdminCommand>;
export type WalletReply = z.infer<typeof nitroReply>;
export type WalletReceipt = z.infer<typeof nitroReceipt>;
