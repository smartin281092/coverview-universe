import { randomUUID } from "node:crypto";
import { Queue, Worker, createNodeRedisClient } from "bullmq";
import { createClient } from "redis";
import type { Pool } from "pg";
import type { FastifyBaseLogger } from "fastify";
import type { FileStorage } from "../../platform/file-storage.js";
import type { Mailer } from "../../platform/mailer.js";
import { digest, type SharedPdfRow } from "./shared-pdf.repository.js";
import {
  scanDocument,
  ProcessingError,
  type documentStorageConfig,
} from "../document-intelligence/index.js";
import { SharedPdfError } from "./shared-pdf.repository.js";
import { prepareSharedPdf, signSharedPdf } from "./shared-pdf.pdf.js";
import copy from "./shared-pdf.fr.json" with { type: "json" };
async function processSharedPdfs(
  pool: Pool,
  storage: FileStorage,
  mailer: Mailer,
  wwwOrigin: string,
  settings: Awaited<ReturnType<typeof documentStorageConfig>>,
  logger?: FastifyBaseLogger,
) {
  const lease = randomUUID();
  const row = (
    await pool.query<SharedPdfRow>(
      `update shared_pdfs set lease_token=$1,lease_until=now()+interval '2 minutes',attempts=attempts+1 where id=(select id from shared_pdfs where (state in ('checking','received') or (state='completed' and email_state='pending')) and next_attempt_at<=now() and (lease_until is null or lease_until<now()) order by signed_at,id limit 1 for update skip locked) returning *`,
      [lease],
    )
  ).rows[0];
  if (!row) return false;
  let stage = "archive";
  try {
    if (row.state === "checking") {
      stage = "validation";
      const original = await storage.get(`shared-pdf/${row.id}/original.pdf`);
      if (digest(original) !== row.source_hash) throw Error("PDF_SOURCE_INTEGRITY");
      await scanDocument(original, settings);
      const prepared = await prepareSharedPdf(original);
      await storage.put(row.source_key, prepared.bytes);
      if (digest(await storage.get(row.source_key)) !== digest(prepared.bytes))
        throw Error("PDF_SOURCE_INTEGRITY");
      await pool.query(
        "update shared_pdfs set state='draft',source_hash=$3,pages=$4,attempts=0,lease_token=null,lease_until=null where id=$1 and lease_token=$2 and state='checking'",
        [row.id, lease, digest(prepared.bytes), prepared.pages],
      );
      return true;
    }
    let bytes: Buffer;
    if (row.state === "completed") {
      bytes = await storage.get(row.object_key);
      if (digest(bytes) !== row.pdf_hash) throw Error("PDF_ARCHIVE_INTEGRITY");
    } else {
      const source = await storage.get(row.source_key);
      if (digest(source) !== row.source_hash || !row.zone || !row.drawing || !row.signed_at)
        throw Error("PDF_SOURCE_INTEGRITY");
      bytes = await signSharedPdf(source, row.zone, row.drawing, row.signed_at);
      await storage.put(row.object_key, bytes);
      if (digest(await storage.get(row.object_key)) !== digest(bytes))
        throw Error("PDF_ARCHIVE_INTEGRITY");
      const result = await pool.query(
        "update shared_pdfs set state='completed',pdf_hash=$3,pdf_size=$4,attempts=0 where id=$1 and lease_token=$2",
        [row.id, lease, digest(bytes), bytes.length],
      );
      if (!result.rowCount) throw Error("PDF_LEASE_LOST");
    }
    stage = "email";
    const started = (
      await pool.query<{ email_started_at: Date }>(
        "update shared_pdfs set email_started_at=coalesce(email_started_at,now()) where id=$1 and lease_token=$2 returning email_started_at",
        [row.id, lease],
      )
    ).rows[0];
    if (!started || Date.now() - started.email_started_at.getTime() > 20 * 3600000)
      throw Error("PDF_MAIL_REVIEW_REQUIRED");
    const values: Record<string, string> = {
      name: row.name,
      date: new Intl.DateTimeFormat("fr-CH", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Europe/Zurich",
      }).format(row.signed_at!),
      url: new URL("/faire-signer", wwwOrigin).href,
    };
    const fill = (value: string) =>
      value.replace(/\{(\w+)\}/gu, (_, key: string) => values[key] ?? "");
    const text = fill(copy.body);
    await mailer.send({
      to: row.notify_email,
      subject: fill(copy.subject),
      text,
      html: `<div style="white-space:pre-line">${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</div>`,
      tag: "shared-pdf-signed-v1",
      reference: row.id,
      attachments: [
        {
          filename: `${row.id}-signe.pdf`,
          contentType: "application/pdf",
          content: bytes.toString("base64"),
        },
      ],
    });
    await pool.query(
      "update shared_pdfs set email_state='sent',email_sent_at=now(),lease_token=null,lease_until=null where id=$1 and lease_token=$2",
      [row.id, lease],
    );
  } catch (error) {
    if (
      row.state === "checking" &&
      (error instanceof SharedPdfError ||
        (error instanceof ProcessingError && !error.retryable) ||
        row.attempts >= 8)
    ) {
      await pool.query(
        "update shared_pdfs set state='rejected',lease_token=null,lease_until=null where id=$1 and lease_token=$2",
        [row.id, lease],
      );
      logger?.warn(
        {
          code: "SHARED_PDF_REJECTED",
          documentId: row.id,
          reason:
            error instanceof SharedPdfError
              ? error.code
              : error instanceof ProcessingError && !error.retryable
                ? "PDF_SCAN_FAILED"
                : "PDF_RETRIES_EXHAUSTED",
        },
        "Uploaded PDF could not be validated",
      );
      return true;
    }
    logger?.warn(
      { code: "SHARED_PDF_RETRY", documentId: row.id, stage, attempt: row.attempts },
      "PDF retained for retry",
    );
    await pool.query(
      `update shared_pdfs set state=case when state='received' and attempts>=8 then 'failed' else state end,email_state=case when attempts>=8 then 'failed' else email_state end,next_attempt_at=now()+($3::int*interval '1 second'),lease_token=null,lease_until=null where id=$1 and lease_token=$2`,
      [row.id, lease, Math.min(3600, 5 * 2 ** row.attempts)],
    );
  }
  return true;
}

export async function startSharedPdfJobs(
  redisUrl: string,
  pool: Pool,
  storage: FileStorage,
  mailer: Mailer,
  wwwOrigin: string,
  settings: Awaited<ReturnType<typeof documentStorageConfig>>,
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
  const queue = new Queue("coverview-public-shared-pdf-v1", { connection: producer });
  const worker = new Worker(
    "coverview-public-shared-pdf-v1",
    async () => {
      let count = 0;
      while (
        count < 10 &&
        (await processSharedPdfs(pool, storage, mailer, wwwOrigin, settings, logger))
      )
        count++;
      return { count };
    },
    { connection: consumer, autorun: false, concurrency: 1 },
  );
  queue.on("error", () =>
    logger.warn({ code: "SHARED_PDF_QUEUE_UNAVAILABLE" }, "SHARED_PDF queue unavailable"),
  );
  worker.on("error", () =>
    logger.warn({ code: "SHARED_PDF_WORKER_UNAVAILABLE" }, "SHARED_PDF worker unavailable"),
  );
  worker.on("failed", () =>
    logger.warn({ code: "SHARED_PDF_JOB_FAILED" }, "SHARED_PDF job retained for retry"),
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
        timer = setTimeout(() => reject(new Error("SHARED_PDF_QUEUE_TIMEOUT")), 15000);
      }),
    ]);
    await queue.upsertJobScheduler(
      "shared-pdf-archive-and-notify",
      { every: 5000 },
      {
        name: "shared-pdf-archive-and-notify",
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
      .catch(() =>
        logger.error({ code: "SHARED_PDF_WORKER_STOPPED" }, "SHARED_PDF worker stopped"),
      );
    return close;
  } catch (error) {
    await close();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
