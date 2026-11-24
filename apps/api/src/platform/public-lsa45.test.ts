import { randomBytes, randomUUID } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, afterAll, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import { lsa45SubmitSchema, lsa45Template } from "@coverview/contracts/public-lsa45";
import { createDatabase } from "./db/database.js";
import { parseEnvironment } from "./config.js";
import { buildServer } from "./server.js";
import {
  createLsa45Repository,
  fingerprint,
  type Lsa45Row,
} from "../modules/public-lsa45/lsa45.repository.js";
import { createSignedLsa45 } from "../modules/public-lsa45/lsa45.pdf.js";
import { processLsa45Receipts } from "../modules/public-lsa45/lsa45.jobs.js";
import { createIdentityRepository } from "../modules/identity/identity.repository.js";
import { createIdentityService } from "../modules/identity/identity.service.js";
import { randomSecret, secretHash } from "../modules/identity/identity.security.js";
import type { IdentityProvider, RemoteSession } from "../modules/identity/identity.workos.js";
import { identityAdminPermissions, identitySessions } from "../modules/identity/identity.schema.js";
import { eq } from "drizzle-orm";
import type { MailMessage } from "./mailer.js";

let container: StartedPostgreSqlContainer;
let database: ReturnType<typeof createDatabase>;
let repository: ReturnType<typeof createLsa45Repository>;
const owner = { ownerEmail: "owner@coverview.test", notifyEmail: "owner@coverview.test" };
// Test data only; these tests exercise real PostgreSQL and PDF production, never a real client signature.
const input = lsa45SubmitSchema.parse({
  firstName: "Élodie",
  lastName: "Test de réception",
  email: "signataire@coverview.test",
  version: lsa45Template.version,
  sourceHash: lsa45Template.sha256,
  accepted: true,
  website: "",
  drawing: [
    [
      [0.12, 0.8],
      [0.25, 0.2],
      [0.4, 0.7],
      [0.7, 0.3],
      [0.85, 0.55],
    ],
  ],
});
beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:18-alpine")
    .withDatabase("coverview_test")
    .start();
  database = createDatabase({
    DATABASE_URL: container.getConnectionUri(),
    DEPENDENCY_TIMEOUT_MS: 10000,
  });
  await migrate(database.db, {
    migrationsFolder: fileURLToPath(new URL("../../drizzle/", import.meta.url)),
  });
  repository = createLsa45Repository(database.pool);
}, 60000);
afterAll(async () => {
  await database?.pool.end();
  await container?.stop();
});

it("retains one immutable signature under concurrent retries and rejects altered content", async () => {
  const browser = fingerprint(randomUUID()),
    key = randomUUID();
  const results = await Promise.all(
    Array.from({ length: 4 }, () => repository.submit(browser, key, input, owner)),
  );
  expect(new Set(results.map((row) => row.id)).size).toBe(1);
  expect((await repository.recover(key, browser)).id).toBe(results[0]!.id);
  await expect(repository.recover(key, fingerprint("other-browser"))).rejects.toMatchObject({
    code: "LSA45_NOT_FOUND",
  });
  await expect(
    repository.submit(browser, key, { ...input, lastName: "Autre nom" }, owner),
  ).rejects.toMatchObject({ code: "LSA45_KEY_REUSED" });
  const id = results[0]!.id;
  await expect(repository.status(id, fingerprint("another-browser"))).rejects.toMatchObject({
    code: "LSA45_NOT_FOUND",
  });
  expect(await repository.list(input.email, owner.ownerEmail)).toEqual({
    canManage: false,
    items: [],
    nextCursor: null,
  });
  const list = await repository.list(owner.ownerEmail, owner.ownerEmail);
  expect(list.items.filter((row) => row.id === id)).toHaveLength(1);
  expect(list.items.find((row) => row.id === id)).toMatchObject({
    firstName: input.firstName,
    email: input.email,
    state: "received",
    place: "Genève",
  });
  expect(JSON.stringify(list)).not.toContain("drawing");
  await expect(repository.archive(id, input.email, owner.ownerEmail)).rejects.toMatchObject({
    code: "LSA45_NOT_FOUND",
  });
});

it("generates a stable two-page original with the receipt attached and Swiss signing date", async () => {
  const signedAt = new Date("2026-11-23T23:30:00.000Z");
  const row = {
    id: `lsa_${randomUUID()}`,
    payload: input,
    signed_at: signedAt,
    submit_hash: fingerprint(JSON.stringify(input)),
  };
  const first = await createSignedLsa45(row),
    second = await createSignedLsa45(row);
  expect(
    fingerprint(
      await readFile(new URL("../../../www/public/documents/lsa45/original.pdf", import.meta.url)),
    ),
  ).toBe(lsa45Template.sha256);
  expect(fingerprint(first)).toBe(fingerprint(second));
  const pdf = await PDFDocument.load(first);
  expect(pdf.getPageCount()).toBe(2);
  expect(pdf.getCreationDate()).toEqual(signedAt);
  expect(pdf.getPage(1).getSize()).toEqual({ width: 596, height: 842 });
  // The visual oracle and text extraction read this exact file, not a separate mock renderer.
  const folder = new URL("../../../../.preview/", import.meta.url);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("lsa45-generated.pdf", folder), first);
});

it("protects the public boundary and denies private archive reads without an authenticated session", async () => {
  const example = parseEnv(
    await readFile(new URL("../../../../.env.example", import.meta.url), "utf8"),
  );
  const config = parseEnvironment({
    ...example,
    DATABASE_URL: container.getConnectionUri(),
    AUTH_ENABLED: "false",
    DOCUMENTS_ENABLED: "false",
    PUBLIC_LSA45_ENABLED: "false",
    PARTNER_JOBS_ENABLED: "false",
    LOG_LEVEL: "silent",
  });
  const app = await buildServer(config);
  try {
    const host = new URL(config.AUTH_API_ORIGIN).host;
    const browser = await app.inject({
      url: "/public/lsa45/browser",
      headers: { host, origin: config.AUTH_WWW_ORIGIN },
    });
    expect(browser.statusCode).toBe(200);
    expect(browser.json()).toMatchObject({ available: false });
    expect(
      (
        await app.inject({
          url: "/public/lsa45/browser",
          headers: { host, origin: "https://foreign.test" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (await app.inject({ url: "/public/lsa45/browser", headers: { host: "foreign.test" } }))
        .statusCode,
    ).toBe(403);
    const cookie = String(browser.headers["set-cookie"]).split(";")[0]!;
    expect(cookie).toMatch(/^cv_lsa45=/);
    expect(String(browser.headers["set-cookie"])).toContain("HttpOnly");
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/public/lsa45",
          headers: {
            host,
            origin: config.AUTH_WWW_ORIGIN,
            cookie,
            "x-csrf-token": browser.json<{ csrfToken: string }>().csrfToken,
            "idempotency-key": randomUUID(),
          },
          payload: input,
        })
      ).statusCode,
    ).toBe(503);
    for (const prefix of ["/admin", "/wallet"]) {
      expect(
        (await app.inject({ url: `${prefix}/lsa45`, headers: { host, cookie } })).statusCode,
      ).toBe(503);
      expect(
        (
          await app.inject({
            url: `${prefix}/lsa45/lsa_${randomUUID()}/pdf`,
            headers: { host, cookie },
          })
        ).statusCode,
      ).toBe(503);
    }
  } finally {
    await app.close();
  }
});

it("preserves a combined identity without guessing name boundaries and keeps legacy receipts readable", async () => {
  const rest = { ...input };
  delete rest.firstName;
  delete rest.lastName;
  const fullName = "De la Fontaine Élodie Marie";
  const combined = lsa45SubmitSchema.parse({ ...rest, fullName });
  for (const identity of [
    {},
    { fullName: "" },
    { fullName: "A".repeat(162) },
    { fullName, firstName: "Élodie" },
  ])
    expect(lsa45SubmitSchema.safeParse({ ...rest, ...identity }).success).toBe(false);
  expect(lsa45SubmitSchema.safeParse(input).success).toBe(true);
  const browser = fingerprint(randomUUID());
  const result = await repository.submit(browser, randomUUID(), combined, owner);
  const row = (
    await database.pool.query<Lsa45Row>("select * from public_lsa45_receipts where id=$1", [
      result.id,
    ])
  ).rows[0]!;
  expect(row.payload).toMatchObject({ fullName, email: input.email });
  expect(row.payload).not.toHaveProperty("firstName");
  expect(row.payload).not.toHaveProperty("lastName");
  const list = await repository.list(owner.ownerEmail, owner.ownerEmail);
  expect(list.items.find((item) => item.id === result.id)).toMatchObject({ fullName });
  expect(list.items.some((item) => item.firstName === input.firstName)).toBe(true);
  const pdf = await createSignedLsa45(row);
  await writeFile(new URL("../../../../.preview/lsa45-full-name.pdf", import.meta.url), pdf);
});

it("rejects missing consent, invisible signatures, changed templates and oversized inputs", () => {
  for (const patch of [
    { accepted: false },
    { drawing: [] },
    {
      drawing: [
        [
          [0, 0],
          [0, 0],
        ],
      ],
    },
    { sourceHash: randomBytes(32).toString("hex") },
    { version: "old" },
    { email: "no-address" },
    { lastName: "A".repeat(81) },
    { website: "spam" },
  ])
    expect(lsa45SubmitSchema.safeParse({ ...input, ...patch }).success).toBe(false);
});

it("enforces session, owner, admin permission, MFA, CSRF and browser ownership at HTTP boundaries", async () => {
  const example = parseEnv(
    await readFile(new URL("../../../../.env.example", import.meta.url), "utf8"),
  );
  const config = parseEnvironment({
    ...example,
    DATABASE_URL: container.getConnectionUri(),
    AUTH_ENABLED: "true",
    DOCUMENTS_ENABLED: "false",
    PUBLIC_LSA45_ENABLED: "false",
    PARTNER_JOBS_ENABLED: "false",
    LOG_LEVEL: "silent",
    WORKOS_API_KEY: "fixture_not_real",
    WORKOS_CLIENT_ID: "client_fixture",
    AUTH_SESSION_SECRET: Buffer.alloc(32, 3).toString("base64"),
    LSA45_OWNER_EMAIL: owner.ownerEmail,
  });
  const remotes: RemoteSession[] = [];
  const unused = () => Promise.reject(new Error("Unused explicit WorkOS test double"));
  const provider: IdentityProvider = {
    authorization: unused,
    exchange: unused,
    revoke: unused,
    factors: unused,
    enroll: unused,
    challengeEnrollment: unused,
    cancelEnrollment: unused,
    challenge: unused,
    verify: unused,
    sessions: (id) => Promise.resolve(remotes.filter((remote) => remote.userId === id)),
  };
  const identities = createIdentityRepository(database.db);
  const service = createIdentityService(config, identities, provider, () => undefined);
  const app = await buildServer(config, undefined, service);
  // Activate intake routes after registration to isolate HTTP checks from workers. The actual
  // Redis/S3/Mailpit pipeline is exercised separately by the local end-to-end evidence.
  config.PUBLIC_LSA45_ENABLED = true;
  const host = new URL(config.AUTH_API_ORIGIN).host,
    origin = config.AUTH_WWW_ORIGIN;
  const request = (url: string, cookie?: string) =>
    app.inject({ url, headers: { host, ...(cookie ? { cookie } : {}) } });
  async function login(email: string) {
    const token = randomSecret(),
      workosUserId = `user_${randomUUID()}`,
      workosSessionId = `session_${randomUUID()}`,
      createdAt = new Date(Date.now() - 1000),
      expiresAt = new Date(Date.now() + 3600000);
    await identities.createSession({
      workosUserId,
      workosSessionId,
      email,
      device: "Synthetic LSA45 test",
      tokenHash: secretHash(token),
      expiresAt,
      loginStartedAt: createdAt,
      requestId: randomUUID(),
    });
    remotes.push({
      id: workosSessionId,
      userId: workosUserId,
      status: "active",
      authMethod: "magic_code",
      createdAt: createdAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    });
    const cookie = `cv_session=${token}`,
      me = await request("/identity/me", cookie);
    expect(me.statusCode).toBe(200);
    return { cookie, ...me.json<{ user: { id: string }; session: { id: string } }>() };
  }
  try {
    const browser = await app.inject({ url: "/public/lsa45/browser", headers: { host, origin } });
    const cookie = String(browser.headers["set-cookie"]).split(";")[0]!,
      key = randomUUID();
    const headers = {
      host,
      origin,
      cookie,
      "x-csrf-token": browser.json<{ csrfToken: string }>().csrfToken,
      "idempotency-key": key,
    };
    const badHeaders = [
      { ...headers, origin: "https://foreign.test" },
      { ...headers, "x-csrf-token": "é".repeat(64) },
      { ...headers, cookie: "" },
    ];
    for (const bad of badHeaders)
      expect(
        (await app.inject({ method: "POST", url: "/public/lsa45", headers: bad, payload: input }))
          .statusCode,
      ).toBe(403);
    const submitted = await app.inject({
      method: "POST",
      url: "/public/lsa45",
      headers,
      payload: input,
    });
    expect(submitted.statusCode, submitted.body).toBe(200);
    const id = submitted.json<{ id: string }>().id;
    expect((await request(`/public/lsa45/commands/${key}`, cookie)).json()).toMatchObject({ id });
    expect((await request(`/public/lsa45/${id}`)).statusCode).toBe(403);
    expect((await request("/wallet/lsa45")).statusCode).toBe(401);
    const signer = await login(input.email),
      responsible = await login(owner.ownerEmail);
    expect((await request("/wallet/lsa45", signer.cookie)).json()).toMatchObject({
      canManage: false,
      items: [],
    });
    expect((await request(`/wallet/lsa45/${id}/pdf`, signer.cookie)).statusCode).toBe(404);
    expect((await request("/wallet/lsa45", responsible.cookie)).json()).toMatchObject({
      canManage: true,
    });
    expect((await request("/admin/lsa45", responsible.cookie)).statusCode).toBe(403);
    const permissionId = randomUUID();
    await database.db.insert(identityAdminPermissions).values({
      id: permissionId,
      userId: responsible.user.id,
      permission: "administration.access",
      evidence: "Synthetic LSA45 authorization test",
    });
    expect((await request("/admin/lsa45", responsible.cookie)).json()).toMatchObject({
      error: { code: "IDENTITY_MFA_REQUIRED" },
    });
    await database.db
      .update(identitySessions)
      .set({ mfaVerifiedAt: new Date() })
      .where(eq(identitySessions.id, responsible.session.id));
    expect((await request("/admin/lsa45", responsible.cookie)).json()).toMatchObject({
      canManage: true,
    });
    await database.db
      .update(identityAdminPermissions)
      .set({ revokedAt: new Date() })
      .where(eq(identityAdminPermissions.id, permissionId));
    expect((await request("/admin/lsa45", responsible.cookie)).statusCode).toBe(403);
  } finally {
    await app.close();
  }
});

it("keeps one archive after mail failure and retries only the same message", async () => {
  // Fault-injection doubles only for external storage/mail. State and leases are real PostgreSQL.
  await database.pool.query(
    "update public_lsa45_receipts set next_attempt_at=now()+interval '1 day'",
  );
  const browser = fingerprint(randomUUID());
  const submitted = await repository.submit(browser, randomUUID(), input, owner);
  const files = new Map<string, Buffer>();
  let puts = 0,
    deliveries = 0;
  const messages: MailMessage[] = [];
  const storage = {
    put: (key: string, bytes: Buffer) => {
      puts++;
      files.set(key, bytes);
      return Promise.resolve();
    },
    get: (key: string) => Promise.resolve(files.get(key)!),
    remove: () => Promise.resolve(),
    close: () => undefined,
  };
  const mailer = {
    send: (message: MailMessage) => {
      deliveries++;
      messages.push(message);
      return Promise.reject(new Error("Injected transport failure"));
    },
  };
  await processLsa45Receipts(database.pool, storage, mailer, "https://admin.coverview.test");
  expect((await repository.status(submitted.id, browser)).state).toBe("completed");
  const archived = await repository.archive(submitted.id, owner.ownerEmail, owner.ownerEmail);
  expect(archived.email_state).toBe("pending");
  expect(archived.pdf_hash).toBe(fingerprint(files.get(archived.object_key)!));
  await database.pool.query("update public_lsa45_receipts set next_attempt_at=now() where id=$1", [
    submitted.id,
  ]);
  const success = {
    send: (message: MailMessage) => {
      deliveries++;
      messages.push(message);
      return Promise.resolve();
    },
  };
  await Promise.all([
    processLsa45Receipts(database.pool, storage, success, "https://admin.coverview.test"),
    processLsa45Receipts(database.pool, storage, success, "https://admin.coverview.test"),
  ]);
  expect(puts).toBe(1);
  expect(deliveries).toBe(2);
  expect(messages[0]).toEqual(messages[1]);
  expect(messages[1]?.attachments?.[0]?.filename).toBe(`${submitted.id}.pdf`);
  expect(
    (await repository.archive(submitted.id, owner.ownerEmail, owner.ownerEmail)).email_state,
  ).toBe("sent");
  expect(
    await processLsa45Receipts(database.pool, storage, success, "https://admin.coverview.test"),
  ).toBe(false);
});
