import { useState, useRef } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import type { IdentityMe } from "@coverview/api-client";
import type {
  ManagedProfile,
  ProfileSection,
  ProfileSectionName,
  WalletPreferences,
} from "@coverview/contracts";
import { api } from "../../api";
import { Avatar, I } from "./components";
type Field = [string, string, string?];
type Group = [string, string, Field[]];
type Props = {
  p: ManagedProfile;
  identity: IdentityMe;
  back: () => void;
  ready: () => void;
  signing?: boolean;
};
const person: Field[] = [
  ["firstName", "Prénom"],
  ["lastName", "Nom"],
  ["birthDate", "Date de naissance", "date"],
  ["birthPlace", "Lieu de naissance"],
  ["nationality", "Nationalité"],
  ["avsNumber", "N° AVS"],
];
const company: Field[] = [
  ["companyName", "Raison sociale"],
  ["registrationNumber", "N° IDE"],
];
const contact: Field[] = [
  ["phone", "Téléphone", "tel"],
  ["contactEmail", "E-mail", "email"],
  ["street", "Rue et numéro"],
  ["postalCode", "NPA"],
  ["city", "Localité"],
  ["country", "Pays"],
];
const extra = new Set([
  "birthPlace",
  "residencePermit",
  "crossBorder",
  "frenchTaxId",
  "drivingSince",
  "licenceCountry",
  "licenceClass",
  "alerts",
]);
function groups(entity: boolean, signing: boolean): Group[] {
  const main: Group[] = [
    [
      entity ? "Entreprise" : "Identité",
      entity ? "Raison sociale, IDE" : "Naissance, nationalité, AVS",
      entity ? company : signing ? person.slice(0, 3) : person,
    ],
    ["Coordonnées", "Adresse, téléphone, e-mail", contact],
  ];
  if (signing) return main;
  if (!entity)
    main.push([
      "Situation",
      "Résidence, permis et travail",
      [
        ["occupation", "Profession"],
        ["residencePermit", "Permis de séjour"],
        ["crossBorder", "Frontalier français", "checkbox"],
        ["frenchTaxId", "N° fiscal français"],
      ],
    ]);
  main.push([
    "Finances",
    "Revenus, charges et capital",
    [
      ["annualIncomeMinor", "Revenus annuels", "money"],
      ["monthlyExpensesMinor", "Charges mensuelles", "money"],
      ["savingsMinor", "Épargne", "money"],
      ["debtsMinor", "Dettes", "money"],
      ["currency", "Devise", "currency"],
    ],
  ]);
  if (!entity)
    main.push(
      [
        "Santé",
        "Médecin, taille et poids",
        [
          ["primaryDoctorName", "Médecin de famille"],
          ["heightCm", "Taille (cm)", "number"],
          ["weightKg", "Poids (kg)", "number"],
        ],
      ],
      [
        "Permis de conduire",
        "Date, pays et catégorie",
        [
          ["drivingSince", "Date d’obtention du permis", "date"],
          ["licenceCountry", "Pays de délivrance"],
          ["licenceClass", "Catégories"],
        ],
      ],
    );
  main.push(["Préférences", "Wallet", [["alerts", "Rappels d’échéance", "checkbox"]]]);
  return main;
}
export function ProfileEditor(props: Props) {
  const { p, identity, signing } = props;
  const keys = ["private", identity.user.id, identity.session.id, "nitro", p.id, "editor"];
  const sections: ProfileSectionName[] = signing
    ? ["general"]
    : p.kind === "person"
      ? ["general", "finances", "health"]
      : ["general", "finances"];
  const queries = useQueries({
    queries: sections.map((s) => ({
      queryKey: [...keys, s],
      retry: false,
      gcTime: 0,
      refetchOnWindowFocus: false,
      queryFn: ({ signal }: { signal: AbortSignal }) => api.profileSection(p.id, s, { signal }),
    })),
  });
  const pref = useQuery({
    queryKey: [...keys, "prefs"],
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => api.walletPreferences({ profileId: p.id }, { signal }),
  });
  if (queries.some((q) => q.isError) || pref.isError)
    return (
      <div className="content">
        <p>Profil indisponible</p>
        <button className="outline" onClick={props.back}>
          Retour
        </button>
      </div>
    );
  if (!pref.data || queries.some((q) => !q.data)) return <p role="status">Chargement…</p>;
  return <Editor {...props} sections={queries.map((q) => q.data!)} prefs={pref.data} />;
}
function Editor({
  p,
  identity,
  back,
  ready,
  signing = false,
  sections,
  prefs,
}: Props & { sections: ProfileSection[]; prefs: WalletPreferences }) {
  const cache = useQueryClient();
  const [src] = useState(() => structuredClone({ sections, prefs }));
  const [fields] = useState(() => groups(p.kind === "legal_entity", signing));
  const [expanded, expand] = useState<number[]>([0]),
    [step, next] = useState(0);
  const [busy, wait] = useState(false),
    [err, error] = useState("");
  const [initial] = useState(
    () =>
      Object.assign({}, ...src.sections.map((s) => s.values), src.prefs.values) as Record<
        string,
        string | boolean | number
      >,
  );
  const [values, change] = useState({ ...initial });
  const lock = useRef(false);
  function update(k: string, v: string | boolean) {
    change((prev) => ({
      ...prev,
      [k]: v,
      ...(k === "crossBorder" && !v ? { frenchTaxId: "" } : {}),
    }));
  }
  async function save() {
    if (lock.current) return;
    error("");
    lock.current = true;
    wait(true);
    const credentials = () => ({
      csrfToken: identity.csrfToken,
      idempotencyKey: crypto.randomUUID(),
    });
    try {
      const patches: Record<string, Record<string, string | number | boolean | null>> = {
        general: {},
        health: {},
        finances: {},
        settings: {},
      };
      for (const [group, , members] of fields)
        for (const [key, , kind] of members) {
          const raw = values[key];
          if (raw === initial[key]) continue;
          const value = typeof raw === "string" ? raw.trim() : raw;
          const part = extra.has(key)
            ? "settings"
            : group === "Santé"
              ? "health"
              : group === "Finances"
                ? "finances"
                : "general";
          patches[part]![key] =
            value === "" || value == null
              ? null
              : kind === "money"
                ? Math.round(Number(String(value).replace(",", ".")) * 100)
                : kind === "number"
                  ? Number(value)
                  : value;
        }
      for (const section of src.sections) {
        const edits = patches[section.section]!;
        if (!Object.keys(edits).length) continue;
        if (section.section === "general" && p.isSelf) {
          const saved = await api.saveProfile(
            { revision: section.revision, fields: edits, step: "review" },
            credentials(),
          );
          section.revision = saved.revision;
        } else {
          const saved = await api.saveProfileSection(
            p.id,
            section.section,
            { revision: section.revision, fields: edits, step: "review" },
            credentials(),
          );
          section.revision = saved.revision;
        }
        for (const key of Object.keys(edits)) initial[key] = values[key]!;
      }
      if (Object.keys(patches.settings!).length) {
        const merged = Object.fromEntries(
          Object.entries({ ...src.prefs.values, ...patches.settings }).filter(
            ([, v]) => v !== null,
          ),
        );
        await api.walletSavePreferences(
          { profileId: p.id, revision: src.prefs.revision, values: merged },
          credentials(),
        );
      }
      await cache.invalidateQueries({
        queryKey: ["private", identity.user.id, identity.session.id],
      });
      ready();
    } catch (e) {
      error(
        (e as { status?: number }).status === 409
          ? "Profil modifié. Rouvrez la fiche avant de reprendre."
          : "Vérifiez les champs. Enregistrement incomplet.",
      );
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <form
      className="pf-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (signing && step < fields.length - 1) next(step + 1);
        else void save();
      }}
    >
      <div className="pf-nav">
        <button
          className="pf-back"
          type="button"
          aria-label="Retour"
          disabled={busy}
          onClick={() => (signing && step > 0 ? next(step - 1) : back())}
        >
          <I n="back" />
        </button>
        <strong>Profil</strong>
        {signing ? (
          <small>
            {step + 1} / {fields.length}
          </small>
        ) : (
          <button
            type="button"
            className="pf-expand"
            onClick={() => expand(expanded.length === fields.length ? [] : fields.map((_, i) => i))}
          >
            {expanded.length === fields.length ? "Tout fermer" : "Tout ouvrir"}
          </button>
        )}
      </div>
      <div className="scroller pf-scroll">
        <div className="pf-wrap">
          <div className="pf-head">
            <Avatar p={p} j={0} />
            <div>
              <h2>{p.displayName}</h2>
              <small>
                {p.isSelf ? "Profil principal" : p.kind === "person" ? "Proche" : "Entreprise"}
              </small>
            </div>
          </div>
          {fields.map(([title, desc, members], i) => {
            if (signing && i !== step) return null;
            const opened = signing || expanded.includes(i);
            return (
              <section className="pf-section" key={title}>
                <h3>
                  <button
                    type="button"
                    className="pf-fold"
                    aria-expanded={opened}
                    onClick={() =>
                      expand(opened ? expanded.filter((n) => n !== i) : [...expanded, i])
                    }
                  >
                    <span className="pf-ico">
                      <I n={i === 0 ? "user" : "edit"} />
                    </span>
                    <span>
                      {title}
                      <small>{desc}</small>
                    </span>
                    <I n="down" s={17} />
                  </button>
                </h3>
                {opened && (
                  <div className="pf-fields">
                    {members.map(([key, label, kind]) => {
                      if (key === "frenchTaxId" && !values.crossBorder) return null;
                      const raw = values[key],
                        v = kind === "money" && typeof raw === "number" ? raw / 100 : raw;
                      return (
                        <div className="pf-field pf-w2" key={key}>
                          <label htmlFor={key}>{label}</label>
                          <div className="pf-in">
                            {kind === "currency" ? (
                              <select
                                id={key}
                                value={String(v ?? "")}
                                onChange={(e) => update(key, e.target.value)}
                              >
                                <option value="">Devise</option>
                                {["CHF", "EUR", "USD"].map((c) => (
                                  <option key={c}>{c}</option>
                                ))}
                              </select>
                            ) : kind === "checkbox" ? (
                              <input
                                type="checkbox"
                                id={key}
                                checked={!!v}
                                onChange={(e) => update(key, e.target.checked)}
                              />
                            ) : (
                              <input
                                id={key}
                                type={kind === "money" ? "number" : (kind ?? "text")}
                                min={kind === "money" || kind === "number" ? 0 : undefined}
                                step={kind === "money" || kind === "number" ? "0.01" : undefined}
                                value={String(v ?? "")}
                                required={
                                  signing &&
                                  ["firstName", "lastName", "companyName", "city"].includes(key)
                                }
                                onChange={(e) => update(key, e.target.value)}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
      <div className="pf-foot">
        {err && (
          <p role="alert" className="warn">
            {err}
          </p>
        )}
        <button className="primary pf-save" disabled={busy}>
          {busy ? "Enregistrement…" : signing && step === 0 ? "Continuer" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
