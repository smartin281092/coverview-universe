import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  sharedPdfIdSchema,
  sharedPdfUploadSchema,
  sharedPdfInfoSchema,
  sharedPdfListSchema,
  sharedPdfPublishSchema,
  sharedPdfAccessSchema,
  sharedPdfSubmitSchema,
  sharedPdfPublicSchema,
} from "@coverview/contracts/shared-pdf";
import type { Environment } from "../../platform/config.js";
import { createDatabase } from "../../platform/db/database.js";
import { createS3Storage } from "../../platform/file-storage.js";
import { createMailer } from "../../platform/mailer.js";
import { documentStorageConfig } from "../document-intelligence/index.js";
import type { registerIdentity } from "../identity/index.js";
import { createSharedPdfRepository, SharedPdfError, digest } from "./shared-pdf.repository.js";
import { startSharedPdfJobs } from "./shared-pdf.jobs.js";
export { SharedPdfError } from "./shared-pdf.repository.js";
export async function registerSharedPdfs(
  server: FastifyInstance,
  config: Environment,
  identity: Awaited<ReturnType<typeof registerIdentity>>,
) {
  const app = server.withTypeProvider<ZodTypeProvider>();
  if (!config.SHARED_PDF_ENABLED) return;
  const database = createDatabase(config),
    settings = await documentStorageConfig(config, true),
    storage = createS3Storage(settings),
    mailer = createMailer(config);
  if (!mailer) throw Error("Shared PDF requires mail configuration");
  const repository = createSharedPdfRepository(
    database.pool,
    settings.encryptionKey,
    config.AUTH_WWW_ORIGIN,
  );
  database.pool.on("error", () =>
    app.log.warn({ code: "SHARED_PDF_DATABASE" }, "PDF database unavailable"),
  );
  const stop = await startSharedPdfJobs(
    config.REDIS_URL,
    database.pool,
    storage,
    mailer,
    config.AUTH_WWW_ORIGIN,
    settings,
    app.log,
  );
  app.addHook("onClose", async () => {
    await stop();
    storage.close();
    await database.pool.end();
  });
  const params = z.object({ id: sharedPdfIdSchema }).strict(),
    limited = { rateLimit: { max: 60, timeWindow: "1 minute" } };
  async function owner(request: FastifyRequest, mutation = false) {
    identity.checkHost(request);
    if (mutation) await identity.checkMutation(request);
    const actor = await identity.authenticate(request);
    if (actor.email.toLowerCase() !== config.SHARED_PDF_OWNER_EMAIL.toLowerCase())
      throw new SharedPdfError("PDF_ACCESS_DENIED", 403);
    return actor;
  }
  function publicRequest(request: FastifyRequest) {
    identity.checkHost(request);
    if (request.headers.origin !== config.AUTH_WWW_ORIGIN)
      throw new SharedPdfError("PDF_ACCESS_DENIED", 403);
    return Promise.resolve();
  }
  app.get(
    "/wallet/shared-pdfs",
    {
      config: limited,
      schema: {
        querystring: z.object({ cursor: z.uuid().optional() }).strict(),
        response: { 200: sharedPdfListSchema },
      },
    },
    async (request) => {
      const actor = await owner(request);
      return repository.list(actor.userId, request.query.cursor);
    },
  );
  app.get(
    "/wallet/shared-pdfs/:id",
    { config: limited, schema: { params, response: { 200: sharedPdfInfoSchema } } },
    async (request) => {
      const actor = await owner(request);
      return repository.info(await repository.owner(request.params.id, actor.userId));
    },
  );
  app.post(
    "/wallet/shared-pdfs",
    {
      bodyLimit: 14500000,
      config: { rateLimit: { max: 3, timeWindow: "1 minute" } },
      schema: { body: sharedPdfUploadSchema, response: { 200: sharedPdfInfoSchema } },
      onRequest: async (request) => {
        await owner(request, true);
      },
    },
    async (request) => {
      const actor = await owner(request, true),
        key = String(request.headers["idempotency-key"]),
        bytes = Buffer.from(request.body.content, "base64");
      if (bytes.length > 10 * 1024 * 1024 || bytes.toString("base64") !== request.body.content)
        throw new SharedPdfError("PDF_INVALID", 422);
      if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
        throw new SharedPdfError("PDF_INVALID", 422);
      const hash = digest(request.body.name + ":" + digest(bytes));
      const existing = await repository.recover(actor.userId, key, hash);
      if (existing) return repository.info(existing);
      await owner(request, true);
      const row = await repository.upload(
        { id: actor.userId, email: actor.email },
        config.SHARED_PDF_NOTIFY_EMAIL,
        key,
        hash,
        request.body.name,
        bytes,
        storage,
      );
      app.log.info(
        { documentId: row.id, actorId: actor.userId, action: "pdf-upload" },
        "Shared PDF audit",
      );
      return repository.info(row);
    },
  );
  app.post(
    "/wallet/shared-pdfs/:id/publish",
    {
      config: limited,
      schema: { params, body: sharedPdfPublishSchema, response: { 200: sharedPdfInfoSchema } },
    },
    async (request) => {
      const actor = await owner(request, true);
      const row = await repository.publish(
        request.params.id,
        actor.userId,
        request.body.zone,
        request.body.sourceHash,
      );
      app.log.info(
        { documentId: row.id, actorId: actor.userId, action: "pdf-publish" },
        "Shared PDF audit",
      );
      return repository.info(row);
    },
  );
  app.post(
    "/wallet/shared-pdfs/:id/zone",
    {
      config: limited,
      schema: { params, body: sharedPdfPublishSchema, response: { 200: sharedPdfInfoSchema } },
    },
    async (request) => {
      const actor = await owner(request, true);
      const row = await repository.moveZone(
        request.params.id,
        actor.userId,
        request.body.zone,
        request.body.sourceHash,
      );
      app.log.info(
        { documentId: row.id, actorId: actor.userId, action: "pdf-zone" },
        "Shared PDF audit",
      );
      return repository.info(row);
    },
  );
  app.post(
    "/wallet/shared-pdfs/:id/revoke",
    {
      config: limited,
      schema: { params, body: z.object({}).strict(), response: { 200: sharedPdfInfoSchema } },
    },
    async (request) => {
      const actor = await owner(request, true);
      const row = await repository.revoke(request.params.id, actor.userId);
      app.log.info(
        { documentId: row.id, actorId: actor.userId, action: "pdf-revoke" },
        "Shared PDF audit",
      );
      return repository.info(row);
    },
  );
  app.get(
    "/wallet/shared-pdfs/:id/pdf",
    {
      config: limited,
      schema: { params, querystring: z.object({ version: z.enum(["source", "signed"]) }).strict() },
    },
    async (request, reply) => {
      const actor = await owner(request),
        row = await repository.owner(request.params.id, actor.userId),
        signed = request.query.version === "signed";
      if (row.state === "checking" || row.state === "rejected")
        throw new SharedPdfError("PDF_NOT_READY", 409);
      if (signed && row.state !== "completed") throw new SharedPdfError("PDF_NOT_READY", 409);
      const bytes = await storage.get(signed ? row.object_key : row.source_key);
      if (digest(bytes) !== (signed ? row.pdf_hash : row.source_hash))
        throw new SharedPdfError("PDF_STORAGE_UNAVAILABLE", 503);
      await owner(request);
      reply
        .header("content-type", "application/pdf")
        .header(
          "content-disposition",
          `attachment; filename="${row.id}${signed ? "-signe" : ""}.pdf"`,
        )
        .header("x-content-type-options", "nosniff");
      return reply.send(bytes);
    },
  );
  app.post(
    "/public/shared-pdfs/status",
    {
      config: limited,
      onRequest: publicRequest,
      schema: { body: sharedPdfAccessSchema, response: { 200: sharedPdfPublicSchema } },
    },
    async (request) => repository.publicInfo(await repository.access(request.body.token)),
  );
  app.post(
    "/public/shared-pdfs/pdf",
    {
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
      onRequest: publicRequest,
      schema: { body: sharedPdfAccessSchema },
    },
    async (request, reply) => {
      const row = await repository.access(request.body.token),
        bytes = await storage.get(row.source_key);
      if (digest(bytes) !== row.source_hash)
        throw new SharedPdfError("PDF_STORAGE_UNAVAILABLE", 503);
      await repository.access(request.body.token);
      reply
        .header("content-type", "application/pdf")
        .header("content-disposition", 'attachment; filename="document.pdf"')
        .header("x-content-type-options", "nosniff");
      return reply.send(bytes);
    },
  );
  app.post(
    "/public/shared-pdfs/sign",
    {
      bodyLimit: 200000,
      config: { rateLimit: { max: 6, timeWindow: "1 minute" } },
      onRequest: publicRequest,
      schema: { body: sharedPdfSubmitSchema, response: { 200: sharedPdfPublicSchema } },
    },
    async (request) => {
      if (!z.uuid().safeParse(request.headers["idempotency-key"]).success)
        throw new SharedPdfError("PDF_INVALID", 400);
      const row = await repository.submit(request.body, String(request.headers["idempotency-key"]));
      app.log.info({ documentId: row.id, action: "pdf-sign" }, "Shared PDF audit");
      return repository.publicInfo(row);
    },
  );
}
