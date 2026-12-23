import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { IdentityMe } from "@coverview/api-client";
import { walletEditTerms, type WalletTermRow, type WalletTerms } from "@coverview/contracts";
import { api } from "../../api";

type Props = { identity: IdentityMe; userId: string; profileId: string };
const field = "mt-1 block w-full border border-border rounded-lg px-3 py-2 bg-background text-sm";
const button = "rounded-full border px-4 py-2 text-sm disabled:opacity-60";
export function WalletTermsEditor(props: Props) {
  const { identity, userId, profileId } = props;
  const [opened, open] = useState(false),
    [id, select] = useState("");
  const query = useQuery({
    queryKey: [
      "private",
      identity.user.id,
      identity.session.id,
      "admin-wallet-terms",
      userId,
      profileId,
    ],
    enabled: opened,
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
    queryFn: ({ signal }) => api.adminWalletTerms({ userId, profileId }, { signal }),
  });
  const policy = query.data?.policies.find((p) => p.id === id) ?? query.data?.policies[0];
  const stored = query.data?.terms.find((t) => t.policyId === policy?.id);
  const [status, say] = useState("");
  const [busy, wait] = useState(false);
  return (
    <div className="my-4 space-y-4 rounded-2xl border p-4">
      <button
        type="button"
        aria-expanded={opened}
        disabled={busy}
        className="text-sm font-medium"
        onClick={() => open(!opened)}
      >
        Wallet · Garanties et prévoyance {opened ? "−" : "+"}
      </button>
      {opened &&
        (query.isError ? (
          <button className={button} onClick={() => void query.refetch()}>
            Réessayer
          </button>
        ) : query.isPending ? (
          <p>Chargement…</p>
        ) : !policy ? (
          <p>Aucun contrat pour ce profil.</p>
        ) : (
          <>
            <select
              className={field}
              aria-label="Contrat"
              value={policy.id}
              disabled={busy}
              onChange={(e) => {
                select(e.target.value);
                say("");
              }}
            >
              {query.data.policies.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.company} · {c.title}
                </option>
              ))}
            </select>
            <Edit
              {...props}
              policy={policy}
              key={policy.id + "-" + stored?.revision}
              row={stored}
              wait={wait}
              busy={busy}
              say={say}
              reload={async () => {
                await query.refetch();
              }}
            />
            <p role="status" className="text-sm">
              {status}
            </p>
          </>
        ))}
    </div>
  );
}
function Edit({
  policy,
  row,
  identity,
  userId,
  profileId,
  busy,
  wait,
  say,
  reload,
}: Props & {
  policy: { id: string; theme: string; documentIds: string[] };
  row: WalletTermRow | undefined;
  busy: boolean;
  wait: (v: boolean) => void;
  say: (s: string) => void;
  reload: () => Promise<void>;
}) {
  const terms = row?.terms,
    p = terms?.pillar;
  const [kind, setKind] = useState<string>(p?.kind ?? "");
  const [clauses, change] = useState<WalletTerms["clauses"]>(terms?.clauses ?? []);
  const operation = useRef({ input: "", id: "" }),
    locked = useRef(false);
  function decimal(n: number | null | undefined) {
    return n == null ? "" : String(n / 100);
  }
  function amount(name: string, title: string, value: number | null | undefined, required = false) {
    return (
      <label>
        {title}
        <input
          type="number"
          min={0}
          step=".01"
          required={required}
          name={name}
          defaultValue={decimal(value)}
          className={field}
        />
      </label>
    );
  }
  async function save(form: HTMLFormElement) {
    if (locked.current) return;
    const data = new FormData(form);
    const val = (k: string) => String(data.get(k) ?? "").trim();
    const cents = (s: string | undefined) =>
      s?.trim() ? Math.round(Number(s.trim().replace(",", ".")) * 100) : null;
    try {
      const series = val("series")
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const cols = line.split(";");
          if (cols.length !== 4) throw Error("series");
          return {
            year: Number(cols[0]),
            paidMinor: cents(cols[1]),
            valueMinor: cents(cols[2]),
            returnBps: cents(cols[3]),
          };
        });
      const input = walletEditTerms.parse({
        profileId,
        userId,
        policyId: policy.id,
        revision: row?.revision ?? 0,
        terms: {
          source: val("source"),
          assistance: val("phone") || null,
          documentId: val("doc") || null,
          clauses,
          pillar: kind
            ? {
                kind,
                asOf: val("date"),
                capitalMinor: cents(val("capital")),
                totalPaidMinor: cents(val("paid")),
                monthlyMinor: cents(val("monthly")),
                annualFeeBps: cents(val("fee")),
                alternatives: val("comparisons")
                  .split(/\r?\n/)
                  .filter((x) => !!x.trim())
                  .map((line) => {
                    const [name, source, starting, net, fee, ...returns] = line.split(";");
                    const annual = returns.map((pair) => {
                      const [year, rate] = pair.split("=");
                      return { year: Number(year), bps: cents(rate) };
                    });
                    return {
                      name,
                      source,
                      startingMinor: cents(starting),
                      monthlyNetMinor: cents(net),
                      feeBps: cents(fee),
                      annual,
                    };
                  }),
                waiverMinor: cents(val("waiver")),
                disabilityMinor: cents(val("disability")),
                deathMinor: cents(val("death")),
                maturityYear: val("maturity") ? Number(val("maturity")) : null,
                series,
              }
            : null,
        },
      });
      const str = JSON.stringify(input);
      if (str !== operation.current.input)
        operation.current = { input: str, id: crypto.randomUUID() };
      locked.current = true;
      wait(true);
      say("Enregistrement…");
      await api.adminWalletSaveTerms(input, {
        csrfToken: identity.csrfToken,
        idempotencyKey: operation.current.id,
      });
      await reload();
      say("Publié dans Wallet.");
    } catch (e) {
      say(
        (e as { status?: number }).status === 409
          ? "Version modifiée. Rechargez le dossier avant de republier."
          : "Vérifiez les champs, la source et les années dans l’ordre croissant.",
      );
    } finally {
      locked.current = false;
      wait(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(e.currentTarget);
      }}
    >
      <fieldset disabled={busy} className="grid gap-4 text-sm">
        <p>
          Ces informations sont visibles par le client. Vérifiez la source et la version des
          conditions.
        </p>
        <label>
          Source et édition
          <input
            className={field}
            required
            name="source"
            maxLength={200}
            defaultValue={terms?.source}
          />
        </label>
        <label>
          Pièce de référence
          <select name="doc" defaultValue={terms?.documentId ?? ""} className={field}>
            <option value="">Source externe</option>
            {policy.documentIds.map((d, i) => (
              <option key={d} value={d}>
                Document {i + 1} · {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Assistance de la compagnie
          <input className={field} type="tel" name="phone" defaultValue={terms?.assistance ?? ""} />
        </label>
        {clauses.map((c, i) => {
          const patch = (next: Partial<typeof c>) =>
            change(clauses.map((clause, j) => (i === j ? { ...clause, ...next } : clause)));
          return (
            <fieldset key={i} className="grid gap-2 rounded-lg border p-3">
              <select
                className={field}
                aria-label="Statut"
                value={c.kind}
                onChange={(e) => patch({ kind: e.target.value as typeof c.kind })}
              >
                {Object.entries({
                  included: "Couvert",
                  excluded: "Exclusion",
                  conditional: "Sous conditions",
                  missing: "Lacune",
                }).map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
              <label>
                Risque
                <input
                  required
                  value={c.risk}
                  onChange={(e) => patch({ risk: e.target.value })}
                  className={field}
                />
              </label>
              <label>
                Étendue, limites et franchise
                <textarea
                  className={field}
                  required
                  value={c.detail}
                  onChange={(e) => patch({ detail: e.target.value })}
                />
              </label>
              <label>
                Page
                <input
                  className={field}
                  type="number"
                  min={1}
                  value={c.page ?? ""}
                  onChange={(e) => patch({ page: Number(e.target.value) || null })}
                />
              </label>
              <button
                type="button"
                className={button}
                onClick={() => change(clauses.filter((_, j) => j !== i))}
              >
                Retirer ce point
              </button>
            </fieldset>
          );
        })}
        <button
          type="button"
          className={button}
          disabled={clauses.length >= 60}
          onClick={() =>
            change([...clauses, { kind: "included", risk: "", detail: "", page: null }])
          }
        >
          Ajouter une garantie ou une exclusion
        </button>
        {policy.theme === "prevoyance" && (
          <label>
            Solution en CHF
            <select className={field} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">Sans simulation</option>
              <option value="3a">3a</option>
              <option value="3b">3b</option>
            </select>
          </label>
        )}
        {kind && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                Date du relevé
                <input className={field} name="date" type="date" required defaultValue={p?.asOf} />
              </label>
              <label>
                Année d’échéance
                <input
                  name="maturity"
                  className={field}
                  type="number"
                  defaultValue={p?.maturityYear ?? ""}
                />
              </label>
              {amount("capital", "Valeur des fonds (CHF)", p?.capitalMinor, true)}
              {amount("paid", "Cumul versé (CHF)", p?.totalPaidMinor, true)}
              {amount("monthly", "Versement mensuel (CHF)", p?.monthlyMinor, true)}
              {amount("fee", "Réduction du rendement (% / an)", p?.annualFeeBps, true)}
              {amount("waiver", "Libération des primes (CHF / mois)", p?.waiverMinor)}
              {amount("disability", "Rente (CHF / mois)", p?.disabilityMinor)}
              {amount("death", "Capital décès (CHF / mois)", p?.deathMinor)}
            </div>
            <label>
              Historique annuel · une ligne par année, séparateur point-virgule
              <textarea
                name="series"
                rows={8}
                className={field}
                defaultValue={p?.series
                  .map((r) =>
                    [
                      r.year,
                      decimal(r.paidMinor),
                      decimal(r.valueMinor),
                      decimal(r.returnBps),
                    ].join(";"),
                  )
                  .join("\n")}
              />
            </label>
            <small>
              Année, cumul versé en CHF, valeur en CHF, rendement brut en %. Laisser les données
              personnelles vides avant la souscription. Trois années complètes communes au minimum
              pour les scénarios.
            </small>
            <label>
              Produits à comparer · facultatif
              <textarea
                name="comparisons"
                className={field}
                rows={4}
                defaultValue={p?.alternatives
                  ?.map((a) =>
                    [
                      a.name,
                      a.source,
                      decimal(a.startingMinor),
                      decimal(a.monthlyNetMinor),
                      decimal(a.feeBps),
                      ...a.annual.map((r) => r.year + "=" + decimal(r.bps)),
                    ].join(";"),
                  )
                  .join("\n")}
              />
            </label>
            <small>
              Une ligne par produit. Séparer par un point-virgule le nom, la source, le capital net
              transférable, le versement net mensuel à budget égal, les frais annuels en % et chaque
              rendement brut au format année=%. Garder les mêmes années et la même échéance.
              Vérifier l’éligibilité et les garanties avant publication.
            </small>
          </>
        )}
        <button className="rounded-full bg-foreground px-4 py-2 text-background" disabled={busy}>
          Publier dans Wallet
        </button>
      </fieldset>
    </form>
  );
}
