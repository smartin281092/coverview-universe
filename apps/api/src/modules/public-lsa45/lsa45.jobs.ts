import { randomUUID } from "node:crypto";
import { Queue, Worker, createNodeRedisClient } from "bullmq";
import { createClient } from "redis";
import type { Pool } from "pg";
import type { FastifyBaseLogger } from "fastify";
import type { FileStorage } from "../../platform/file-storage.js";
import type { Mailer } from "../../platform/mailer.js";
import { fingerprint, type Lsa45Row } from "./lsa45.repository.js";
import { createSignedLsa45 } from "./lsa45.pdf.js";
import { lsa45FullName } from "@coverview/contracts/public-lsa45";
import copy from "./lsa45.fr.json" with { type: "json" };
import fullNameCopy from "./lsa45-full-name.fr.json" with { type: "json" };

export async function processLsa45Receipts(
  pool: Pool,
  storage: FileStorage,
  mailer: Mailer | null,
  adminOrigin: string,
  logger?: FastifyBaseLogger,
) {
  const lease = randomUUID();
  const row = (
    await pool.query<Lsa45Row>(
      `update public_lsa45_receipts set lease_token=$1,lease_until=now()+interval '2 minutes',attempts=attempts+1
    where id=(select id from public_lsa45_receipts where (state='received' or (state='completed' and email_state='pending'))
      and next_attempt_at<=now() and (lease_until is null or lease_until<now()) order by signed_at,id limit 1 for update skip locked) returning *`,
      [lease],
    )
  ).rows[0];
  if (!row) return false;
  let stage: "archive" | "email" = "archive";
  try {
    let bytes: Buffer;
    if (row.state === "completed") {
      bytes = await storage.get(row.object_key);
      if (fingerprint(bytes) !== row.pdf_hash) throw new Error("LSA45_ARCHIVE_INTEGRITY");
    } else {
      bytes = await createSignedLsa45(row);
      await storage.put(row.object_key, bytes);
      // Verify the actual immutable object before reporting completion.
      if (fingerprint(await storage.get(row.object_key)) !== fingerprint(bytes))
        throw new Error("LSA45_ARCHIVE_INTEGRITY");
      const updated = await pool.query(
        "update public_lsa45_receipts set state='completed',pdf_hash=$3,pdf_size=$4 where id=$1 and lease_token=$2",
        [row.id, lease, fingerprint(bytes), bytes.length],
      );
      if (!updated.rowCount) throw new Error("LSA45_LEASE_LOST");
    }
    stage = "email";
    if (!mailer) throw new Error("LSA45_MAIL_UNAVAILABLE");
    // Resend guarantees idempotency for 24 h. Never resend an uncertain message beyond that
    // window; keep it for operator review instead. The deterministic reference/body is reused.
    const started = (
      await pool.query<{ email_started_at: Date }>(
        "update public_lsa45_receipts set email_started_at=coalesce(email_started_at,now()) where id=$1 and lease_token=$2 returning email_started_at",
        [row.id, lease],
      )
    ).rows[0];
    if (!started || Date.now() - started.email_started_at.getTime() > 20 * 3600000)
      throw new Error("LSA45_MAIL_REVIEW_REQUIRED");
    const values: Record<string, string> = {
      id: row.id,
      name: row.payload.fullName ?? `${row.payload.firstName} ${row.payload.lastName}`,
      fullName: lsa45FullName(row.payload),
      firstName: row.payload.firstName ?? "",
      lastName: row.payload.lastName ?? "",
      email: row.payload.email,
      date: new Intl.DateTimeFormat("fr-CH", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Europe/Zurich",
      }).format(row.signed_at),
      url: new URL("/notifications", adminOrigin).href,
    };
    const fill = (template: string) =>
      template.replace(/\{(\w+)\}/gu, (_, key: string) => values[key] ?? "");
    // Existing commands retain their original email body and idempotency tag.
    const template = row.payload.fullName === undefined ? copy : fullNameCopy;
    const text = fill(template.body);
    const html = `<div style="font:16px/1.6 sans-serif;white-space:pre-line">${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</div>`;
    await mailer.send({
      to: row.notify_email,
      subject: fill(template.subject),
      text,
      html,
      tag: row.payload.fullName === undefined ? "lsa45-received-v1" : "lsa45-received-v2",
      reference: row.id,
      attachments: [
        {
          filename: `${row.id}.pdf`,
          contentType: "application/pdf",
          content: bytes.toString("base64"),
        },
      ],
    });
    await pool.query(
      "update public_lsa45_receipts set email_state='sent',email_sent_at=now(),lease_token=null,lease_until=null where id=$1 and lease_token=$2",
      [row.id, lease],
    );
  } catch {
    logger?.warn(
      { code: "LSA45_PROCESSING_RETRY", receiptId: row.id, stage, attempt: row.attempts },
      "LSA45 processing retained for retry",
    );
    // No payload/provider error is logged. Recovery retains the submitted identity and date.
    await pool.query(
      `update public_lsa45_receipts set
      state=case when state='received' and attempts>=8 then 'failed' else state end,
      email_state=case when attempts>=8 then 'failed' else email_state end,
      next_attempt_at=now()+($3::int * interval '1 second'),lease_token=null,lease_until=null where id=$1 and lease_token=$2`,
      [row.id, lease, Math.min(3600, 5 * 2 ** row.attempts)],
    );
  }
  return true;
}

export async function startLsa45Jobs(
  redisUrl: string,
  pool: Pool,
  storage: FileStorage,
  mailer: Mailer | null,
  adminOrigin: string,
  logger: FastifyBaseLogger,
) {
  const connection = () =>
    createNodeRedisClient(
      createClient({
        url: redisUrl,
        socket: {
          connectTimeout: 5000,
          reconnectStrategy: (retries) => Math.min(500 * (retries + 1), 5000),
        },
        disableOfflineQueue: true,
        commandsQueueMaxLength: 100,
        commandOptions: { timeout: 15000 },
      }),
    );
  const producer = connection(),
    consumer = connection();
  const queue = new Queue("coverview-public-lsa45-v1", { connection: producer });
  const worker = new Worker(
    "coverview-public-lsa45-v1",
    async () => {
      let count = 0;
      while (count < 10 && (await processLsa45Receipts(pool, storage, mailer, adminOrigin, logger)))
        count++;
      return { count };
    },
    { connection: consumer, autorun: false, concurrency: 1 },
  );
  queue.on("error", () =>
    logger.warn({ code: "LSA45_QUEUE_UNAVAILABLE" }, "LSA45 queue unavailable"),
  );
  worker.on("error", () =>
    logger.warn({ code: "LSA45_WORKER_UNAVAILABLE" }, "LSA45 worker unavailable"),
  );
  worker.on("failed", () =>
    logger.warn({ code: "LSA45_JOB_FAILED" }, "LSA45 job retained for retry"),
  );
  const close = async () => {
    const closing = Promise.all([queue.close(), worker.close()]);
    producer.disconnect();
    consumer.disconnect();
    await closing;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.all([queue.waitUntilReady(), worker.waitUntilReady()]),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("LSA45_QUEUE_TIMEOUT")), 15000);
      }),
    ]);
    await queue.upsertJobScheduler(
      "lsa45-archive-and-notify",
      { every: 5000 },
      {
        name: "lsa45-archive-and-notify",
        data: { version: 1 },
        opts: {
          attempts: 4,
          backoff: { type: "exponential", delay: 5000 },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 100 },
        },
      },
    );
    void worker
      .run()
      .catch(() => logger.error({ code: "LSA45_WORKER_STOPPED" }, "LSA45 worker stopped"));
    return close;
  } catch (error) {
    await close();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
