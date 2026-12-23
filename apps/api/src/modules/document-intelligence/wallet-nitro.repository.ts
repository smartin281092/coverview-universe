import {
  walletTermRow,
  walletAdminTerms,
  walletPreferences,
  walletAnalysis,
  type WalletEditTerms,
  type WalletPreferences,
} from "@coverview/contracts";
import { project } from "./wallet-projection.js";
import { policyReading, withCoverageValues, withPillarBenefits } from "./wallet-coverage.js";
import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import {
  nitroPolicy,
  nitroThread,
  nitroQueue,
  nitroPortfolio,
  type WalletPolicy,
  type WalletPolicyInput,
  type WalletPolicyChange,
  nitroPolicyInput,
  type WalletReceipt,
  type WalletReply,
  type WalletCommand,
  type WalletRequest,
} from "@coverview/contracts";
import type { createDocumentRepository } from "./document.repository.js";

type Source = Pick<ReturnType<typeof createDocumentRepository>, "walletContracts">;
type Reader = Pool | PoolClient;
type Actor = { userId: string; admin: boolean };
type Head = {
  id: string;
  user_id: string;
  managed_profile_id: string | null;
  assigned: string | null;
  revision: number;
  status: string;
};
const pid = (p: string) => (p === "self" ? null : p);
function fail(statusCode: number): never {
  throw Object.assign(new Error("Wallet request refused"), { statusCode });
}
async function own(db: Reader, user: string, p: string) {
  if (
    p !== "self" &&
    !(await db.query("SELECT 1 FROM managed_profiles WHERE user_id=$1 AND id=$2", [user, p]))
      .rowCount
  )
    fail(404);
}
async function validFile(db: Reader, user: string, p: string, file: string) {
  return !!(
    await db.query(
      `SELECT 1 FROM files WHERE id=$1 AND user_id=$2 AND managed_profile_id IS NOT DISTINCT FROM $3::text
 AND (profile_assignment IS NULL OR profile_assignment IN ('manual','matched','created')) AND deleted_at IS NULL AND state='ready'
 AND scan_version IS NOT NULL AND purpose IS NULL`,
      [file, user, pid(p)],
    )
  ).rowCount;
}
const domains: Record<string, WalletPolicy["theme"]> = {
  motor: "auto",
  household: "menage",
  personal_liability: "rcprivee",
  building: "batiment",
  legal_protection: "juridique",
  health: "sante",
  accident: "laa",
  life: "prevoyance",
  pension_3a: "prevoyance",
  pension_3b: "prevoyance",
  pension: "lpp",
  travel: "voyages",
  pet: "animaux",
  other: "autre",
};
function category(domain: string | null, label: string) {
  if (domain === "motor") {
    if (/\b(scooter|t-?max)\b/i.test(label)) return "scooter";
    if (/\b(moto|motocycle|motorcycle|harley)\b/i.test(label)) return "moto";
  }
  if (domain === "health" && /complémentaire|compl[eé]mentaires?/iu.test(label))
    return "complementaire";
  return domains[domain ?? ""] ?? "autre";
}
const companyNames: Record<string, string> = {
  allianz: "Allianz",
  assura: "Assura",
  automate: "AutoMate",
  axa: "AXA",
  baloise: "Baloise",
  css: "CSS",
  generali: "Generali",
  "groupe-mutuel": "Groupe Mutuel",
  helsana: "Helsana",
  "liechtenstein-life": "Liechtenstein Life",
  tsm: "TSM",
};
const header = `SELECT c.id, COALESCE(c.managed_profile_id,'self') AS "profileId", c.kind,c.status,c.subject,c.policy_id AS "policyId",c.revision,
 c.created_at AS "createdAt", c.updated_at AS "updatedAt", c.occurred_on::text AS "occurredOn", c.document_id AS "documentId",
 CASE WHEN $1::boolean THEN c.status='open' ELSE c.revision>c.seen END AS unread,
 ($1 AND c.assigned IS NOT NULL AND c.assigned=$2) AS owned, c.assigned IS NOT NULL AS assigned,
 CASE WHEN $1 THEN c.user_id END AS "userId", CASE WHEN $1 THEN COALESCE(p.display_name,u.email) END AS "profileName"
 FROM wallet_cases c JOIN identity_users u ON u.id=c.user_id LEFT JOIN managed_profiles p ON p.id=c.managed_profile_id AND p.user_id=c.user_id `;
function view(r: Record<string, unknown>) {
  const d = {
    ...r,
    createdAt: (r.createdAt as Date).toISOString(),
    updatedAt: (r.updatedAt as Date).toISOString(),
  };
  if (r.userId == null) {
    Reflect.deleteProperty(d, "userId");
    Reflect.deleteProperty(d, "profileName");
  }
  return d;
}
function recurring(p: Pick<WalletPolicy, "premium">) {
  const v = p.premium;
  if (!v || v.period === "once" || v.period === "unknown") return null;
  return v.amountMinor * { month: 12, quarter: 4, half_year: 2, year: 1 }[v.period];
}
function manualTag(row: Record<string, unknown>, profileId: string) {
  const normalized = nitroPolicyInput.parse({
    profileId,
    theme: row.theme,
    company: row.company,
    title: row.title,
    subject: row.subject,
    number: row.number,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    premium: row.premium,
  });
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}
function totals(items: WalletPolicy[], billedIds: string[]) {
  const sums = new Map<string, number>();
  const used = new Set<string>();
  let partial = false;
  for (const p of items) {
    if (["lpp", "prevoyance"].includes(p.theme)) continue;
    if (p.state === "expired") continue;
    const value = p.annualMinor;
    if (!p.premium || value == null || p.state !== "active" || !p.number) {
      partial = true;
      continue;
    }
    const key = [p.company.toLowerCase(), p.number.toLowerCase()].join("|");
    if (used.has(key)) {
      partial = true;
      continue;
    }
    used.add(key);
    billedIds.push(p.id);
    sums.set(p.premium.currency, (sums.get(p.premium.currency) ?? 0) + value);
  }
  return {
    partial,
    lines: Array.from(sums, ([currency, annualMinor]) => ({
      currency,
      annualMinor,
    })),
  };
}
export function createNitroRepository(pool: Pool, source: Source | null) {
  async function portfolio(user: string, p: string) {
    return (await loadPortfolio(user, p)).summary;
  }
  async function loadPortfolio(user: string, p: string) {
    await own(pool, user, p);
    const documents = await source?.walletContracts(user, p);
    const current = documents?.overview ?? { companies: [], unassigned: [] };
    const manual = await pool.query(
      `SELECT id,theme, title, company, subject,policy_number AS number, starts_on::text AS "startsOn",ends_on::text AS "endsOn",premium,
   CASE WHEN ends_on<(now() AT TIME ZONE 'Europe/Zurich')::date THEN 'expired' WHEN starts_on>(now() AT TIME ZONE 'Europe/Zurich')::date THEN 'upcoming' WHEN starts_on IS NULL THEN 'unknown' ELSE 'active' END AS state
   FROM wallet_manual_policies WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text ORDER BY created_at,id LIMIT 201`,
      [user, pid(p)],
    );
    if (manual.rows.length > 200) fail(422);
    const policies: WalletPolicy[] = [];
    const safe = source
      ? await pool.query(
          `SELECT id FROM files WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text
   AND (profile_assignment IS NULL OR profile_assignment IN ('manual','matched','created')) AND deleted_at IS NULL AND state='ready' AND scan_version IS NOT NULL AND purpose IS NULL`,
          [user, pid(p)],
        )
      : { rows: [] };
    const ids = new Set(safe.rows.map((r) => r.id));
    for (const company of current.companies)
      for (const c of company.contracts) {
        if (
          (c.profileId ?? "self") !== p ||
          !ids.has(c.id) ||
          !c.documentIds.every((d: string) => ids.has(d))
        )
          continue;
        policies.push(
          nitroPolicy.parse({
            id: c.id,
            profileId: p,
            source: "document",
            documentIds: c.documentIds,
            theme: category(c.domain, c.title + " " + (c.insuredSubject ?? "")),
            title: c.title,
            subject: c.insuredSubject,
            company: companyNames[company.companyId] ?? company.companyId,
            number: c.policyNumber,
            startsOn: c.startsOn,
            endsOn: c.endsOn,
            state: c.state,
            premium: c.premium,
            annualMinor: recurring({ premium: c.premium }),
          }),
        );
      }
    for (const r of manual.rows)
      policies.push(
        nitroPolicy.parse({
          ...r,
          annualMinor: recurring({ premium: r.premium }),
          profileId: p,
          source: "manual",
          editTag: manualTag(r, p),
          documentIds: [],
        }),
      );
    const billedIds: string[] = [];
    const budget = totals(policies, billedIds);
    const summary = nitroPortfolio.parse({
      profileId: p,
      policies,
      documentsEnabled: !!source,
      totals: budget,
      billedIds,
      unassigned: current.unassigned.length,
    });
    return { summary, pages: documents?.pages };
  }
  async function transact(
    actor: Actor,
    key: string,
    input: unknown,
    run: (db: PoolClient) => Promise<WalletReceipt>,
  ): Promise<WalletReceipt> {
    if (!/^[A-Za-z0-9._:-]{8,160}$/.test(key)) fail(400);
    const fingerprint = createHash("sha256")
      .update(JSON.stringify([actor.admin, input]))
      .digest("hex");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        actor.userId + "|" + key,
      ]);
      const old = (
        await client.query(
          "SELECT fingerprint,target,revision FROM wallet_receipts WHERE actor=$1 AND key=$2",
          [actor.userId, key],
        )
      ).rows[0];
      if (old && old.fingerprint !== fingerprint) fail(409);
      const result: WalletReceipt = old
        ? { id: old.target, revision: old.revision }
        : await run(client);
      if (!old)
        await client.query(
          "INSERT INTO wallet_receipts(actor,key,fingerprint,target,revision) VALUES($1,$2,$3,$4,$5)",
          [actor.userId, key, fingerprint, result.id, result.revision],
        );
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  async function event(
    db: PoolClient,
    id: string,
    version: number,
    actor: Actor,
    action: string,
    message: string | null,
  ) {
    await db.query(
      "INSERT INTO wallet_case_events(case_id,version,actor,author,action,message) VALUES($1,$2,$3,$4,$5,$6)",
      [id, version, actor.userId, actor.admin ? "admin" : "wallet", action, message],
    );
    return { id, revision: version };
  }
  async function list(a: Actor, p: string | null, offset: number, status?: string) {
    if (!a.admin) {
      if (!p) fail(400);
      await own(pool, a.userId, p);
    }
    const rows = (
      await pool.query(
        header +
          ` WHERE ($1 OR (c.user_id=$2 AND c.managed_profile_id IS NOT DISTINCT FROM $3::text)) AND ($4::text IS NULL OR c.status=$4)
  ORDER BY c.updated_at DESC,c.id DESC LIMIT 31 OFFSET $5`,
        [a.admin, a.userId, p ? pid(p) : null, status ?? null, offset],
      )
    ).rows;
    const unreadCount = a.admin
      ? (await pending()).count
      : (
          await pool.query(
            "SELECT count(*)::int AS count FROM wallet_cases WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text AND revision>seen",
            [a.userId, p ? pid(p) : null],
          )
        ).rows[0].count;
    return nitroQueue.parse({
      unreadCount,
      items: rows.slice(0, 30).map(view),
      nextOffset: rows.length > 30 ? offset + 30 : null,
    });
  }
  async function read(a: Actor, id: string, p: string | null, beforeVersion?: number) {
    if (!a.admin && !p) fail(400);
    const r = (
      await pool.query(
        header +
          " WHERE c.id=$3 AND ($1 OR (c.user_id=$2 AND c.managed_profile_id IS NOT DISTINCT FROM $4::text))",
        [a.admin, a.userId, id, p ? pid(p) : null],
      )
    ).rows[0];
    if (!r) fail(404);
    if (
      r.documentId &&
      (!source || !(await validFile(pool, r.userId ?? a.userId, r.profileId, r.documentId)))
    )
      r.documentId = null;
    const rows = (
      await pool.query(
        "SELECT version,at,author,action,message FROM wallet_case_events WHERE case_id=$1 AND version<=$2 ORDER BY version DESC LIMIT 100",
        [id, beforeVersion ? Math.min(r.revision, beforeVersion - 1) : r.revision],
      )
    ).rows;
    return nitroThread.parse({
      ...view(r),
      events: rows.reverse().map((e) => ({ ...e, at: e.at.toISOString() })),
    });
  }
  async function pending() {
    return {
      count: Number(
        (await pool.query("SELECT count(*)::int AS count FROM wallet_cases WHERE status='open'"))
          .rows[0].count,
      ),
    };
  }
  async function facts(user: string, profile: string) {
    const {
      summary: { policies },
      pages,
    } = await loadPortfolio(user, profile);
    const { rows } = await pool.query<{ subject: string; revision: number; vals: unknown }>(
      'SELECT subject,revision,vals FROM (SELECT subject,revision,"values" AS vals FROM wallet_records WHERE user_id=$1 AND profile_key=$2 AND subject=ANY($3::text[])) AS records LIMIT 400',
      [user, profile, policies.map((c) => c.id)],
    );
    const saved = new Map(rows.map((row) => [row.subject, row]));
    const terms = policies.flatMap((policy) => {
      const row = saved.get(policy.id);
      // Even a deliberately empty manual correction takes precedence over OCR.
      if (!row) {
        const reading = policyReading(policy, pages?.get(policy.id));
        return reading ? [reading] : [];
      }
      const item = walletTermRow.parse({
        policyId: row.subject,
        revision: row.revision,
        terms: row.vals,
      });
      if (item.terms.documentId && !policy.documentIds.includes(item.terms.documentId)) return [];
      return [item];
    });
    return { policies, terms: terms.map(withCoverageValues) };
  }
  async function store(
    a: Actor,
    key: string,
    user: string,
    profile: string,
    subject: string,
    revision: number,
    values: unknown,
  ) {
    return transact(a, key, ["record", user, profile, subject, revision, values], async (db) => {
      await own(db, user, profile);
      const args = [user, profile, subject, JSON.stringify(values), a.userId];
      const next =
        revision === 0
          ? await db.query(
              `INSERT INTO wallet_records (id,user_id,managed_profile_id,profile_key,subject,revision,"values",updated_by) VALUES($6,$1,nullif($2,'self'),$2,$3,1,$4,$5) ON CONFLICT DO NOTHING RETURNING id,revision`,
              [...args, randomUUID()],
            )
          : await db.query(
              `UPDATE wallet_records SET "values"=$4,updated_by=$5,revision=revision+1,updated_at=clock_timestamp() WHERE user_id=$1 AND profile_key=$2 AND subject=$3 AND revision=$6 RETURNING id,revision`,
              [...args, revision],
            );
      if (!next.rowCount) fail(409);
      return next.rows[0];
    });
  }
  async function preferences(user: string, p: string) {
    await own(pool, user, p);
    const row = (
      await pool.query(
        'SELECT revision,"values" FROM wallet_records WHERE user_id=$1 AND profile_key=$2 AND subject=$3',
        [user, p, "settings"],
      )
    ).rows[0];
    return walletPreferences.parse({
      profileId: p,
      revision: row?.revision ?? 0,
      values: row?.values ?? {},
    });
  }
  return {
    preferences,
    async analysis(user: string, p: string) {
      const { policies, terms } = await facts(user, p);
      const pref = await preferences(user, p);
      const today = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Europe/Zurich",
      });
      const forecast = project(policies, terms, pref, today);
      return walletAnalysis.parse({
        terms: terms.map(withPillarBenefits),
        forecast,
        preferences: pref,
      });
    },
    savePreferences(a: Actor, key: string, v: WalletPreferences) {
      if (a.admin) fail(403);
      const today = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Europe/Zurich",
      });
      if (v.values.drivingSince && v.values.drivingSince > today) fail(422);
      return store(a, key, a.userId, v.profileId, "settings", v.revision, v.values);
    },
    async adminFacts(a: Actor, user: string, p: string) {
      if (!a.admin) fail(403);
      return walletAdminTerms.parse(
        await facts(user, p).then((result) => ({
          ...result,
          policies: result.policies.map(({ id, title, company, theme, documentIds }) => ({
            id,
            title,
            company,
            theme,
            documentIds,
          })),
        })),
      );
    },
    async saveTerms(a: Actor, key: string, v: WalletEditTerms) {
      if (!a.admin) fail(403);
      const { policies } = await portfolio(v.userId, v.profileId);
      const policy = policies.find((c) => c.id === v.policyId);
      if (!policy || (v.terms.documentId && !policy.documentIds.includes(v.terms.documentId)))
        fail(404);
      if (
        v.terms.pillar &&
        (policy.theme !== "prevoyance" ||
          v.terms.pillar.asOf >
            new Date().toLocaleDateString("sv-SE", {
              timeZone: "Europe/Zurich",
            }))
      )
        fail(422);
      return store(a, key, v.userId, v.profileId, v.policyId, v.revision, v.terms);
    },
    pending,
    portfolio,
    list,
    read,
    updateManual(a: Actor, key: string, input: WalletPolicyChange) {
      if (a.admin) fail(403);
      const { policy: v, id, expected } = input;
      return transact(a, key, ["manual-edit", input], async (db) => {
        await own(db, a.userId, v.profileId);
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,1))", [
          a.userId + "|" + v.profileId,
        ]);
        const params = [a.userId, pid(v.profileId), id];
        const current = (
          await db.query(
            `SELECT theme,title,company,subject,policy_number AS number,starts_on::text AS "startsOn",ends_on::text AS "endsOn",premium
          FROM wallet_manual_policies WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text AND id=$3 FOR UPDATE`,
            params,
          )
        ).rows[0];
        if (!current) fail(404);
        if (current.theme !== v.theme || manualTag(current, v.profileId) !== expected) fail(409);
        if (
          v.number &&
          (
            await db.query(
              "SELECT 1 FROM wallet_manual_policies WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text AND id<>$3 AND lower(company)=lower($4) AND lower(policy_number)=lower($5)",
              [...params, v.company, v.number],
            )
          ).rowCount
        )
          fail(409);
        if (
          (current.company !== v.company ||
            current.number !== v.number ||
            current.subject !== v.subject) &&
          (
            await db.query(
              "SELECT 1 FROM wallet_records WHERE user_id=$1 AND profile_key=$2 AND subject=$3",
              [a.userId, v.profileId, id],
            )
          ).rowCount
        )
          fail(409);
        await db.query(
          `UPDATE wallet_manual_policies SET title=$4,company=$5,subject=$6,policy_number=$7,starts_on=$8,ends_on=$9,premium=$10
          WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text AND id=$3`,
          [...params, v.title, v.company, v.subject, v.number, v.startsOn, v.endsOn, v.premium],
        );
        return { id, revision: 1 };
      });
    },
    manual(a: Actor, key: string, v: WalletPolicyInput) {
      if (a.admin) fail(403);
      return transact(a, key, ["manual", v], async (db) => {
        await own(db, a.userId, v.profileId);
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,1))", [
          a.userId + "|" + v.profileId,
        ]);
        const count = await db.query(
          "SELECT count(*)::int AS n FROM wallet_manual_policies WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text",
          [a.userId, pid(v.profileId)],
        );
        if (count.rows[0].n >= 200) fail(422);
        if (v.number) {
          const known = await db.query(
            `SELECT 1 FROM wallet_manual_policies WHERE user_id=$1 AND managed_profile_id IS NOT DISTINCT FROM $2::text AND lower(company)=lower($3) AND lower(policy_number)=lower($4)`,
            [a.userId, pid(v.profileId), v.company, v.number],
          );
          if (known.rowCount) fail(409);
        }
        const id = randomUUID();
        await db.query(
          `INSERT INTO wallet_manual_policies(id,user_id,managed_profile_id,theme,title,company,subject,policy_number,starts_on,ends_on,premium) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            id,
            a.userId,
            pid(v.profileId),
            v.theme,
            v.title,
            v.company,
            v.subject,
            v.number,
            v.startsOn,
            v.endsOn,
            v.premium,
          ],
        );
        return { id, revision: 1 };
      });
    },
    async start(a: Actor, key: string, v: WalletRequest) {
      if (a.admin) fail(403);
      if (
        v.occurredOn &&
        v.occurredOn > new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" })
      )
        fail(422);
      if (
        v.policyId &&
        !(await portfolio(a.userId, v.profileId)).policies.some((c) => c.id === v.policyId)
      )
        fail(404);
      return transact(a, key, ["start", v], async (db) => {
        await own(db, a.userId, v.profileId);
        if (
          v.documentId &&
          (!source || !(await validFile(db, a.userId, v.profileId, v.documentId)))
        )
          fail(404);
        if (
          v.policyId?.startsWith("doc_") &&
          !(await validFile(db, a.userId, v.profileId, v.policyId))
        )
          fail(404);
        const id = randomUUID();
        await db.query(
          `INSERT INTO wallet_cases(id,user_id,managed_profile_id,kind,subject,policy_id,document_id,occurred_on,status,revision,seen) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'open',1,1)`,
          [
            id,
            a.userId,
            pid(v.profileId),
            v.kind,
            v.subject,
            v.policyId,
            v.documentId,
            v.occurredOn,
          ],
        );
        return event(db, id, 1, a, "create", v.message);
      });
    },
    change(a: Actor, key: string, v: WalletCommand | WalletReply) {
      if (a.admin !== "action" in v) fail(403);
      return transact(a, key, ["change", v], async (db) => {
        const command = "action" in v ? v.action : "reply";
        const r = (
          await db.query<Head>(
            "SELECT * FROM wallet_cases WHERE id=$1 AND ($2 OR (user_id=$3 AND managed_profile_id IS NOT DISTINCT FROM $4::text)) FOR UPDATE",
            [v.id, a.admin, a.userId, "profileId" in v ? pid(v.profileId) : null],
          )
        ).rows[0];
        if (!r) fail(404);
        if (v.revision !== r.revision || (r.status === "resolved") !== (command === "reopen"))
          fail(409);
        if (
          a.admin &&
          r.assigned &&
          r.assigned !== a.userId &&
          command !== "assign" &&
          command !== "reopen"
        )
          fail(409);
        const status =
          command === "resolve"
            ? "resolved"
            : command === "reply"
              ? a.admin
                ? "waiting"
                : "open"
              : "assigned";
        const rev = r.revision + 1;
        await db.query(
          `UPDATE wallet_cases SET revision=$2,updated_at=clock_timestamp(),assigned=$3,status=$4,seen=CASE WHEN $5 THEN seen ELSE $2 END WHERE id=$1`,
          [v.id, rev, a.admin ? a.userId : r.assigned, status, a.admin],
        );
        return event(db, v.id, rev, a, command, "message" in v ? v.message : null);
      });
    },
    async ack(a: Actor, v: Pick<WalletReply, "id" | "revision" | "profileId">) {
      if (a.admin) fail(403);
      const r = await pool.query(
        "UPDATE wallet_cases SET seen=greatest(seen,$1) WHERE id=$2 AND user_id=$3 AND managed_profile_id IS NOT DISTINCT FROM $4::text AND revision>=$1 RETURNING id,revision",
        [v.revision, v.id, a.userId, pid(v.profileId)],
      );
      if (!r.rows.length) fail(404);
      return { id: v.id, revision: v.revision };
    },
  };
}
