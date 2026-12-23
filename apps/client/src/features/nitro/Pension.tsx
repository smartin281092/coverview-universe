import { useState } from "react";
import type { IdentityMe } from "@coverview/api-client";
import type { WalletAnalysis, WalletPillar, WalletForecast } from "@coverview/contracts";
import { api } from "../../api";
import { I, Row, money, type Item } from "./components";

const cash = (n: number) => money(n, "CHF");
const percent = (v: number) =>
  new Intl.NumberFormat("fr-CH", { maximumFractionDigits: 2 }).format(v) + " %";
const modes = {
  median: "Médian",
  low: "Prudent",
  high: "Favorable",
  historical: "Historique",
};
const colors = ["#12100f", "#a58c70", "#6185a1", "#ba6a4b", "#60826a", "#a990ba"];
type Series = WalletForecast["solutions"][number]["projected"]["median"];
function Graph({
  p,
  year,
  start,
  line,
  tab,
}: {
  p: WalletPillar;
  year: number;
  start: number;
  line: Series;
  tab: number;
}) {
  const [focus, set] = useState<number | null>(null);
  const min = Math.min(start, year - 10),
    max = tab === 0 ? (line.at(-1)?.year ?? year) : year;
  const rows = [
    ...p.series.filter((r) => r.year >= min && r.year < year),
    {
      year,
      paidMinor: p.totalPaidMinor,
      valueMinor: p.capitalMinor,
      returnBps: null,
    },
    ...(tab === 0 ? line.slice(1).map((r) => ({ ...r, returnBps: null })) : []),
  ];
  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.paidMinor ?? 0, r.valueMinor ?? 0]));
  const maxRate = Math.max(100, ...rows.map((r) => Math.abs(r.returnBps ?? 0)));
  const x = (t: number) => 14 + ((t - min) / (max - min)) * 302;
  const y = (v: number) => (tab === 1 ? 67 - (v / maxRate) * 54 : 126 - (v / maxVal) * 110);
  function path(field: "paidMinor" | "valueMinor", projected: boolean) {
    let prev = -1;
    return rows
      .filter(
        (r) => r.year >= start && (projected ? r.year >= year : r.year <= year) && r[field] != null,
      )
      .map((r) => {
        const letter = prev === r.year - 1 ? "L" : "M";
        prev = r.year;
        return letter + x(r.year) + " " + y(r[field]!);
      })
      .join(" ");
  }
  const active = rows.find((r) => r.year === focus);
  return (
    <div className="p3-plot">
      <svg
        aria-label="Évolution annuelle"
        role="img"
        viewBox="0 0 330 151"
        style={{ width: "100%", height: "100%" }}
        onPointerLeave={() => set(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          set(
            min +
              Math.round(
                Math.max(0, Math.min(1, (((e.clientX - b.left) / b.width) * 330 - 14) / 302)) *
                  (max - min),
              ),
          );
        }}
      >
        <rect x={14} y={6} width={Math.max(0, x(start) - 14)} height={120} fill="#f3f2f0" />
        {[12, 40, 68, 97, 126].map((h) => (
          <path key={h} d={"M14 " + h + "H316"} stroke="#eae7e4" strokeDasharray="3 4" />
        ))}
        {tab === 1 ? (
          rows.map(
            (r) =>
              r.returnBps !== null && (
                <rect
                  key={r.year}
                  x={x(r.year) - 4}
                  y={Math.min(y(r.returnBps), 67)}
                  width={8}
                  height={Math.abs(y(r.returnBps) - 67)}
                  rx={2}
                  fill={r.year < start ? "#c8c3bf" : r.returnBps < 0 ? "#b63c2a" : "#117353"}
                />
              ),
          )
        ) : (
          <>
            {(["paidMinor", "valueMinor"] as const).map((field) => (
              <g
                key={field}
                stroke={field === "paidMinor" ? "#ae9679" : "#171513"}
                fill="none"
                strokeWidth={2.1}
              >
                <path d={path(field, false)} />
                <path d={path(field, true)} strokeDasharray="5 4" />
                <circle
                  r={2.8}
                  cx={x(year)}
                  cy={y(field === "paidMinor" ? p.totalPaidMinor : p.capitalMinor)}
                  fill="white"
                />
              </g>
            ))}
          </>
        )}
        {[...new Set([min, year, max])].map((k) => (
          <text key={k} x={x(k)} y={145} textAnchor="middle" fontSize={10} fill="#82766c">
            {k}
          </text>
        ))}
        {active && <path d={"M" + x(active.year) + " 6V126"} stroke="#8b817a" />}
      </svg>
      {active && (
        <small className="cv-tooltip">
          {active.year} ·{" "}
          {tab === 1
            ? active.returnBps == null
              ? "—"
              : percent(active.returnBps / 100)
            : active.year < start || active.valueMinor == null
              ? "—"
              : cash(active.valueMinor)}
        </small>
      )}
    </div>
  );
}
export function Pension({
  data,
  c,
  items,
  me,
  refresh,
  ask,
}: {
  data: WalletAnalysis;
  c: Item;
  items: Item[];
  me: IdentityMe;
  refresh: () => Promise<unknown>;
  ask: (message: string) => void;
}) {
  const { preferences: pref, forecast: f } = data;
  const p = data.terms.find((t) => t.policyId === c.id)?.terms.pillar;
  const sol = f.solutions.find((t) => t.policyId === c.id);
  const [mode, choose] = useState<keyof typeof modes>("median"),
    [tab, switchTab] = useState(0);
  const [edit, editGoal] = useState(!pref.values.goalYear || !pref.values.goalMinor),
    [more, toggle] = useState(false);
  const [err, setError] = useState(""),
    [busy, wait] = useState(false);
  async function save(patch: Partial<typeof pref.values>) {
    if (busy) return;
    wait(true);
    setError("");
    try {
      await api.walletSavePreferences(
        { ...pref, values: { ...pref.values, ...patch } },
        { csrfToken: me.csrfToken, idempotencyKey: crypto.randomUUID() },
      );
      await refresh();
      editGoal(false);
    } catch {
      setError("Objectif non enregistré. Vérifiez les données et réessayez.");
      await refresh();
    } finally {
      wait(false);
    }
  }
  const missing = () => ask("Pouvez-vous compléter mes relevés et mon historique de prévoyance ?");
  const line = sol?.projected[mode] ?? [];
  const ratio = f.targetMinor ? f.medianMinor / f.targetMinor : 0;
  const can = f.probability != null && f.probability >= 0.5;
  return (
    <section className="p3-main">
      {p && (
        <div className="p3-figure">
          <div className="spread p3-charthead">
            <div>
              <span className="p3-kicker">
                {tab === 1
                  ? "Performance · 10 ans"
                  : line.length && tab === 0
                    ? "Contrat en " + f.year
                    : "Valeur du contrat"}
              </span>
              <h3>
                {tab === 1
                  ? sol?.annualBps == null
                    ? "À compléter"
                    : percent(sol.annualBps / 100)
                  : cash(tab === 0 ? (line.at(-1)?.valueMinor ?? p.capitalMinor) : p.capitalMinor)}
              </h3>
            </div>
            {tab === 0 && (
              <label className="p-choice p3-solution p3-scenario cv-pill">
                <span className="paint" />
                {modes[mode]}
                <I n="down" s={14} />
                <select
                  aria-label="Scénario de projection"
                  value={mode}
                  onChange={(e) => choose(e.target.value as keyof typeof modes)}
                >
                  {Object.entries(modes).map(([v, name]) => (
                    <option key={v} value={v}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="p3-legend">
            <span>
              <i />
              Fonds {cash(p.capitalMinor)}
            </span>
            <span>
              <i className="p3-beige" />
              Versé {cash(p.totalPaidMinor)}
            </span>
          </div>
          <Graph
            p={p}
            year={Number(p.asOf.slice(0, 4))}
            start={Number(c.startsOn?.slice(0, 4) ?? p.asOf.slice(0, 4))}
            line={line}
            tab={tab}
          />
          <div className="p3-switch">
            {["Projection", "Performance", "10 ans"].map((v, i) => (
              <button
                className={tab === i ? "on" : ""}
                aria-pressed={tab === i}
                key={v}
                onClick={() => switchTab(i)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}
      <section className={"p3-goal " + (can ? "onplan" : "offplan")}>
        <div className="spread p3-ghead">
          <div className="p3-yearline">
            Objectif global{" "}
            <button onClick={() => editGoal(!edit)} className="p3-year">
              {pref.values.goalYear ?? "Année"} <I n="edit" s={12} />
            </button>
          </div>
          <button
            disabled={busy}
            className="p3-toggle"
            aria-pressed={pref.values.inflation}
            onClick={() => void save({ inflation: !pref.values.inflation })}
          >
            Inflation 4 % <span />
          </button>
        </div>
        {edit ? (
          <form
            className="cv-fields"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              void save({
                goalYear: Number(fd.get("year")),
                goalMinor: Math.round(Number(fd.get("target")) * 100),
              });
            }}
          >
            <label>
              Objectif en CHF d’aujourd’hui
              <input
                type="number"
                defaultValue={pref.values.goalMinor ? pref.values.goalMinor / 100 : ""}
                name="target"
                min={1}
                required
              />
            </label>
            <label>
              Année de retraite
              <input
                type="number"
                name="year"
                defaultValue={pref.values.goalYear}
                min={f.asOfYear}
                max={f.asOfYear + 80}
                required
              />
            </label>
            <button className="primary" disabled={busy}>
              Enregistrer
            </button>
          </form>
        ) : (
          <>
            <div className="spread p3-gamount">
              <button className="p3-target" onClick={() => editGoal(true)}>
                <strong>{f.targetMinor ? cash(f.targetMinor) : "À préciser"}</strong>
              </button>
              {pref.values.inflation && (
                <small>{cash(pref.values.goalMinor ?? 0)} aujourd’hui</small>
              )}
            </div>
            {!!f.solutions.length && (
              <div className="p3-split">
                <span className="spread p3-aggregate">
                  <b>{cash(f.medianMinor)} projetés</b>
                  <span>{percent(ratio * 100)}</span>
                </span>
                <span className="p3-stripe">
                  {f.solutions.map((s, i) => (
                    <i
                      key={s.policyId}
                      style={{
                        width:
                          (s.contributionMinor / Math.max(f.targetMinor ?? 0, f.medianMinor, 1)) *
                            100 +
                          "%",
                        background: colors[i % colors.length],
                      }}
                    />
                  ))}
                </span>
                <span className="p3-shares">
                  {f.solutions.map((s, i) => (
                    <span key={s.policyId} className="p3-share">
                      <span>
                        <i style={{ background: colors[i % colors.length] }} />
                        {items.find((item) => item.id === s.policyId)?.title}
                      </span>
                      <b>{cash(s.contributionMinor)}</b>
                    </span>
                  ))}
                </span>
              </div>
            )}
            {f.probability != null && (
              <>
                <p style={{ color: can ? "#117353" : "#b63c2a", fontSize: 13 }}>
                  {percent(f.probability * 100)} de chances d’atteindre l’objectif
                </p>
                {!can && (
                  <button className="outline" onClick={() => toggle(!more)}>
                    Voir les options
                  </button>
                )}
                {more && !can && (
                  <>
                    {f.extraMinor != null && (
                      <Row
                        icon="plus"
                        title={"Simuler + " + cash(f.extraMinor) + " / mois"}
                        sub="Montant indicatif à répartir entre vos solutions"
                        run={() =>
                          ask(
                            "Étudier une hausse de " +
                              cash(f.extraMinor ?? 0) +
                              " par mois pour mon objectif.",
                          )
                        }
                      />
                    )}
                    <Row
                      icon="compare"
                      title="Comparer les produits"
                      sub="Demander une analyse au conseiller"
                      run={() =>
                        ask("Quels produits peuvent atteindre mon objectif en " + f.year + " ?")
                      }
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
        {err && <p role="alert">{err}</p>}
      </section>
      {(!p || (!sol && pref.values.goalYear) || f.missing.length > 0) && (
        <Row
          icon="file"
          title="Données à compléter"
          sub="Relevé, historique ou date de début"
          run={missing}
        />
      )}
      {p && (
        <>
          {sol && (
            <div className="p3-estimates">
              {(["historical", "median"] as const).map((k) => (
                <div key={k}>
                  <small>{k === "historical" ? "Historique" : "Monte-Carlo · médiane"}</small>
                  <b>{cash(sol.projected[k].at(-1)!.valueMinor)}</b>
                </div>
              ))}
            </div>
          )}
          <div className="p3-facts">
            {[
              ["Date de début", c.startsOn ?? "À compléter"],
              ["Versement mensuel", cash(p.monthlyMinor)],
              ["Valeur des fonds", cash(p.capitalMinor)],
              [
                "Performance annualisée · 10 ans",
                sol?.annualBps == null ? "Indisponible" : percent(sol.annualBps / 100),
              ],
            ].map(([k, v]) => (
              <div className="kv" key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <section className="p3-fees">
            <h3>Frais et garanties</h3>
            <div className="kv">
              <span>Réduction du rendement</span>
              <b>{p.annualFeeBps / 100} pt/an</b>
            </div>
            {(
              [
                ["Libération des primes", p.waiverMinor],
                ["Rente d’invalidité", p.disabilityMinor],
                ["Capital décès", p.deathMinor],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="kv">
                <span>{k}</span>
                {v == null ? (
                  <button
                    className="p3-ghost"
                    onClick={() => ask("Étudier l’ajout de la garantie « " + k + " ».")}
                  >
                    Ajouter
                  </button>
                ) : (
                  <b>{cash(v)}/mois</b>
                )}
              </div>
            ))}
          </section>
          <details className="cv-note">
            <summary>Hypothèses · projections non garanties</summary>
            <p>
              Relevé au {p.asOf}. {f.samples} trajectoires à partir des années complètes communes.
              Rendements bruts diminués des frais, coûts de risque déduits des versements,
              capitalisation annuelle, cotisations en fin d’année. Les trois scénarios correspondent
              aux percentiles 10, 50 et 90. Le scénario historique prolonge le taux composé. La
              barre reprend un même scénario médian pour tous vos 3a et 3b. L’inflation de 4 % est
              une hypothèse modifiable. Montants avant impôts, hors retraits et plafonds.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
