import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { afterAll, beforeAll, expect, it } from "vitest";
import type { AuthorizationSignInput, WalletEditTerms } from "@coverview/contracts";
import { createDatabase } from "./db/database.js";
import { createIdentityRepository } from "../modules/identity/identity.repository.js";
import { createProfileRepository } from "../modules/identity/identity.profile.repository.js";
import { createManagedProfileRepository } from "../modules/profiles/profiles.repository.js";

import { createAuthorizationRepository } from "../modules/authorizations/index.js";
import { createNoticeRepository } from "../modules/identity/identity.notice.repository.js";
import { createNitroRepository } from "../modules/document-intelligence/wallet-nitro.repository.js";
import { createActionCenterRepository } from "../modules/document-intelligence/document.action-center.repository.js";
import { actionCenterIdentity } from "../modules/document-intelligence/document.action-center.projection.js";

let container: StartedPostgreSqlContainer;
let database: ReturnType<typeof createDatabase>;
async function owner() {
  const actor = await createIdentityRepository(database.db).createSession({
    workosUserId: `user_${randomUUID()}`,
    workosSessionId: `session_${randomUUID()}`,
    email: `wallet-${randomUUID()}@isolated.test`,
    device: "Isolated test",
    tokenHash: createHash("sha256").update(randomUUID()).digest("hex"),
    expiresAt: new Date(Date.now() + 3600000),
    loginStartedAt: new Date(Date.now() - 1000),
    requestId: randomUUID(),
  });
  if (!actor) throw new Error("Isolated owner unavailable");
  return actor;
}
type Actor = Awaited<ReturnType<typeof owner>>;
async function identify(actor: Actor) {
  return createProfileRepository(database.db).save(
    actor.userId,
    actor.id,
    {
      revision: 0,
      step: "information",
      fields: { firstName: "Isolated", lastName: "Person", city: "Genève" },
    },
    randomUUID(),
  );
}
async function input(
  actor: Actor,
  kind: "mandate" | "procuration" | "information" = "mandate",
  profileId = "self",
): Promise<AuthorizationSignInput> {
  const draft = await createAuthorizationRepository(database.db).draft(
    actor.userId,
    kind,
    profileId,
  );
  return {
    profileId,
    profileRevision: draft.profileRevision,
    contentHash: draft.contentHash,
    signerName: profileId === "self" ? draft.profileName : "Représentant de test",
    place: "Genève",
    accepted: true,
    representative: profileId !== "self",
    drawing: [
      [
        [0.1, 0.1],
        [0.5, 0.8],
        [0.8, 0.2],
      ],
    ],
  };
}
beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:18-alpine")
    .withDatabase("coverview_nitro_test")
    .start();
  database = createDatabase({
    DATABASE_URL: container.getConnectionUri(),
    DEPENDENCY_TIMEOUT_MS: 10000,
  });
  await migrate(database.db, {
    migrationsFolder: fileURLToPath(new URL("../../drizzle/", import.meta.url)),
  });
});
afterAll(async () => {
  if (database) await database.pool.end();
  if (container) await container.stop();
});

it("requires a signed LSA notice even after opening it and keeps the mandate independent", async () => {
  const actor = await owner();
  await identify(actor);
  const repo = createAuthorizationRepository(database.db);
  const center = createActionCenterRepository(database.db);
  const id = actionCenterIdentity(actor.userId, "self", "authorization:lsa45");
  await createNoticeRepository(database.db).opened(actor.userId, actor.id);
  expect((await center.details(actor.userId, id)).action.state).toEqual("pending");
  const args = await input(actor, "information");
  const key = randomUUID();
  const receipt = await repo.sign(actor, "information", args, key);
  expect((await repo.sign(actor, "information", args, key)).id).toBe(receipt.id);
  expect((await center.details(actor.userId, id)).action.state).toEqual("complete");
  expect((await repo.status(actor.userId)).mandate.signedAt).toBeNull();
  expect((await repo.receipt(actor.userId, receipt.id)).drawing).toEqual(args.drawing);
  await expect(repo.receipt((await owner()).userId, receipt.id)).rejects.toMatchObject({
    code: "IDENTITY_ACCESS_DENIED",
  });
});
it("scopes manual policies, advisor replies and profile settings to their owner and subject", async () => {
  const user = await owner(),
    other = await owner(),
    staff = await owner();
  const child = await createManagedProfileRepository(database.db).create(
    user,
    {
      kind: "person",
      displayName: "Enfant de test",
      relationship: "child",
      initial: { firstName: "Enfant" },
    },
    randomUUID(),
  );
  const profileId = child.id;
  const a = { userId: user.userId, admin: false },
    outsider = { userId: other.userId, admin: false },
    advisor = { userId: staff.userId, admin: true };
  const db = createNitroRepository(database.pool, null);
  const draft = {
    profileId,
    theme: "moto",
    title: "Moto",
    company: "Test",
    number: "Test",
    premium: { amountMinor: 10000, period: "month", currency: "CHF" },
    subject: null,
    startsOn: "2020-01-01",
    endsOn: null,
  } as const;
  const p = await db.manual(a, randomUUID(), draft);
  expect((await db.portfolio(a.userId, profileId)).totals.lines[0]?.annualMinor).toBe(120000);
  expect((await db.portfolio(a.userId, "self")).policies).toHaveLength(0);
  await expect(db.portfolio(outsider.userId, profileId)).rejects.toMatchObject({ statusCode: 404 });
  const original = (await db.portfolio(a.userId, profileId)).policies[0]!;
  const patch = {
    id: original.id,
    expected: original.editTag!,
    policy: { ...draft, title: "Moto 2", premium: { ...draft.premium, amountMinor: 12000 } },
  };
  const editKey = randomUUID();
  await db.updateManual(a, editKey, patch);
  await db.updateManual(a, editKey, patch);
  await expect(db.updateManual(a, randomUUID(), patch)).rejects.toMatchObject({ statusCode: 409 });
  await expect(db.updateManual(outsider, randomUUID(), patch)).rejects.toMatchObject({
    statusCode: 404,
  });
  expect((await db.portfolio(a.userId, profileId)).totals.lines[0]?.annualMinor).toBe(144000);
  const reviewed: WalletEditTerms = {
    policyId: p.id,
    profileId,
    userId: a.userId,
    revision: 0,
    terms: {
      source: "Relevé de test",
      assistance: null,
      documentId: null,
      pillar: null,
      clauses: [
        {
          kind: "included",
          risk: "Casco collision",
          detail: "Voir les conditions",
          page: 3,
          values: [{ label: "Franchise", value: "500 CHF" }],
        },
        { kind: "conditional", risk: "Équipement", detail: "Sur facture", page: 3 },
        { kind: "missing", risk: "Transport", detail: "En option", page: 4 },
        { kind: "excluded", risk: "Courses", detail: "Exclues sur circuit", page: 4 },
      ],
    },
  };
  const saveKey = randomUUID();
  const receipt = await db.saveTerms(advisor, saveKey, reviewed);
  expect(await db.saveTerms(advisor, saveKey, reviewed)).toEqual(receipt);
  await expect(db.adminFacts(a, a.userId, profileId)).rejects.toMatchObject({ statusCode: 403 });
  await expect(db.saveTerms(a, randomUUID(), reviewed)).rejects.toMatchObject({ statusCode: 403 });
  await expect(
    db.saveTerms(advisor, randomUUID(), { ...reviewed, profileId: "self" }),
  ).rejects.toMatchObject({ statusCode: 404 });
  expect((await db.analysis(a.userId, profileId)).terms).toEqual([
    { policyId: p.id, revision: 1, terms: reviewed.terms },
  ]);
  expect((await db.analysis(a.userId, "self")).terms).toEqual([]);
  await expect(db.analysis(outsider.userId, profileId)).rejects.toMatchObject({ statusCode: 404 });
  const prefs = await db.preferences(a.userId, profileId);
  expect(prefs.values.inflation).toBe(true);
  await db.savePreferences(a, randomUUID(), {
    ...prefs,
    values: { ...prefs.values, goalYear: 2050 },
  });
  await expect(db.savePreferences(a, randomUUID(), prefs)).rejects.toMatchObject({
    statusCode: 409,
  });
  await expect(db.preferences(outsider.userId, profileId)).rejects.toMatchObject({
    statusCode: 404,
  });
  const request = {
    profileId,
    kind: "claim" as const,
    subject: "Accident",
    policyId: p.id,
    occurredOn: "2021-12-01",
    documentId: null,
    message: "Déclaration test",
  };
  const key = randomUUID();
  const [first, replay] = await Promise.all([db.start(a, key, request), db.start(a, key, request)]);
  expect(replay).toEqual(first);
  await expect(db.read(outsider, first.id, profileId)).rejects.toMatchObject({ statusCode: 404 });
  await expect(db.read(a, first.id, "self")).rejects.toMatchObject({ statusCode: 404 });
  const answer = await db.change(advisor, randomUUID(), {
    ...first,
    action: "reply",
    message: "Bien reçu",
  });
  const details = await db.read(a, first.id, profileId);
  expect(details.unread).toBe(true);
  expect(details.events.at(-1)).toMatchObject({ author: "admin", message: "Bien reçu" });
  await db.ack(a, { ...answer, profileId });
  expect((await db.read(a, first.id, profileId)).unread).toBe(false);
  const closed = await db.change(advisor, randomUUID(), { ...answer, action: "resolve" });
  await expect(
    db.change(a, randomUUID(), { ...closed, profileId, message: "Suite" }),
  ).rejects.toMatchObject({ statusCode: 409 });
});
