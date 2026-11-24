import { randomBytes, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  lsa45BrowserSchema,
  lsa45IdSchema,
  lsa45ListSchema,
  lsa45QuerySchema,
  lsa45StatusSchema,
  lsa45SubmitSchema,
} from "@coverview/contracts/public-lsa45";
import type { Environment } from "../../platform/config.js";
import { createDatabase } from "../../platform/db/database.js";
import { createS3Storage } from "../../platform/file-storage.js";
import { createMailer } from "../../platform/mailer.js";
import { documentStorageConfig } from "../document-intelligence/index.js";
import { IdentityError, type registerIdentity } from "../identity/index.js";
import { createLsa45Repository, fingerprint, Lsa45Error } from "./lsa45.repository.js";
import { startLsa45Jobs } from "./lsa45.jobs.js";
export { Lsa45Error } from "./lsa45.repository.js";

export async function registerPublicLsa45(
  server: FastifyInstance,
  config: Environment,
  identity: Awaited<ReturnType<typeof registerIdentity>>,
) {
  const app = server.withTypeProvider<ZodTypeProvider>();
  const database = createDatabase(config),
    repository = createLsa45Repository(database.pool);
  database.pool.on("error", () =>
    app.log.warn({ code: "LSA45_DATABASE_UNAVAILABLE" }, "LSA45 database unavailable"),
  );
  const secure = new URL(config.AUTH_API_ORIGIN).protocol === "https:";
  const cookie = secure ? "__Host-cv_lsa45" : "cv_lsa45";
  const csrf = (token: string) => fingerprint(`lsa45-csrf:${token}`);
  const available = () => {
    if (!config.PUBLIC_LSA45_ENABLED) throw new Lsa45Error("LSA45_UNAVAILABLE", 503);
  };
  const browser = (request: FastifyRequest) => {
    const token = request.cookies[cookie];
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token))
      throw new Lsa45Error("LSA45_ACCESS_DENIED", 403);
    return token;
  };
  const mutation = (request: FastifyRequest) => {
    identity.checkHost(request);
    available();
    const supplied = request.headers["x-csrf-token"];
    if (
      request.headers.origin !== config.AUTH_WWW_ORIGIN ||
      typeof supplied !== "string" ||
      !/^[0-9a-f]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(csrf(browser(request))))
    )
      throw new IdentityError("IDENTITY_CSRF_INVALID", 403);
    if (!z.uuid().safeParse(request.headers["idempotency-key"]).success)
      throw new Lsa45Error("LSA45_ACCESS_DENIED", 400);
    return Promise.resolve();
  };
  const params = z.object({ id: lsa45IdSchema }).strict();
  const limit = { rateLimit: { max: 60, timeWindow: "1 minute" } };
  app.get(
    "/public/lsa45/commands/:key",
    {
      config: limit,
      schema: {
        params: z.object({ key: z.uuid() }).strict(),
        response: { 200: lsa45StatusSchema },
      },
    },
    async (request) => {
      identity.checkHost(request);
      available();
      return repository.recover(request.params.key, fingerprint(browser(request)));
    },
  );
  app.get(
    "/public/lsa45/browser",
    { config: limit, schema: { response: { 200: lsa45BrowserSchema } } },
    async (request, reply) => {
      identity.checkHost(request);
      if (request.headers.origin && request.headers.origin !== config.AUTH_WWW_ORIGIN)
        throw new Lsa45Error("LSA45_ACCESS_DENIED", 403);
      const existing = request.cookies[cookie];
      const token =
        existing && /^[A-Za-z0-9_-]{43}$/.test(existing)
          ? existing
          : randomBytes(32).toString("base64url");
      reply.setCookie(cookie, token, {
        path: "/",
        secure,
        httpOnly: true,
        sameSite: "lax",
        maxAge: 86400,
      });
      return { csrfToken: csrf(token), available: config.PUBLIC_LSA45_ENABLED };
    },
  );
  app.post(
    "/public/lsa45",
    {
      bodyLimit: 200000,
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
      onRequest: mutation,
      schema: { body: lsa45SubmitSchema, response: { 200: lsa45StatusSchema } },
    },
    async (request) =>
      repository.submit(
        fingerprint(browser(request)),
        String(request.headers["idempotency-key"]),
        request.body,
        { ownerEmail: config.LSA45_OWNER_EMAIL, notifyEmail: config.LSA45_NOTIFY_EMAIL },
      ),
  );
  app.get(
    "/public/lsa45/:id",
    { config: limit, schema: { params, response: { 200: lsa45StatusSchema } } },
    async (request) => {
      identity.checkHost(request);
      available();
      return repository.status(request.params.id, fingerprint(browser(request)));
    },
  );
  let storage: ReturnType<typeof createS3Storage> | undefined;
  let stop: (() => Promise<void>) | undefined;
  if (config.PUBLIC_LSA45_ENABLED) {
    const mailer = createMailer(config);
    if (!mailer) throw new Error("LSA45 requires a configured mail adapter");
    storage = createS3Storage(await documentStorageConfig(config, true));
    stop = await startLsa45Jobs(
      config.REDIS_URL,
      database.pool,
      storage,
      mailer,
      config.AUTH_ADMIN_ORIGIN,
      app.log,
    );
  }
  app.addHook("onClose", async () => {
    await stop?.();
    storage?.close();
    await database.pool.end();
  });
  for (const prefix of ["/admin", "/wallet"]) {
    const authenticate = async (request: FastifyRequest) => {
      identity.checkHost(request);
      const actor =
        prefix === "/admin"
          ? await identity.authenticateAdministrator(request)
          : await identity.authenticate(request);
      if (prefix === "/admin")
        await identity.auditAdministratorAccess(request, null, "lsa45-receptions", "read");
      return actor;
    };
    app.get(
      `${prefix}/lsa45`,
      {
        config: limit,
        schema: { querystring: lsa45QuerySchema, response: { 200: lsa45ListSchema } },
      },
      async (request) => {
        const actor = await authenticate(request);
        if (!config.PUBLIC_LSA45_ENABLED) return { canManage: false, items: [], nextCursor: null };
        return repository.list(actor.email, config.LSA45_OWNER_EMAIL, request.query.cursor);
      },
    );
    app.get(
      `${prefix}/lsa45/:id/pdf`,
      { config: limit, schema: { params } },
      async (request, reply) => {
        const actor = await authenticate(request);
        available();
        const row = await repository.archive(
          request.params.id,
          actor.email,
          config.LSA45_OWNER_EMAIL,
        );
        if (!storage) throw new Lsa45Error("LSA45_UNAVAILABLE", 503);
        const bytes = await storage.get(row.object_key);
        if (fingerprint(bytes) !== row.pdf_hash) throw new Lsa45Error("LSA45_UNAVAILABLE", 503);
        // Revocation during an external storage read must win before bytes leave the API.
        if (prefix === "/admin") await identity.authenticateAdministrator(request);
        else await identity.authenticate(request);
        reply
          .header("content-type", "application/pdf")
          .header("content-disposition", `attachment; filename="${row.id}.pdf"`)
          .header("x-content-type-options", "nosniff");
        return reply.send(bytes);
      },
    );
  }
}
