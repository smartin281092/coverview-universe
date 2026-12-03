import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import {
  sharedPdfInfoSchema,
  sharedPdfPublicSchema,
  type SignatureZone,
  type SharedPdfSubmit,
} from "@coverview/contracts/shared-pdf";
import type { FileStorage } from "../../platform/file-storage.js";
export const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
export class SharedPdfError extends Error {
  constructor(
    readonly code: string,
    readonly statusCode: number,
  ) {
    super(code);
  }
}
export type SharedPdfRow = {
  id: string;
  owner_id: string;
  owner_email: string;
  notify_email: string;
  upload_hash: string;
  name: string;
  source_key: string;
  source_hash: string;
  pages: number;
  zone: SignatureZone | null;
  share_nonce: string;
  token_hash: string | null;
  state:
    "checking" | "rejected" | "draft" | "shared" | "received" | "completed" | "failed" | "revoked";
  created_at: Date;
  expires_at: Date | null;
  signed_at: Date | null;
  drawing: SharedPdfSubmit["drawing"] | null;
  submit_key: string | null;
  submit_hash: string | null;
  object_key: string;
  pdf_hash: string | null;
  pdf_size: number | null;
  email_state: "pending" | "sent" | "failed";
  email_started_at: Date | null;
  attempts: number;
  lease_token: string | null;
};
export function createSharedPdfRepository(pool: Pool, secret: Buffer, wwwOrigin: string) {
  const token = (row: SharedPdfRow) =>
    `${row.id}.${createHmac("sha256", secret).update(`coverview-shared-pdf-v1:${row.id}:${row.share_nonce}`).digest("base64url")}`;
  const info = (row: SharedPdfRow) =>
    sharedPdfInfoSchema.parse({
      id: row.id,
      name: row.name,
      state: row.state,
      pages: row.pages,
      sourceHash: row.source_hash,
      zone: row.zone,
      createdAt: row.created_at.toISOString(),
      expiresAt: row.expires_at?.toISOString() ?? null,
      signedAt: row.signed_at?.toISOString() ?? null,
      emailState: row.email_state,
      shareUrl:
        row.state === "shared" && row.expires_at && row.expires_at.getTime() > Date.now()
          ? new URL(`/signer-document#${token(row)}`, wwwOrigin).href
          : null,
    });
  async function owner(id: string, ownerId: string) {
    const row = (
      await pool.query<SharedPdfRow>("select * from shared_pdfs where id=$1 and owner_id=$2", [
        id,
        ownerId,
      ])
    ).rows[0];
    if (!row) throw new SharedPdfError("PDF_NOT_FOUND", 404);
    return row;
  }
  async function access(capability: string) {
    const row = (
      await pool.query<SharedPdfRow>(
        "select * from shared_pdfs where id=$1 and token_hash=$2 and expires_at>now() and state in ('shared','received','completed','failed')",
        [capability.split(".")[0], digest(capability)],
      )
    ).rows[0];
    if (!row) throw new SharedPdfError("PDF_LINK_UNAVAILABLE", 404);
    return row;
  }
  return {
    info,
    owner,
    access,
    publicInfo: (row: SharedPdfRow) =>
      sharedPdfPublicSchema.parse({ ...info(row), ownerLabel: "CoverView" }),
    async list(ownerId: string, cursor?: string) {
      const result = await pool.query<SharedPdfRow>(
        "select * from shared_pdfs where owner_id=$1 and ($2::text is null or (created_at,id)<(select created_at,id from shared_pdfs where id=$2 and owner_id=$1)) order by created_at desc,id desc limit 51",
        [ownerId, cursor ?? null],
      );
      return {
        items: result.rows.slice(0, 50).map(info),
        nextCursor: result.rows.length > 50 ? result.rows[49]!.id : null,
      };
    },
    async recover(ownerId: string, key: string, hash: string) {
      const row = (
        await pool.query<SharedPdfRow>(
          "select * from shared_pdfs where owner_id=$1 and upload_key=$2",
          [ownerId, key],
        )
      ).rows[0];
      if (row && row.upload_hash !== hash) throw new SharedPdfError("PDF_KEY_REUSED", 409);
      return row;
    },
    async upload(
      actor: { id: string; email: string },
      notifyEmail: string,
      key: string,
      hash: string,
      name: string,
      original: Buffer,
      storage: FileStorage,
    ) {
      const client = await pool.connect();
      let cleanup: string[] = [];
      try {
        await client.query("begin");
        await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))", [
          `shared-pdf:${actor.id}`,
        ]);
        const existing = (
          await client.query<SharedPdfRow>(
            "select * from shared_pdfs where owner_id=$1 and upload_key=$2",
            [actor.id, key],
          )
        ).rows[0];
        if (existing) {
          if (existing.upload_hash !== hash) throw new SharedPdfError("PDF_KEY_REUSED", 409);
          await client.query("commit");
          return existing;
        }
        const count = (
          await client.query<{ count: string }>(
            "select count(*) from shared_pdfs where owner_id=$1 and created_at>now()-interval '1 day'",
            [actor.id],
          )
        ).rows[0];
        if (Number(count?.count) >= 100) throw new SharedPdfError("PDF_CAPACITY", 429);
        const id = randomUUID(),
          sourceKey = `shared-pdf/${id}/source.pdf`,
          originalKey = `shared-pdf/${id}/original.pdf`;
        cleanup = [sourceKey, originalKey];
        await storage.put(originalKey, original);
        if (digest(await storage.get(originalKey)) !== digest(original))
          throw new SharedPdfError("PDF_STORAGE_UNAVAILABLE", 503);
        const row = (
          await client.query<SharedPdfRow>(
            `insert into shared_pdfs(id,owner_id,owner_email,notify_email,upload_key,upload_hash,name,source_key,source_hash,pages,share_nonce,object_key) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
            [
              id,
              actor.id,
              actor.email,
              notifyEmail,
              key,
              hash,
              name,
              sourceKey,
              digest(original),
              0,
              randomBytes(32).toString("hex"),
              `shared-pdf/${id}/signed.pdf`,
            ],
          )
        ).rows[0]!;
        await client.query("commit");
        cleanup = [];
        return row;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
        // A lost COMMIT response is ambiguous: never remove an object referenced by a committed row.
        if (cleanup.length) {
          const referenced = await pool
            .query("select 1 from shared_pdfs where source_key=$1", [cleanup[0]])
            .catch(() => null);
          if (referenced && referenced.rowCount === 0)
            for (const object of cleanup) await storage.remove(object).catch(() => undefined);
        }
      }
    },
    async publish(id: string, ownerId: string, zone: SignatureZone, sourceHash: string) {
      const row = await owner(id, ownerId);
      if (row.source_hash !== sourceHash || zone.page > row.pages)
        throw new SharedPdfError("PDF_REVISION_CHANGED", 409);
      if (row.state === "shared" && JSON.stringify(row.zone) === JSON.stringify(zone)) return row;
      // jsonb reorders keys: compare actual fields when replaying publication.
      if (
        row.state === "shared" &&
        row.zone &&
        Object.entries(zone).every(
          ([key, value]) => row.zone?.[key as keyof SignatureZone] === value,
        )
      )
        return row;
      const updated = (
        await pool.query<SharedPdfRow>(
          "update shared_pdfs set zone=$3,token_hash=$4,state='shared',expires_at=now()+interval '30 days' where id=$1 and owner_id=$2 and state='draft' returning *",
          [id, ownerId, zone, digest(token(row))],
        )
      ).rows[0];
      if (!updated) throw new SharedPdfError("PDF_ALREADY_PUBLISHED", 409);
      return updated;
    },
    // The zone can still move while the link waits for its signature: same link, same expiry.
    async moveZone(id: string, ownerId: string, zone: SignatureZone, sourceHash: string) {
      const row = await owner(id, ownerId);
      if (row.source_hash !== sourceHash || zone.page > row.pages)
        throw new SharedPdfError("PDF_REVISION_CHANGED", 409);
      const updated = (
        await pool.query<SharedPdfRow>(
          "update shared_pdfs set zone=$3 where id=$1 and owner_id=$2 and state='shared' returning *",
          [id, ownerId, zone],
        )
      ).rows[0];
      if (updated) return updated;
      const current = await owner(id, ownerId);
      throw new SharedPdfError(
        ["received", "completed", "failed"].includes(current.state)
          ? "PDF_ALREADY_SIGNED"
          : "PDF_LINK_UNAVAILABLE",
        409,
      );
    },
    async revoke(id: string, ownerId: string) {
      await owner(id, ownerId);
      const row = (
        await pool.query<SharedPdfRow>(
          "update shared_pdfs set state='revoked',token_hash=null where id=$1 and owner_id=$2 and state in ('draft','shared','revoked') returning *",
          [id, ownerId],
        )
      ).rows[0];
      if (!row) throw new SharedPdfError("PDF_ALREADY_SIGNED", 409);
      return row;
    },
    async submit(input: SharedPdfSubmit, key: string) {
      const row = await access(input.token),
        hash = digest(
          JSON.stringify({
            sourceHash: input.sourceHash,
            drawing: input.drawing,
            accepted: input.accepted,
          }),
        );
      if (row.source_hash !== input.sourceHash)
        throw new SharedPdfError("PDF_REVISION_CHANGED", 409);
      if (row.submit_key === key && row.submit_hash === hash) return row;
      // The signer agrees to the place shown: a zone moved since their page loaded is refused in
      // the same statement, so no move can slip between the check and the signature.
      const updated = (
        await pool.query<SharedPdfRow>(
          "update shared_pdfs set state='received',drawing=$3,submit_key=$4,submit_hash=$5,signed_at=now() where id=$1 and token_hash=$2 and expires_at>now() and state='shared' and ($6::jsonb is null or zone=$6::jsonb) returning *",
          [
            row.id,
            digest(input.token),
            JSON.stringify(input.drawing),
            key,
            hash,
            input.zone ? JSON.stringify(input.zone) : null,
          ],
        )
      ).rows[0];
      if (updated) return updated;
      const current = await access(input.token);
      if (current.submit_key === key && current.submit_hash === hash) return current;
      throw new SharedPdfError(
        current.state === "shared" ? "PDF_REVISION_CHANGED" : "PDF_ALREADY_SIGNED",
        409,
      );
    },
  };
}
