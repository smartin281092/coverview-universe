import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SharedPdfSubmit, SignatureZone } from "@coverview/contracts/shared-pdf";
import { createDatabase } from "../../platform/db/database.js";
import type { FileStorage } from "../../platform/file-storage.js";
import { createSharedPdfRepository } from "./shared-pdf.repository.js";

// Real PostgreSQL: these guarantees live in SQL statements (state guards, jsonb comparison).
let container: StartedPostgreSqlContainer;
let database: ReturnType<typeof createDatabase>;
let repository: ReturnType<typeof createSharedPdfRepository>;

const objects = new Map<string, Buffer>();
const storage: FileStorage = {
  put: (key, bytes) => {
    objects.set(key, bytes);
    return Promise.resolve();
  },
  get: (key) => {
    const bytes = objects.get(key);
    return bytes ? Promise.resolve(bytes) : Promise.reject(new Error("missing object"));
  },
  remove: (key) => {
    objects.delete(key);
    return Promise.resolve();
  },
  close: () => undefined,
};
const owner = { id: "user_owner", email: "owner@example.test" };
const placed: SignatureZone = { page: 1, x: 0.15, y: 0.75, width: 0.45, height: 0.12 };
// 0.1 + 0.2 is not a round number: the stored zone has to come back exactly as it was sent.
const moved: SignatureZone = { page: 3, x: 0.1 + 0.2, y: 0.1, width: 0.4, height: 0.1 };
const drawing: SharedPdfSubmit["drawing"] = [
  [
    [0.2, 0.3],
    [0.4, 0.3],
    [0.4, 0.5],
  ],
];

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:18.4-alpine")
    .withDatabase("coverview_test")
    .start();
  database = createDatabase({
    DATABASE_URL: container.getConnectionUri(),
    DEPENDENCY_TIMEOUT_MS: 5000,
  });
  await migrate(database.db, {
    migrationsFolder: fileURLToPath(new URL("../../../drizzle/", import.meta.url)),
  });
  repository = createSharedPdfRepository(
    database.pool,
    Buffer.alloc(32, 7),
    "https://www.example.test",
  );
});
afterAll(async () => {
  await database?.pool.end();
  await container?.stop();
});

// An uploaded document once the job has scanned and prepared it.
async function draft(pages = 3) {
  const uploaded = await repository.upload(
    owner,
    "notify@example.test",
    randomUUID(),
    randomUUID(),
    "contrat.pdf",
    Buffer.from(`%PDF-1.7 ${randomUUID()}`),
    storage,
  );
  await database.pool.query("update shared_pdfs set state='draft',pages=$2 where id=$1", [
    uploaded.id,
    pages,
  ]);
  return repository.owner(uploaded.id, owner.id);
}

// The same document with its signature link, and the capability that link carries.
async function shared(pages = 3) {
  const document = await draft(pages);
  const row = await repository.publish(document.id, owner.id, placed, document.source_hash);
  return { row, token: new URL(repository.info(row).shareUrl!).hash.slice(1) };
}

function signature(token: string, row: { source_hash: string }, zone?: SignatureZone) {
  return {
    token,
    sourceHash: row.source_hash,
    drawing,
    accepted: true as const,
    ...(zone ? { zone } : {}),
  };
}

describe("moving the signature zone of a shared PDF", () => {
  it("keeps the same link and the same expiry", async () => {
    const { row, token } = await shared();

    const updated = await repository.moveZone(row.id, owner.id, moved, row.source_hash);

    expect(updated.zone).toEqual(moved);
    expect(updated.state).toBe("shared");
    expect(updated.expires_at).toEqual(row.expires_at);
    expect(repository.info(updated).shareUrl).toBe(repository.info(row).shareUrl);
    expect((await repository.access(token)).zone).toEqual(moved);
  });

  it("refuses a page the document does not have, another revision and another account", async () => {
    const { row } = await shared(2);

    await expect(
      repository.moveZone(row.id, owner.id, { ...placed, page: 3 }, row.source_hash),
    ).rejects.toMatchObject({ code: "PDF_REVISION_CHANGED", statusCode: 409 });
    await expect(
      repository.moveZone(row.id, owner.id, { ...placed, page: 2 }, "0".repeat(64)),
    ).rejects.toMatchObject({ code: "PDF_REVISION_CHANGED", statusCode: 409 });
    await expect(
      repository.moveZone(row.id, "user_other", { ...placed, page: 2 }, row.source_hash),
    ).rejects.toMatchObject({ code: "PDF_NOT_FOUND", statusCode: 404 });
    expect((await repository.owner(row.id, owner.id)).zone).toEqual(placed);
  });

  it("moves nothing before the link exists, once it is withdrawn or once signed", async () => {
    const unpublished = await draft();
    await expect(
      repository.moveZone(unpublished.id, owner.id, moved, unpublished.source_hash),
    ).rejects.toMatchObject({ code: "PDF_LINK_UNAVAILABLE", statusCode: 409 });
    expect((await repository.owner(unpublished.id, owner.id)).zone).toBeNull();

    const withdrawn = await shared();
    await repository.revoke(withdrawn.row.id, owner.id);
    await expect(
      repository.moveZone(withdrawn.row.id, owner.id, moved, withdrawn.row.source_hash),
    ).rejects.toMatchObject({ code: "PDF_LINK_UNAVAILABLE", statusCode: 409 });

    const signed = await shared();
    await repository.submit(signature(signed.token, signed.row), randomUUID());
    await expect(
      repository.moveZone(signed.row.id, owner.id, moved, signed.row.source_hash),
    ).rejects.toMatchObject({ code: "PDF_ALREADY_SIGNED", statusCode: 409 });
    await database.pool.query("update shared_pdfs set state='failed' where id=$1", [signed.row.id]);
    await expect(
      repository.moveZone(signed.row.id, owner.id, moved, signed.row.source_hash),
    ).rejects.toMatchObject({ code: "PDF_ALREADY_SIGNED", statusCode: 409 });
    expect((await repository.owner(signed.row.id, owner.id)).zone).toEqual(placed);
  });
});

describe("signing a shared PDF whose zone may have moved", () => {
  it("accepts the signature made for the zone the signer was shown", async () => {
    const { row, token } = await shared();
    await repository.moveZone(row.id, owner.id, moved, row.source_hash);
    // What the signing page read, exactly as it sends it back.
    const shown = repository.publicInfo(await repository.access(token)).zone!;

    const signed = await repository.submit(signature(token, row, shown), randomUUID());

    expect(signed.state).toBe("received");
    expect(signed.zone).toEqual(moved);
    expect(signed.drawing).toEqual(drawing);
  });

  it("refuses a signature made for a zone moved since, then accepts it for the new one", async () => {
    const { row, token } = await shared();
    await repository.moveZone(row.id, owner.id, moved, row.source_hash);

    await expect(
      repository.submit(signature(token, row, placed), randomUUID()),
    ).rejects.toMatchObject({ code: "PDF_REVISION_CHANGED", statusCode: 409 });
    const untouched = await repository.owner(row.id, owner.id);
    expect(untouched.state).toBe("shared");
    expect(untouched.drawing).toBeNull();
    expect(untouched.signed_at).toBeNull();

    expect((await repository.submit(signature(token, row, moved), randomUUID())).state).toBe(
      "received",
    );
  });

  it("still accepts a page loaded before the zone was sent with the signature", async () => {
    const { row, token } = await shared();

    expect((await repository.submit(signature(token, row), randomUUID())).state).toBe("received");
  });

  it("answers a replay with the recorded signature and refuses a second signature", async () => {
    const { row, token } = await shared();
    const key = randomUUID();
    const first = await repository.submit(signature(token, row, placed), key);

    const replay = await repository.submit(signature(token, row, placed), key);

    expect(replay.signed_at).toEqual(first.signed_at);
    await expect(
      repository.submit(signature(token, row, placed), randomUUID()),
    ).rejects.toMatchObject({ code: "PDF_ALREADY_SIGNED", statusCode: 409 });
  });
});
