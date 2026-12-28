import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq } from "drizzle-orm";
import {
  adminUsersSchema,
  authorizationNoticeSchema,
  lsa45NoticeVersion,
  managedProfileSchema,
  profileSchema,
  profileSectionSchema,
} from "@coverview/contracts";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { parseEnvironment } from "../../platform/config.js";
import { createDatabase } from "../../platform/db/database.js";
import { buildServer } from "../../platform/server.js";
import { createIdentityRepository } from "./identity.repository.js";
import { identityAdminPermissions, identityLogins, identitySessions } from "./identity.schema.js";
import { createIdentityService } from "./identity.service.js";
import { IdentityError, randomSecret, secretHash } from "./identity.security.js";
import type { IdentityProvider, RemoteSession } from "./identity.workos.js";
import { identityNoticeOpenings } from "./identity.notice.schema.js";
import { createNoticeRepository } from "./identity.notice.repository.js";

// Explicit provider double: these tests prove local HTTP/SQL guarantees, never a real WorkOS login.
const example = parseEnv(
  readFileSync(new URL("../../../../../.env.example", import.meta.url), "utf8"),
);
let container: StartedPostgreSqlContainer;
let database: ReturnType<typeof createDatabase>;
let repository: ReturnType<typeof createIdentityRepository>;
let app: Awaited<ReturnType<typeof buildServer>>;
let remotes: RemoteSession[];
let isUnavailable: boolean;
let isMfaValid: boolean;
let mfaChecks: number;
let remoteClockOffset: number;
let remoteSessionLifetime: number;
const host = "127.0.0.1:4100";
const origin = "http://127.0.0.1:4101";

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:18.4-alpine")
    .withDatabase("coverview_test")
    .start();
  database = createDatabase({
    DATABASE_URL: container.getConnectionUri(),
    DEPENDENCY_TIMEOUT_MS: 5000,
  });
  repository = createIdentityRepository(database.db);
  await migrate(database.db, {
    migrationsFolder: fileURLToPath(new URL("../../../drizzle/", import.meta.url)),
  });
});
afterAll(async () => {
  await database?.pool.end();
  await container?.stop();
});
beforeEach(async () => {
  remotes = [];
  isUnavailable = false;
  isMfaValid = true;
  mfaChecks = 0;
  remoteClockOffset = 0;
  remoteSessionLifetime = 3600_000;
  const provider: IdentityProvider = {
    // Existing route cases do not exercise credential enrollment.
    factors: () => Promise.reject(new Error("Enrollment is outside these existing cases")),
    enroll: () => Promise.reject(new Error("Enrollment is outside these existing cases")),
    challengeEnrollment: () =>
      Promise.reject(new Error("Enrollment is outside these existing cases")),
    cancelEnrollment: () => Promise.reject(new Error("Enrollment is outside these existing cases")),
    authorization: () => {
      const state = randomSecret();
      return Promise.resolve({
        url: `https://auth.example.test/authorize?state=${state}`,
        state,
        codeVerifier: randomSecret(),
      });
    },
    exchange: (code) => {
      const remote: RemoteSession = {
        id: `session_${randomUUID()}`,
        userId: code,
        status: "active",
        authMethod: "magic_code",
        createdAt: new Date(Date.now() + remoteClockOffset).toISOString(),
        expiresAt: new Date(Date.now() + remoteSessionLifetime).toISOString(),
      };
      remotes.push(remote);
      return Promise.resolve({
        workosUserId: code,
        workosSessionId: remote.id,
        email: `${code}@example.test`,
        authenticatedAt: null,
      });
    },
    sessions: (id) => {
      if (isUnavailable) return Promise.reject(new IdentityError("IDENTITY_UNAVAILABLE", 503));
      return Promise.resolve(
        remotes.filter((item) => item.userId === id && item.status === "active"),
      );
    },
    revoke: (id) => {
      const item = remotes.find((remote) => remote.id === id);
      if (item) item.status = "revoked";
      return Promise.resolve();
    },
    challenge: () =>
      Promise.resolve({
        challengeId: randomUUID(),
        factorId: "factor_fixture",
        expiresAt: new Date(Date.now() + 300_000),
      }),
    verify: () => {
      mfaChecks++;
      return Promise.resolve(isMfaValid);
    },
  };
  const config = parseEnvironment({
    ...example,
    DATABASE_URL: container.getConnectionUri(),
    LOG_LEVEL: "silent",
    AUTH_ENABLED: "true",
    // These cases isolate identity HTTP/SQL behavior; document workers have their own real-service checks.
    DOCUMENTS_ENABLED: "false",
    PARTNER_JOBS_ENABLED: "false",
    WORKOS_API_KEY: "fixture_not_real",
    WORKOS_CLIENT_ID: "client_fixture",
    AUTH_SESSION_SECRET: Buffer.alloc(32, 3).toString("base64"),
  });
  const service = createIdentityService(config, repository, provider, () => undefined);
  app = await buildServer(
    config,
    {
      checkReadiness: () => Promise.resolve(true),
      readPersonas: () => Promise.resolve([]),
      close: () => Promise.resolve(),
    },
    service,
  );
});
afterEach(async () => {
  await app?.close();
});

function request(url: string, cookie?: string) {
  return app.inject({ url, headers: { host, ...(cookie ? { cookie } : {}) } });
}
async function startLogin(surface = "wallet") {
  const response = await request(`/auth/login?surface=${surface}`);
  expect(response.statusCode).toBe(303);
  const location = String(response.headers.location);
  const state = new URL(location).searchParams.get("state") ?? "";
  return { state, cookie: String(response.headers["set-cookie"]).split(";")[0] ?? "" };
}
async function login(identity = `user_${randomUUID()}`, surface = "wallet") {
  const pending = await startLogin(surface);
  const callback = await request(
    `/auth/callback?code=${identity}&state=${pending.state}`,
    pending.cookie,
  );
  expect(callback.statusCode, callback.body).toBe(303);
  const cookieHeader = callback.headers["set-cookie"];
  const cookies = Array.isArray(cookieHeader) ? cookieHeader : [String(cookieHeader)];
  const fullCookie = cookies.find((value) => value.startsWith("cv_session=")) ?? "";
  const cookie = fullCookie.split(";")[0] ?? "";
  const me = await request("/identity/me", cookie);
  expect(me.statusCode, me.body).toBe(200);
  const body = me.json<{
    user: { id: string; email: string };
    session: { id: string };
    csrfToken: string;
  }>();
  return { cookie, fullCookie, body, identity, callback };
}
type Login = Awaited<ReturnType<typeof login>>;

it("gives new Admin logins 24 hours, keeps Wallet at eight hours and respects WorkOS expiry", async () => {
  remoteSessionLifetime = 48 * 3600_000;
  for (const [surface, expectedHours] of [
    ["admin", 24],
    ["wallet", 8],
  ] as const) {
    const before = Date.now();
    const session = await login(undefined, surface);
    const [row] = await database.db
      .select()
      .from(identitySessions)
      .where(eq(identitySessions.id, session.body.session.id));
    expect(row!.expiresAt.getTime()).toBeGreaterThanOrEqual(before + expectedHours * 3600_000);
    expect(row!.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + expectedHours * 3600_000);
    expect((await request("/identity/admin", session.cookie)).statusCode).toBe(403);
  }
  remoteSessionLifetime = 3600_000;
  const capped = await login(undefined, "admin");
  const [row] = await database.db
    .select()
    .from(identitySessions)
    .where(eq(identitySessions.id, capped.body.session.id));
  expect(row!.expiresAt.toISOString()).toBe(
    remotes.find((remote) => remote.userId === capped.identity)!.expiresAt,
  );
});

function mutation(
  url: string,
  session: Login,
  payload: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return app.inject({
    method: "POST",
    url,
    payload,
    headers: {
      host,
      origin,
      cookie: session.cookie,
      "x-csrf-token": session.body.csrfToken,
      "idempotency-key": randomUUID(),
      ...headers,
    },
  });
}

describe("identity HTTP with real PostgreSQL and an explicit WorkOS double", () => {
  it("enforces administrative authority at HTTP boundaries and persists changes only in the selected user's profiles", async () => {
    const admin = await login();
    const owner = await login();
    const stranger = await login();
    const base = `/admin/users/${owner.body.user.id}`;
    expect((await request("/admin/users")).statusCode).toBe(401);
    expect((await request("/admin/notifications")).statusCode).toBe(401);
    expect((await request("/admin/notifications", owner.cookie)).statusCode).toBe(403);
    expect((await request(base, owner.cookie)).statusCode).toBe(403);
    expect((await request(`${base}/profile`, admin.cookie)).statusCode).toBe(403);
    expect(
      (await mutation(`${base}/profiles`, admin, { kind: "person", displayName: "Family" }))
        .statusCode,
    ).toBe(403);
    await database.db.insert(identityAdminPermissions).values({
      id: randomUUID(),
      userId: admin.body.user.id,
      permission: "administration.access",
      evidence: "Isolated HTTP authorization test",
    });
    expect((await request("/admin/users", admin.cookie)).json()).toMatchObject({
      error: { code: "IDENTITY_MFA_REQUIRED" },
    });
    expect((await request("/admin/notifications", admin.cookie)).json()).toMatchObject({
      error: { code: "IDENTITY_MFA_REQUIRED" },
    });
    await database.db
      .update(identitySessions)
      .set({ mfaVerifiedAt: new Date() })
      .where(eq(identitySessions.id, admin.body.session.id));
    const listing = await request(
      `/admin/users?q=${encodeURIComponent(owner.body.user.email)}&limit=1`,
      admin.cookie,
    );
    expect(listing.statusCode, listing.body).toBe(200);
    const notifications = await request("/admin/notifications", admin.cookie);
    expect(notifications.statusCode, notifications.body).toBe(200);
    expect(notifications.json()).toEqual({ notifications: [], nextCursor: null });
    expect((await request("/admin/notifications?cursor=invalid", admin.cookie)).statusCode).toBe(
      400,
    );
    expect(adminUsersSchema.parse(listing.json()).users).toMatchObject([
      { id: owner.body.user.id },
    ]);
    expect((await request("/admin/users?limit=51", admin.cookie)).statusCode).toBe(400);
    const profile = profileSchema.parse((await request(`${base}/profile`, admin.cookie)).json());
    const input = {
      revision: profile.revision,
      step: "information",
      fields: {
        firstName: "Edited by administrator",
        lastName: "Test",
        birthDate: "1990-02-03",
        nationality: "CHE",
        avsNumber: "756.0000.0000.02",
        occupation: "Testeur",
        street: "Rue de test 1",
        postalCode: "1000",
        city: "Lausanne",
        country: "Suisse",
        phone: "+41 79 000 00 00",
        contactEmail: "profile@isolated.test",
      },
    };
    expect(
      (await mutation(`${base}/profile`, admin, input, { "x-csrf-token": "invalid" })).statusCode,
    ).toBe(403);
    expect(
      (await mutation(`${base}/profile`, admin, input, { origin: "https://foreign.invalid" }))
        .statusCode,
    ).toBe(403);
    const saved = await mutation(`${base}/profile`, admin, input);
    expect(saved.statusCode, saved.body).toBe(200);
    expect(profileSchema.parse(saved.json()).fields.firstName).toMatchObject({
      value: "Edited by administrator",
      confirmedAt: null,
    });
    expect(
      profileSchema.parse((await request("/identity/profile", owner.cookie)).json()).fields
        .firstName?.value,
    ).toBe("Edited by administrator");
    const walletProfile = profileSchema.parse(
      (await request("/identity/profile", owner.cookie)).json(),
    );
    expect(
      Object.fromEntries(
        Object.entries(walletProfile.fields).map(([name, field]) => [name, field.value]),
      ),
    ).toEqual(input.fields);
    expect(profileSchema.parse((await request(`${base}/profile`, admin.cookie)).json())).toEqual(
      walletProfile,
    );
    const clearedAvs = await mutation(`${base}/profile`, admin, {
      revision: walletProfile.revision,
      step: "information",
      fields: { avsNumber: null },
    });
    expect(clearedAvs.statusCode).toBe(200);
    expect(
      profileSchema.parse((await request("/identity/profile", owner.cookie)).json()).fields
        .avsNumber,
    ).toBeUndefined();
    expect(
      profileSchema.parse((await request("/identity/profile", admin.cookie)).json()).fields
        .firstName,
    ).toBeUndefined();
    const created = await mutation(`${base}/profiles`, admin, {
      kind: "legal_entity",
      displayName: "Managed business",
    });
    expect(created.statusCode, created.body).toBe(200);
    const subject = managedProfileSchema.parse(created.json());
    const section = `${base}/profiles/${subject.id}/sections/general`;
    const values = {
      revision: 0,
      step: "information",
      fields: { companyName: "Managed business", city: "Lausanne" },
    };
    const key = randomUUID();
    const sectionSaved = await mutation(section, admin, values, { "idempotency-key": key });
    expect(sectionSaved.statusCode, sectionSaved.body).toBe(200);
    expect((await mutation(section, admin, values, { "idempotency-key": key })).json()).toEqual(
      sectionSaved.json(),
    );
    expect(
      profileSectionSchema.parse(
        (await request(`/profiles/${subject.id}/sections/general`, owner.cookie)).json(),
      ).values.city,
    ).toBe("Lausanne");
    expect(
      (await request(`/admin/users/${stranger.body.user.id}/profiles/${subject.id}`, admin.cookie))
        .statusCode,
    ).toBe(404);
    expect(
      (await request(`${base}/profiles/${subject.id}/sections/health`, admin.cookie)).statusCode,
    ).toBe(422);
    expect((await mutation(section, owner, values)).statusCode).toBe(403);
    await database.db
      .update(identityAdminPermissions)
      .set({ revokedAt: new Date() })
      .where(eq(identityAdminPermissions.userId, admin.body.user.id));
    expect((await request(base, admin.cookie)).statusCode).toBe(403);
    expect((await request("/admin/notifications", admin.cookie)).statusCode).toBe(403);
    expect((await mutation(section, admin, values, { "idempotency-key": key })).statusCode).toBe(
      403,
    );
    expect(
      profileSectionSchema.parse(
        (await request(`/profiles/${subject.id}/sections/general`, owner.cookie)).json(),
      ).values.city,
    ).toBe("Lausanne");
  });
  it("binds callback state to a browser, consumes it once, and refuses arbitrary destinations", async () => {
    const pending = await startLogin();
    expect((await request(`/auth/callback?code=fixture&state=${pending.state}`)).statusCode).toBe(
      400,
    );
    expect(
      (await request(`/auth/callback?code=fixture&state=wrong`, pending.cookie)).statusCode,
    ).toBe(400);
    expect(
      (await request(`/auth/callback?code=fixture&state=${pending.state}`, pending.cookie))
        .statusCode,
    ).toBe(303);
    expect(
      (await request(`/auth/callback?code=fixture&state=${pending.state}`, pending.cookie))
        .statusCode,
    ).toBe(400);
    expect(
      (await request("/auth/login?surface=wallet&returnTo=https://evil.test")).statusCode,
    ).toBe(400);
    expect((await request("/auth/login?surface=evil")).statusCode).toBe(400);
    expect((await request("/auth/login?surface=wallet&surface=admin")).statusCode).toBe(400);
  });
  it("opens the Wallet home directly for a validated session without replacing it", async () => {
    const owner = await login();
    const direct = await request("/auth/login?surface=wallet", owner.cookie);
    expect(direct.statusCode).toBe(303);
    expect(direct.headers.location).toBe(`${origin}/?profile=self`);
    expect(direct.headers["cache-control"]).toContain("no-store");
    expect(direct.headers["set-cookie"]).toBeUndefined();
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(200);
    for (const query of [
      "surface=wallet&reauthenticate=true",
      "surface=wallet&continuation=profile",
      "surface=wallet&continuation=activation",
      "surface=admin",
      "surface=www",
    ]) {
      const challenge = await request(`/auth/login?${query}`, owner.cookie);
      expect(challenge.statusCode).toBe(303);
      expect(challenge.headers.location).toMatch(/^https:\/\/auth\.example\.test\/authorize\?/);
    }
  });
  it("starts AuthKit for a missing, invalid or revoked Wallet session, not for an outage", async () => {
    const owner = await login();
    const enter = (cookie?: string) => request("/auth/login?surface=wallet", cookie);
    isUnavailable = true;
    expect((await enter(owner.cookie)).statusCode).toBe(503);
    isUnavailable = false;
    remotes = [];
    for (const cookie of [undefined, "cv_session=invalid", owner.cookie]) {
      const challenge = await enter(cookie);
      expect(challenge.statusCode).toBe(303);
      expect(challenge.headers.location).toMatch(/^https:\/\/auth\.example\.test\/authorize\?/);
      expect(challenge.headers["set-cookie"]).toContain("cv_login=");
    }
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(401);
  });
  it("returns to a fixed Wallet path for a server-recorded continuation only", async () => {
    for (const [continuation, path] of [
      ["profile", "/profile?continue=1"],
      ["activation", "/activation"],
    ] as const) {
      const started = await request(`/auth/login?surface=wallet&continuation=${continuation}`);
      expect(started.statusCode).toBe(303);
      const state = new URL(String(started.headers.location)).searchParams.get("state") ?? "";
      const cookie = String(started.headers["set-cookie"]).split(";")[0] ?? "";
      const callback = await request(
        `/auth/callback?code=user_${randomUUID()}&state=${state}`,
        cookie,
      );
      expect(callback.statusCode, callback.body).toBe(303);
      const location = new URL(String(callback.headers.location));
      expect(location.pathname + location.search).toBe(path);
    }
    expect((await request("/auth/login?surface=admin&continuation=activation")).statusCode).toBe(
      400,
    );
    expect((await request("/auth/login?surface=wallet&continuation=elsewhere")).statusCode).toBe(
      400,
    );
  });
  it("rejects expired login transactions", async () => {
    const pending = await startLogin();
    await database.db
      .update(identityLogins)
      .set({
        createdAt: new Date(Date.now() - 7200_000),
        expiresAt: new Date(Date.now() - 3600_000),
      })
      .where(eq(identityLogins.stateHash, secretHash(pending.state)));
    expect(
      (await request(`/auth/callback?code=fixture&state=${pending.state}`, pending.cookie))
        .statusCode,
    ).toBe(400);
  });
  it("recovers provider callback errors only on the server-bound surface without a session", async () => {
    const wallet = await startLogin("wallet");
    const cancelled = await request(
      `/auth/callback?error=access_denied&state=${wallet.state}`,
      wallet.cookie,
    );
    expect(cancelled.headers.location).toBe(`${origin}/?profile=self&authError=callback`);
    expect(String(cancelled.headers["set-cookie"])).not.toContain("cv_session=");
    const pending = await startLogin("admin");
    const denied = await request(`/auth/callback?error=access_denied&state=wrong`, pending.cookie);
    expect(denied.statusCode).toBe(400);
    expect(denied.headers.location).toBeUndefined();
    const response = await request(
      `/auth/callback?error=access_denied&state=${pending.state}`,
      pending.cookie,
    );
    expect(response.statusCode).toBe(303);
    expect(response.headers.location).toBe("http://127.0.0.1:4102/account?authError=callback");
    expect(String(response.headers["set-cookie"])).not.toContain("cv_session=");
    expect(
      (await request(`/auth/callback?code=fixture&state=${pending.state}`, pending.cookie))
        .statusCode,
    ).toBe(400);
    const outage = await startLogin("www");
    isUnavailable = true;
    const failed = await request(
      `/auth/callback?code=fixture&state=${outage.state}`,
      outage.cookie,
    );
    expect(failed.statusCode).toBe(303);
    expect(failed.headers.location).toBe("http://127.0.0.1:4103/account?authError=callback");
    expect(String(failed.headers["set-cookie"])).not.toContain("cv_session=");
  });
  it("exposes only an opaque HttpOnly session and the owner's private projection across surfaces", async () => {
    const owner = await login();
    const outsider = await login();
    expect(owner.fullCookie).toContain("HttpOnly");
    expect(owner.fullCookie).toContain("SameSite=Lax");
    expect(owner.fullCookie).not.toContain("Domain=");
    expect(owner.callback.headers["referrer-policy"]).toBe("no-referrer");
    expect(owner.callback.headers.location).toBe(`${origin}/?profile=self`);
    expect(
      (await request(`/identity/workspace/${owner.body.user.id}`, owner.cookie)).json(),
    ).toEqual({ ownerId: owner.body.user.id, email: owner.body.user.email });
    expect(
      (await request(`/identity/workspace/${owner.body.user.id}`, outsider.cookie)).statusCode,
    ).toBe(403);
    expect((await request("/identity/admin?role=admin&app=admin", owner.cookie)).statusCode).toBe(
      403,
    );
    const www = await app.inject({
      url: "/identity/me",
      headers: { host, origin: "http://127.0.0.1:4103", cookie: owner.cookie },
    });
    expect(www.statusCode).toBe(200);
    expect(www.headers["access-control-allow-origin"]).toBe("http://127.0.0.1:4103");
    expect(www.headers["access-control-allow-credentials"]).toBe("true");
    expect(www.body).not.toMatch(/accessToken|refreshToken|sealedSession|workosUserId|tokenHash/);
  });
  it("refuses unsafe mutation origins, CSRF and host rebinding before changing data", async () => {
    const owner = await login();
    for (const headers of [
      { origin: "https://evil.test" },
      { origin: "" },
      { "x-csrf-token": "wrong" },
      { host: "evil.test" },
    ]) {
      expect(
        (await mutation("/identity/logout", owner, { scope: "all" }, headers)).statusCode,
      ).toBe(403);
    }
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(200);
    expect(
      (await mutation("/identity/logout", owner, { scope: "all", role: "admin" })).statusCode,
    ).toBe(400);
  });
  it("denies missing, expired and provider-revoked sessions at the next request", async () => {
    expect((await request("/identity/me")).statusCode).toBe(401);
    const owner = await login();
    const remote = remotes.find((item) => item.userId === owner.identity);
    if (!remote) throw new Error("Test fixture missing");
    remote.status = "revoked";
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(401);
    const another = await login();
    await database.db
      .update(identitySessions)
      .set({
        createdAt: new Date(Date.now() - 7200_000),
        expiresAt: new Date(Date.now() - 3600_000),
      })
      .where(eq(identitySessions.id, another.body.session.id));
    const expired = await request("/auth/login?surface=wallet", another.cookie);
    expect(expired.statusCode).toBe(303);
    expect(expired.headers.location).toMatch(/^https:\/\/auth\.example\.test\/authorize\?/);
    expect((await request("/identity/me", another.cookie)).statusCode).toBe(401);
  });
  it("fails closed during provider outage without turning it into logout or a false success", async () => {
    const owner = await login();
    isUnavailable = true;
    const denied = await request("/identity/me", owner.cookie);
    expect(denied.statusCode).toBe(503);
    expect(denied.json()).toMatchObject({ error: { code: "IDENTITY_UNAVAILABLE" } });
    isUnavailable = false;
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(200);
  });
  it("revokes only an owned device and enforces both local and global logout", async () => {
    const owner = await login();
    const second = await login(owner.identity);
    const outsider = await login();
    expect(
      (await mutation(`/identity/sessions/${outsider.body.session.id}/revoke`, owner)).statusCode,
    ).toBe(404);
    expect(
      (await mutation(`/identity/sessions/${second.body.session.id}/revoke`, owner)).statusCode,
    ).toBe(200);
    expect((await request("/identity/me", second.cookie)).statusCode).toBe(401);
    expect((await request("/identity/me", outsider.cookie)).statusCode).toBe(200);
    expect((await mutation("/identity/logout", owner, { scope: "all" })).json()).toEqual({
      success: true,
      remoteRevocation: "complete",
    });
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(401);
    expect(
      remotes.filter((item) => item.userId === owner.identity && item.status === "active"),
    ).toHaveLength(0);
  });
  it("retains an exact retry after remote logout failure and never lets an old cookie revoke new sessions", async () => {
    const owner = await login();
    const key = randomUUID();
    isUnavailable = true;
    const pending = await mutation(
      "/identity/logout",
      owner,
      { scope: "all" },
      { "idempotency-key": key },
    );
    expect(pending.json()).toEqual({ success: true, remoteRevocation: "pending" });
    expect((await request("/identity/me", owner.cookie)).statusCode).toBe(401);
    isUnavailable = false;
    expect(
      (
        await mutation("/identity/logout", owner, { scope: "all" }, { "idempotency-key": key })
      ).json(),
    ).toEqual({ success: true, remoteRevocation: "complete" });
    const fresh = await login(owner.identity);
    expect((await mutation("/identity/logout", owner, { scope: "all" })).statusCode).toBe(401);
    expect(
      (await mutation("/identity/logout", owner, { scope: "all" }, { "idempotency-key": key }))
        .statusCode,
    ).toBe(200);
    expect((await request("/identity/me", fresh.cookie)).statusCode).toBe(200);
  });
  it("revokes existing local devices despite provider clock skew beyond the global logout cutoff", async () => {
    const owner = await login();
    const second = await login(owner.identity);
    for (const remote of remotes.filter((item) => item.userId === owner.identity))
      remote.createdAt = new Date(Date.now() + 60_000).toISOString();
    expect((await mutation("/identity/logout", owner, { scope: "all" })).json()).toEqual({
      success: true,
      remoteRevocation: "complete",
    });
    expect((await request("/identity/me", second.cookie)).statusCode).toBe(401);
    expect(
      remotes.filter((item) => item.userId === owner.identity && item.status === "active"),
    ).toHaveLength(0);
  });
  it("reconciles pending logout without revoking a new login when the provider clock is behind", async () => {
    const owner = await login();
    isUnavailable = true;
    expect((await mutation("/identity/logout", owner, { scope: "all" })).json()).toMatchObject({
      remoteRevocation: "pending",
    });
    isUnavailable = false;
    remoteClockOffset = -60_000;
    // Local timestamps have millisecond precision; this scenario requires a strictly later login.
    await delay(2);
    const fresh = await login(owner.identity);
    expect((await request("/identity/me", fresh.cookie)).statusCode).toBe(200);
    expect(
      remotes.filter((item) => item.userId === owner.identity && item.status === "active"),
    ).toHaveLength(1);
  });
  it("does not let a backlog of inactive pending rows hide an active device during global logout", async () => {
    const owner = await login();
    await database.db.insert(identitySessions).values(
      Array.from({ length: 100 }, (_, index) => ({
        id: `a_backlog_${randomUUID()}_${index}`,
        userId: owner.body.user.id,
        workosSessionId: `inactive_${randomUUID()}`,
        tokenHash: secretHash(randomSecret()),
        device: "Fixture backlog",
        expiresAt: new Date(Date.now() + 3600_000),
        revokedAt: new Date(),
        remoteRevocationPending: true,
      })),
    );
    for (const remote of remotes.filter((item) => item.userId === owner.identity))
      remote.createdAt = new Date(Date.now() + 60_000).toISOString();
    expect((await mutation("/identity/logout", owner, { scope: "all" })).json()).toMatchObject({
      remoteRevocation: "complete",
    });
    expect(
      remotes.filter((item) => item.userId === owner.identity && item.status === "active"),
    ).toHaveLength(0);
    expect(await repository.listPendingRevocations(owner.body.user.id, 100)).toHaveLength(0);
  });
  it("requires a session-bound MFA challenge, rotates its cookie and rereads explicit admin permission", async () => {
    const admin = await login();
    expect((await mutation("/identity/mfa/challenge", admin)).statusCode).toBe(403);
    await database.db.insert(identityAdminPermissions).values({
      id: randomUUID(),
      userId: admin.body.user.id,
      permission: "administration.access",
      evidence: "Fictitious identity: test only",
    });
    expect((await request("/identity/admin", admin.cookie)).json()).toMatchObject({
      error: { code: "IDENTITY_MFA_REQUIRED" },
    });
    expect((await mutation("/identity/mfa/challenge", admin)).statusCode).toBe(200);
    isMfaValid = false;
    expect((await mutation("/identity/mfa/verify", admin, { code: "123456" })).statusCode).toBe(
      400,
    );
    isMfaValid = true;
    expect((await mutation("/identity/mfa/verify", admin, { code: "123456" })).statusCode).toBe(
      400,
    );
    expect(mfaChecks).toBe(1);
    expect((await mutation("/identity/mfa/challenge", admin)).statusCode).toBe(200);
    const verified = await mutation("/identity/mfa/verify", admin, { code: "123456" });
    expect(verified.statusCode, verified.body).toBe(200);
    const newCookie = String(verified.headers["set-cookie"]).split(";")[0] ?? "";
    expect(newCookie).not.toBe(admin.cookie);
    expect((await request("/identity/me", admin.cookie)).statusCode).toBe(401);
    expect((await request("/identity/admin", newCookie)).statusCode).toBe(200);
    await database.db
      .update(identityAdminPermissions)
      .set({ revokedAt: new Date() })
      .where(eq(identityAdminPermissions.userId, admin.body.user.id));
    expect((await request("/identity/admin", newCookie)).statusCode).toBe(403);
  });
  it("rate-limits login attempts", async () => {
    for (let index = 0; index < 30; index++)
      expect((await request("/auth/login?surface=wallet")).statusCode).toBe(303);
    expect((await request("/auth/login?surface=wallet")).statusCode).toBe(429);
  });
});

it("records the first LSA45 opening once, preserves it across retries and sessions, and isolates readers", async () => {
  const owner = await login();
  const stranger = await login();
  const url = "/identity/notices/lsa45";
  const empty = await request(url, owner.cookie);
  expect(empty.statusCode).toBe(200);
  expect(authorizationNoticeSchema.parse(empty.json()).firstOpenedAt).toBeNull();
  expect(
    await database.db
      .select()
      .from(identityNoticeOpenings)
      .where(eq(identityNoticeOpenings.userId, owner.body.user.id)),
  ).toHaveLength(0);
  const input = { version: lsa45NoticeVersion };
  const [first, concurrent] = await Promise.all([
    mutation(url + "/opened", owner, input),
    mutation(url + "/opened", owner, input),
  ]);
  expect(first.statusCode, first.body).toBe(200);
  expect(concurrent.statusCode, concurrent.body).toBe(200);
  const receipt = authorizationNoticeSchema.parse(first.json());
  expect(receipt.firstOpenedAt).not.toBeNull();
  expect(concurrent.json()).toEqual(receipt);
  expect((await mutation(url + "/opened", owner, input)).json()).toEqual(receipt);
  const freshSession = await login(owner.identity);
  expect((await request(url, freshSession.cookie)).json()).toEqual(receipt);
  expect((await mutation(url + "/opened", freshSession, input)).json()).toEqual(receipt);
  expect(
    authorizationNoticeSchema.parse((await request(url, stranger.cookie)).json()).firstOpenedAt,
  ).toBeNull();
  const rows = await database.db
    .select()
    .from(identityNoticeOpenings)
    .where(eq(identityNoticeOpenings.userId, owner.body.user.id));
  expect(rows).toHaveLength(1);
  expect(rows[0]?.sessionId).toBe(owner.body.session.id);
});

it("refuses LSA45 opening without owner authority, valid CSRF or the exact notice version", async () => {
  const owner = await login();
  const stranger = await login();
  const url = "/identity/notices/lsa45";
  const input = { version: lsa45NoticeVersion };
  expect((await request(url)).statusCode).toBe(401);
  expect(
    (await mutation(url + "/opened", owner, input, { "x-csrf-token": "invalid" })).statusCode,
  ).toBe(403);
  expect(
    (await mutation(url + "/opened", owner, input, { origin: "https://untrusted.example" }))
      .statusCode,
  ).toBe(403);
  expect(
    (await mutation(url + "/opened", owner, { ...input, userId: stranger.body.user.id }))
      .statusCode,
  ).toBe(400);
  expect((await mutation(url + "/opened", owner, { version: "unknown" })).statusCode).toBe(400);
  const notices = createNoticeRepository(database.db);
  await expect(notices.opened(owner.body.user.id, stranger.body.session.id)).rejects.toMatchObject({
    code: "IDENTITY_UNAUTHENTICATED",
  });
  await database.db
    .update(identitySessions)
    .set({ revokedAt: new Date() })
    .where(eq(identitySessions.id, owner.body.session.id));
  await expect(notices.opened(owner.body.user.id, owner.body.session.id)).rejects.toMatchObject({
    code: "IDENTITY_UNAUTHENTICATED",
  });
  expect((await notices.get(owner.body.user.id)).firstOpenedAt).toBeNull();
  expect((await notices.get(stranger.body.user.id)).firstOpenedAt).toBeNull();
});
