import type {} from "@fastify/rate-limit";

import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import {
  walletPreferences,
  walletAnalysis,
  walletAdminScope,
  walletAdminTerms,
  walletEditTerms,
  nitroScope,
  nitroPortfolio,
  nitroPolicyInput,
  nitroPolicyChange,
  nitroCreate,
  nitroList,
  nitroAdminList,
  nitroTarget,
  nitroAdminTarget,
  nitroAdminCommand,
  nitroReply,
  nitroAck,
  nitroQueue,
  nitroPending,
  nitroReceipt,
  nitroThread,
} from "@coverview/contracts";
import type { AdminDocumentIdentity } from "./document.admin.routes.js";
import type { createNitroRepository } from "./wallet-nitro.repository.js";

type Guard = AdminDocumentIdentity & {
  authenticate: (req: FastifyRequest) => Promise<{ userId: string; id: string }>;
};
export function registerNitroRoutes(
  server: FastifyInstance,
  db: ReturnType<typeof createNitroRepository>,
  identity: Guard,
) {
  const app = server.withTypeProvider<ZodTypeProvider>();
  const users = new WeakMap<FastifyRequest, { userId: string; admin: boolean }>();
  const actor = (req: FastifyRequest) => {
    const a = users.get(req);
    if (!a) throw new Error("Missing wallet actor");
    return a;
  };
  const key = (req: FastifyRequest) => String(req.headers["idempotency-key"] ?? "");
  function access(admin: boolean, write = false) {
    return {
      config: { rateLimit: { max: write ? 35 : 100, timeWindow: "1 minute" } },
      onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
        reply.header("Cache-Control", "private, no-store");
        identity.checkHost(req);
        if (write) await identity.checkMutation(req);
        const session = admin
          ? await identity.authenticateAdministrator(req)
          : await identity.authenticate(req);
        users.set(req, { userId: session.userId, admin });
      },
    };
  }
  app.get(
    "/wallet/preferences",
    {
      ...access(false),
      schema: { querystring: nitroScope, response: { 200: walletPreferences } },
    },
    (req) => db.preferences(actor(req).userId, req.query.profileId),
  );
  app.post(
    "/wallet/preferences",
    {
      ...access(false, true),
      schema: { body: walletPreferences, response: { 200: nitroReceipt } },
    },
    (req) => db.savePreferences(actor(req), key(req), req.body),
  );
  app.get(
    "/wallet/analysis",
    {
      ...access(false),
      schema: { querystring: nitroScope, response: { 200: walletAnalysis } },
    },
    (req) => db.analysis(actor(req).userId, req.query.profileId),
  );
  app.get(
    "/admin/wallet/terms",
    {
      ...access(true),
      schema: {
        querystring: walletAdminScope,
        response: { 200: walletAdminTerms },
      },
    },
    async (req) => {
      await identity.auditAdministratorAccess(
        req,
        req.query.userId,
        req.query.profileId,
        "wallet_terms.detail",
      );
      return db.adminFacts(actor(req), req.query.userId, req.query.profileId);
    },
  );
  app.post(
    "/admin/wallet/terms",
    {
      ...access(true, true),
      // Full per-policy replacement may include long clauses and a pension series.
      bodyLimit: 1_048_576,
      schema: { body: walletEditTerms, response: { 200: nitroReceipt } },
    },
    async (req) => {
      await identity.auditAdministratorAccess(
        req,
        req.body.userId,
        req.body.policyId,
        "wallet_terms.update",
      );
      return db.saveTerms(actor(req), key(req), req.body);
    },
  );
  app.get(
    "/wallet/portfolio",
    {
      ...access(false),
      schema: { querystring: nitroScope, response: { 200: nitroPortfolio } },
    },
    (req) => db.portfolio(actor(req).userId, req.query.profileId),
  );
  app.post(
    "/wallet/manual-policies",
    {
      ...access(false, true),
      schema: { body: nitroPolicyInput, response: { 200: nitroReceipt } },
    },
    (req) => db.manual(actor(req), key(req), req.body),
  );
  app.post(
    "/wallet/manual-policies/update",
    {
      ...access(false, true),
      schema: { body: nitroPolicyChange, response: { 200: nitroReceipt } },
    },
    (req) => db.updateManual(actor(req), key(req), req.body),
  );
  app.get(
    "/wallet/threads",
    {
      ...access(false),
      schema: { querystring: nitroList, response: { 200: nitroQueue } },
    },
    (req) => db.list(actor(req), req.query.profileId, req.query.offset),
  );
  app.get(
    "/wallet/threads/detail",
    {
      ...access(false),
      schema: { querystring: nitroTarget, response: { 200: nitroThread } },
    },
    (req) => db.read(actor(req), req.query.id, req.query.profileId, req.query.beforeVersion),
  );
  app.post(
    "/wallet/threads",
    {
      ...access(false, true),
      schema: { body: nitroCreate, response: { 200: nitroReceipt } },
    },
    (req) => db.start(actor(req), key(req), req.body),
  );
  app.post(
    "/wallet/threads/reply",
    {
      ...access(false, true),
      schema: { body: nitroReply, response: { 200: nitroReceipt } },
    },
    (req) => db.change(actor(req), key(req), req.body),
  );
  app.post(
    "/wallet/threads/read",
    {
      ...access(false, true),
      schema: { body: nitroAck, response: { 200: nitroReceipt } },
    },
    (req) => db.ack(actor(req), req.body),
  );
  app.get(
    "/admin/wallet/threads/pending",
    { ...access(true), schema: { response: { 200: nitroPending } } },
    async (req) => {
      await identity.auditAdministratorAccess(req, null, "wallet_cases", "wallet_cases.pending");
      return db.pending();
    },
  );
  app.get(
    "/admin/wallet/threads",
    {
      ...access(true),
      schema: { querystring: nitroAdminList, response: { 200: nitroQueue } },
    },
    async (req) => {
      await identity.auditAdministratorAccess(req, null, "wallet_cases", "wallet_cases.list");
      return db.list(actor(req), null, req.query.offset, req.query.status);
    },
  );
  app.get(
    "/admin/wallet/threads/detail",
    {
      ...access(true),
      schema: { querystring: nitroAdminTarget, response: { 200: nitroThread } },
    },
    async (req) => {
      const t = await db.read(actor(req), req.query.id, null, req.query.beforeVersion);
      await identity.auditAdministratorAccess(req, t.userId ?? null, t.id, "wallet_cases.detail");
      return t;
    },
  );
  app.post(
    "/admin/wallet/threads/action",
    {
      ...access(true, true),
      schema: { body: nitroAdminCommand, response: { 200: nitroReceipt } },
    },
    async (req) => {
      const t = await db.read(actor(req), req.body.id, null);
      await identity.auditAdministratorAccess(
        req,
        t.userId ?? null,
        t.id,
        "wallet_cases." + req.body.action,
      );
      return db.change(actor(req), key(req), req.body);
    },
  );
}
