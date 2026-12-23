import { createHash, randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import {
  authorizationTexts,
  lsa45NoticeVersion,
  authorizationDocumentSchema,
  authorizationKindSchema,
  authorizationReceiptSchema,
  authorizationSignInputSchema,
  authorizationStatusSchema,
  type AuthorizationDocument,
  type AuthorizationSignInput,
} from "@coverview/contracts";
import type { createDatabase } from "../../platform/db/database.js";
import {
  IdentityError,
  lockProfileActor,
  readDocumentProfile,
  type ProfileActor,
} from "../identity/index.js";
import { assertDocumentProfileTarget, readManagedDocumentProfile } from "../profiles/index.js";
import { authorizationSignatures } from "./authorizations.schema.js";
import {
  createAuthorizationRepository as createBase,
  readAuthorizationStatus as baseStatus,
} from "./authorizations.repository.js";
type Database = ReturnType<typeof createDatabase>["db"];
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const invalid = () => new IdentityError("IDENTITY_ACCESS_DENIED", 422);

// A signed notice is versioned independently of the mandate and the opening log.
type Kind = AuthorizationDocument["kind"];
async function noticeStatus(tx: Database | Tx, userId: string, profileId: string) {
  const [row] = await tx
    .select({ id: authorizationSignatures.id, signedAt: authorizationSignatures.signedAt })
    .from(authorizationSignatures)
    .where(
      and(
        eq(authorizationSignatures.userId, userId),
        eq(authorizationSignatures.profileId, profileId),
        eq(authorizationSignatures.kind, "information"),
        eq(authorizationSignatures.version, lsa45NoticeVersion),
        isNull(authorizationSignatures.revokedAt),
      ),
    )
    .limit(1);
  return { id: row?.id ?? null, signedAt: row?.signedAt.toISOString() ?? null };
}
export async function readAuthorizationStatus(
  tx: Database | Tx,
  userId: string,
  profileId: string,
) {
  const authorizations = await baseStatus(tx, userId, profileId);
  return authorizationStatusSchema.parse({
    ...authorizations,
    information: await noticeStatus(tx, userId, profileId),
  });
}

async function information(tx: Database | Tx, userId: string, profileId: string) {
  await assertDocumentProfileTarget(tx, userId, profileId);
  const self = profileId === "self" ? await readDocumentProfile(tx, userId) : null;
  const managed = self ? null : await readManagedDocumentProfile(tx, userId, profileId);
  const fields: Record<string, unknown> = self
    ? Object.fromEntries(Object.entries(self.fields).map(([k, v]) => [k, v?.value]))
    : managed!.values;
  const profileKind = managed?.kind ?? "person";
  const profileRevision = self?.revision ?? managed!.revision;
  const values: Record<string, string> = {};
  for (const key of [
    "firstName",
    "lastName",
    "companyName",
    "street",
    "postalCode",
    "city",
    "country",
  ]) {
    const value = fields[key];
    if (typeof value === "string" && value) values[key] = value;
  }
  const profileName =
    profileKind === "legal_entity"
      ? (values.companyName ?? "")
      : [values.firstName, values.lastName].filter(Boolean).join(" ");
  const content = {
    kind: "information",
    profileId,
    profileKind,
    profileRevision,
    profileName,
    version: lsa45NoticeVersion,
    title: "LSA 45",
    organization: "CoverView",
    sections: authorizationTexts.information,
    values,
  };
  const status = await noticeStatus(tx, userId, profileId);
  return authorizationDocumentSchema.parse({
    ...content,
    contentHash: digest(content),
    canSign:
      profileKind === "legal_entity"
        ? !!values.companyName
        : !!values.firstName && !!values.lastName,
    signatureId: status.id,
    signedAt: status.signedAt,
  });
}
export function createAuthorizationRepository(db: Database) {
  const base = createBase(db);
  return {
    ...base,
    status: (userId: string, profileId = "self") => readAuthorizationStatus(db, userId, profileId),
    draft: (userId: string, kind: Kind, profileId = "self") =>
      kind === "information"
        ? information(db, userId, profileId)
        : base.draft(userId, kind, profileId),
    async sign(actor: ProfileActor, kind: Kind, input: AuthorizationSignInput, key: string) {
      if (kind !== "information") return base.sign(actor, kind, input, key);
      const data = authorizationSignInputSchema.parse(input);
      authorizationKindSchema.parse(kind);
      if (actor.administratorUserId || !z.uuid().safeParse(key).success) throw invalid();
      return db.transaction(async (tx) => {
        await lockProfileActor(tx, actor);
        await assertDocumentProfileTarget(tx, actor.userId, data.profileId);
        const requestHash = digest({ kind, data });
        const [previous] = await tx
          .select()
          .from(authorizationSignatures)
          .where(
            and(
              eq(authorizationSignatures.userId, actor.userId),
              eq(authorizationSignatures.commandKey, key),
            ),
          )
          .limit(1);
        if (previous) {
          if (previous.requestHash !== requestHash || previous.revokedAt) throw invalid();
          return authorizationReceiptSchema.parse(previous.receipt);
        }
        const document: AuthorizationDocument = await information(tx, actor.userId, data.profileId);
        if (
          document.contentHash !== data.contentHash ||
          document.profileRevision !== data.profileRevision ||
          document.signedAt
        )
          throw new IdentityError("PROFILE_CONFLICT", 409);
        if (!document.canSign || (data.profileId !== "self" && !data.representative))
          throw invalid();
        const normalize = (value: string) =>
          value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("fr");
        if (
          data.profileId === "self" &&
          normalize(data.signerName) !== normalize(document.profileName)
        )
          throw invalid();
        const signedAt = new Date();
        const id = `sig_${randomUUID()}`;
        const content = {
          id,
          document,
          accepted: true as const,
          signerName: data.signerName,
          place: data.place,
          representative: data.representative,
          drawing: data.drawing,
          signedAt: signedAt.toISOString(),
        };
        const receipt = authorizationReceiptSchema.parse({
          ...content,
          integrityHash: digest(content),
        });
        await tx.insert(authorizationSignatures).values({
          id,
          userId: actor.userId,
          managedProfileId: data.profileId === "self" ? null : data.profileId,
          profileId: data.profileId,
          kind,
          version: document.version,
          sessionId: actor.id,
          commandKey: key,
          requestHash,
          receipt,
          signedAt,
        });
        return receipt;
      });
    },
  };
}
