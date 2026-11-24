import { createHash, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { z } from "zod";
import {
  lsa45IdSchema,
  lsa45ListSchema,
  lsa45StatusSchema,
  lsa45SubmitSchema,
  type Lsa45Submit,
} from "@coverview/contracts/public-lsa45";
export const fingerprint = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
export class Lsa45Error extends Error {
  constructor(
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(code);
  }
}
export type Lsa45Row = {
  id: string;
  browser_hash: string;
  submit_hash: string;
  owner_email: string;
  notify_email: string;
  payload: Lsa45Submit;
  signed_at: Date;
  state: "received" | "completed" | "failed";
  object_key: string;
  pdf_hash: string | null;
  pdf_size: number | null;
  email_state: "pending" | "sent" | "failed";
  email_started_at: Date | null;
  attempts: number;
  lease_token: string | null;
};
const status = (row: Pick<Lsa45Row, "id" | "state" | "signed_at">) =>
  lsa45StatusSchema.parse({ id: row.id, state: row.state, signedAt: row.signed_at.toISOString() });
export function createLsa45Repository(pool: Pool) {
  return {
    async recover(key: string, browserHash: string) {
      const row = (
        await pool.query<Lsa45Row>(
          "select id,state,signed_at from public_lsa45_receipts where submit_key=$1 and browser_hash=$2",
          [key, browserHash],
        )
      ).rows[0];
      if (!row) throw new Lsa45Error("LSA45_NOT_FOUND", 404);
      return status(row);
    },
    async submit(
      browserHash: string,
      key: string,
      input: Lsa45Submit,
      settings: { ownerEmail: string; notifyEmail: string },
    ) {
      const payload = lsa45SubmitSchema.parse(input);
      const hash = fingerprint(JSON.stringify(payload));
      const client = await pool.connect();
      try {
        await client.query("begin");
        // Serialize the bounded global intake quota and idempotent insert, no external work.
        await client.query("select pg_advisory_xact_lock(451124)");
        const existing = (
          await client.query<Lsa45Row>(
            "select * from public_lsa45_receipts where browser_hash=$1 and submit_key=$2",
            [browserHash, key],
          )
        ).rows[0];
        if (existing) {
          if (existing.submit_hash !== hash) throw new Lsa45Error("LSA45_KEY_REUSED", 422);
          await client.query("commit");
          return status(existing);
        }
        const quota = (
          await client.query<{ count: string }>(
            "select count(*) from (select 1 from public_lsa45_receipts where signed_at > now()-interval '1 hour' limit 60) recent",
          )
        ).rows[0];
        if (Number(quota?.count) >= 60) throw new Lsa45Error("LSA45_CAPACITY", 429);
        const id = `lsa_${randomUUID()}`;
        const row = (
          await client.query<Lsa45Row>(
            `insert into public_lsa45_receipts
          (id,browser_hash,submit_key,submit_hash,owner_email,notify_email,payload,object_key)
          values($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
            [
              id,
              browserHash,
              key,
              hash,
              settings.ownerEmail.toLowerCase(),
              settings.notifyEmail,
              JSON.stringify(payload),
              `lsa45/${id}/signed.pdf`,
            ],
          )
        ).rows[0]!;
        await client.query("commit");
        return status(row);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    },
    async status(id: string, browserHash: string) {
      const row = (
        await pool.query<Lsa45Row>(
          "select id,state,signed_at from public_lsa45_receipts where id=$1 and browser_hash=$2",
          [id, browserHash],
        )
      ).rows[0];
      if (!row) throw new Lsa45Error("LSA45_NOT_FOUND", 404);
      return status(row);
    },
    async list(email: string, configuredOwner: string, encoded?: string) {
      if (email.toLowerCase() !== configuredOwner.toLowerCase())
        return { canManage: false, items: [], nextCursor: null };
      const cursorSchema = z.object({ at: z.iso.datetime(), id: lsa45IdSchema }).strict();
      let cursor: z.infer<typeof cursorSchema> | undefined;
      if (encoded) {
        try {
          cursor = cursorSchema.parse(
            JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as unknown,
          );
        } catch {
          throw new Lsa45Error("LSA45_ACCESS_DENIED", 400);
        }
      }
      const rows = (
        await pool.query<
          Pick<Lsa45Row, "id" | "signed_at" | "state" | "email_state" | "pdf_hash"> & {
            full_name: string | null;
            first_name: string | null;
            last_name: string | null;
            email: string;
          }
        >(
          `select id,payload->>'fullName' as full_name,payload->>'firstName' as first_name,payload->>'lastName' as last_name,payload->>'email' as email,
        signed_at,state,email_state,pdf_hash from public_lsa45_receipts where owner_email=$1
        ${cursor ? "and (signed_at,id)<($2::timestamptz,$3)" : ""} order by signed_at desc,id desc limit 21`,
          cursor ? [email.toLowerCase(), cursor.at, cursor.id] : [email.toLowerCase()],
        )
      ).rows;
      const page = rows.slice(0, 20),
        last = page.at(-1);
      return lsa45ListSchema.parse({
        canManage: true,
        items: page.map((row) => ({
          ...status(row),
          fullName: row.full_name ?? `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim(),
          firstName: row.first_name ?? "",
          lastName: row.last_name ?? "",
          email: row.email,
          place: "Genève",
          emailState: row.email_state,
          pdfHash: row.pdf_hash,
        })),
        nextCursor:
          rows.length > 20 && last
            ? Buffer.from(
                JSON.stringify({ at: last.signed_at.toISOString(), id: last.id }),
              ).toString("base64url")
            : null,
      });
    },
    async archive(id: string, email: string, configuredOwner: string) {
      if (email.toLowerCase() !== configuredOwner.toLowerCase())
        throw new Lsa45Error("LSA45_NOT_FOUND", 404);
      const row = (
        await pool.query<Lsa45Row>(
          "select * from public_lsa45_receipts where id=$1 and owner_email=$2 and state='completed'",
          [id, email.toLowerCase()],
        )
      ).rows[0];
      if (!row) throw new Lsa45Error("LSA45_NOT_FOUND", 404);
      return row;
    },
  };
}
