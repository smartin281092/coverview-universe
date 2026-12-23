import { useLayoutEffect, useState, useRef, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient, useQueries } from "@tanstack/react-query";
import type {
  ManagedProfile,
  WalletRequest,
  WalletPolicyInput,
  WalletReceipt,
} from "@coverview/contracts";
import type { IdentityMe } from "@coverview/api-client";
import { api } from "../../api";
import { design } from "./assets";
import {
  Art,
  Avatar,
  I,
  Policy,
  Row,
  Sheet,
  FormProfile,
  titles,
  relation,
  states,
  themeLabel,
  money,
  type Item,
} from "./components";
import { ProfileEditor } from "./Profile";
import { Files, Upload } from "./Files";
import { DocumentsToSign, Signature, type Paper } from "./Signature";
import { Offers } from "./Offers";
import { Pension } from "./Pension";
import "./font.css";
import css from "./nitro.css?raw";

type Props = { identity: IdentityMe; initial: string };
type Screen =
  | "home"
  | "add"
  | "track"
  | "docs"
  | "help"
  | "newProfile"
  | "detail"
  | "budget"
  | "write"
  | "thread"
  | "manual"
  | "person"
  | "signature"
  | "alerts"
  | "assistance"
  | "themes"
  | "audit";
type Write = { csrfToken: string; idempotencyKey: string };
const nav = [
  ["home", "wallet", "Contrats"],
  ["track", "track", "Suivi"],
  ["new", "plus", "Nouveau"],
  ["docs", "folder", "Documents"],
  ["help", "help", "Aide"],
] as const;
const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const date = (s: string) => s.split(".").reverse().join("-");
function visit(path: string, p: string) {
  window.location.assign(
    path + (path.includes("?") ? "&" : "?") + "profile=" + encodeURIComponent(p),
  );
}
const validPeriods = {
  month: "Mois",
  quarter: "Trimestre",
  half_year: "Semestre",
  year: "Année",
  once: "Unique",
  unknown: "Inconnue",
};
const stamp = (s: string) =>
  new Date(s).toLocaleString("fr-CH", {
    dateStyle: "short",
    timeStyle: "short",
  });

export default function Wallet(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    [portal, set] = useState<ShadowRoot | null>(null);
  useLayoutEffect(() => {
    const node = host.current;
    if (node) set(node.shadowRoot ?? node.attachShadow({ mode: "open" }));
  }, []);
  return (
    <div ref={host} data-wallet="nitro" className="ph-no-capture">
      {portal &&
        createPortal(
          <>
            <style>{css}</style>
            <div className="screen">
              <div className="app">
                <Content {...props} />
              </div>
            </div>
          </>,
          portal,
        )}
    </div>
  );
}
function Content({ identity, initial }: Props) {
  const [pid, setPid] = useState(initial),
    [page, to] = useState<Screen>("home"),
    [modal, show] = useState<"new" | "profile" | null>(null),
    [grid, toggle] = useState(false);
  const [editing, setEditing] = useState(initial),
    [paper, pickPaper] = useState<Paper>("mandate");
  const [tab, setTab] = useState(0),
    [trackTab, track] = useState(0);
  const [message, prefill] = useState(""),
    [attached, attach] = useState("");
  const [chosen, choose] = useState<Item["theme"]>("auto");
  const [which, pick] = useState(""),
    [ticket, setTicket] = useState(""),
    [kind, setKind] = useState<WalletRequest["kind"]>("chat");
  const [warn, alert] = useState(""),
    [pending, setPending] = useState(false),
    [offset, next] = useState(0);
  const current = useRef<HTMLDivElement>(null),
    previous = useRef<Screen>("home");
  const attempt = useRef({ key: "", payload: "" }),
    lock = useRef(false),
    replyVersion = useRef(0);
  const query = useQueryClient(),
    key = ["private", identity.user.id, identity.session.id, "nitro"];
  const opts = {
    gcTime: 0,
    retry: false,
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  };
  const people = useQuery({
    ...opts,
    queryKey: [...key, "people"],
    queryFn: ({ signal }) => api.profiles({ signal }),
  });
  const members = people.data?.profiles ?? [],
    profile = members.find((p) => p.id === pid);
  const portfolio = useQuery({
    ...opts,
    enabled: !!profile,
    queryKey: [...key, pid, "policies"],
    queryFn: ({ signal }) => api.walletPortfolio({ profileId: pid }, { signal }),
  });
  const analysis = useQuery({
    ...opts,
    enabled: !!profile && ["detail", "alerts", "assistance", "audit"].includes(page),
    refetchInterval: false,
    queryKey: [...key, pid, "analysis"],
    queryFn: ({ signal }) => api.walletAnalysis({ profileId: pid }, { signal }),
  });
  const docs = useQuery({
    ...opts,
    enabled: !!profile && portfolio.data?.documentsEnabled === true && page === "write",
    queryKey: [...key, pid, "docs"],
    queryFn: ({ signal }) =>
      api.documents(undefined, { signal }, { profileId: pid, scope: "profile" }),
  });
  const previews = useQueries({
    queries: members.map((p) => ({
      ...opts,
      enabled: modal === "profile" && p.id !== pid,
      staleTime: 10000,
      refetchInterval: false as const,
      queryKey: [...key, p.id, "policies"],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.walletPortfolio({ profileId: p.id }, { signal }),
    })),
  });
  const threads = useQuery({
    ...opts,
    enabled: !!profile,
    refetchInterval: page === "track" ? 5000 : 15000,
    queryKey: [...key, pid, "list", offset],
    queryFn: ({ signal }) => api.walletThreads({ profileId: pid, offset }, { signal }),
  });
  const [beforeVersion, historyBefore] = useState<number>();
  const thread = useQuery({
    ...opts,
    enabled: !!profile && page === "thread" && !!ticket,
    refetchInterval: 4000,
    queryKey: [...key, pid, "thread", ticket, beforeVersion],
    queryFn: ({ signal }) =>
      api.walletThread({ id: ticket, profileId: pid, beforeVersion }, { signal }),
  });
  const t = thread.data;
  const unread = (threads.data?.unreadCount ?? 0) > 0;
  useEffect(() => {
    if (beforeVersion || !t?.unread || page !== "thread" || t.profileId !== pid || document.hidden)
      return;
    const controller = new AbortController();
    void api
      .walletRead(
        { profileId: pid, id: t.id, revision: t.revision },
        {
          signal: controller.signal,
          csrfToken: identity.csrfToken,
          idempotencyKey: crypto.randomUUID(),
        },
      )
      .then(() =>
        query.invalidateQueries({
          queryKey: ["private", identity.user.id, identity.session.id, "nitro", pid, "list"],
        }),
      )
      .catch(() => undefined);
    return () => controller.abort();
  }, [beforeVersion, pid, page, t?.id, t?.revision, t?.unread, identity, query]);
  useEffect(() => {
    if (current.current)
      current.current.scrollTop = page === "thread" ? current.current.scrollHeight : 0;
  }, [pid, page, ticket, t?.revision]);
  function go(screen: Screen) {
    if (lock.current) return;
    historyBefore(undefined);
    previous.current = page;
    if (screen === "detail") setTab(0);
    if (screen === "track" && page !== "signature" && page !== "thread") track(0);
    alert("");
    show(null);
    to(screen);
    replyVersion.current = 0;
    if (screen !== "thread" && screen !== "track") next(0);
  }
  function switchProfile(id: string) {
    if (lock.current) return;
    setPid(id);
    pick("");
    setTicket("");
    next(0);
    go("home");
  }
  async function submit(
    payload: unknown,
    run: (o: Write) => Promise<WalletReceipt | ManagedProfile>,
    done: (result: { id: string }) => void,
  ) {
    if (lock.current) return;
    const text = JSON.stringify([pid, page, ticket, payload]);
    if (attempt.current.payload !== text)
      attempt.current = { key: crypto.randomUUID(), payload: text };
    lock.current = true;
    setPending(true);
    alert("");
    try {
      const result = await run({
        csrfToken: identity.csrfToken,
        idempotencyKey: attempt.current.key,
      });
      attempt.current = { key: "", payload: "" };
      await query.invalidateQueries({ queryKey: key });
      lock.current = false;
      done(result);
    } catch (e) {
      const s = (e as { status?: number }).status;
      if (s === 409) {
        replyVersion.current = 0;
        await query.invalidateQueries({ queryKey: key });
      }
      alert(
        s === 409
          ? "Dossier modifié ou déjà existant. Vérifiez avant de renvoyer."
          : s === 401
            ? "Reconnectez-vous pour continuer."
            : s === 400 || s === 422 || (e as Error).name === "ZodError"
              ? "Vérifiez les champs et les dates."
              : "Enregistrement non confirmé. Réessayez.",
      );
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  function edit(id: string) {
    setEditing(id);
    go("person");
  }
  function openSigner(kind: Paper) {
    pickPaper(kind);
    go("signature");
  }
  function openFile(id: string) {
    visit("/documents/" + encodeURIComponent(id), pid);
  }
  function write(k: WalletRequest["kind"], p = "", text = "") {
    prefill(text);
    attach("");
    setKind(k);
    pick(p);
    go("write");
  }
  function openThread(id: string) {
    setTicket(id);
    go("thread");
  }
  const policies = portfolio.data?.policies ?? [],
    items = policies.filter((c) => c.state !== "expired"),
    selected = items.find((c) => c.id === which),
    idx = items.findIndex((x) => x.id === which);
  const split = {
    partial: portfolio.data?.totals.partial ?? false,
    lines: portfolio.data?.totals.lines.map((l) => money(l.annualMinor / 12, l.currency)) ?? [],
  };
  const bar = (label: string, onBack: () => void = () => go("home"), side?: ReactNode) => (
    <div className="bar">
      <b>
        <button aria-label="Retour" className="icon" onClick={onBack}>
          <I n="back" />
        </button>
        {label}
      </b>
      {side}
    </div>
  );
  const open = (id: string) => {
    pick(id);
    go("detail");
  };
  const create = (form: FormData, who: keyof typeof relation) => {
    const name = read(form, "first"),
      surname = read(form, "last"),
      dob = read(form, "birth"),
      company = read(form, "business"),
      ide = read(form, "ide");
    if (
      who !== "company" &&
      (!name ||
        (dob && !/^\d\d\.\d\d\.\d{4}$/.test(dob)) ||
        (dob && date(dob) > new Date().toISOString().slice(0, 10)))
    ) {
      alert("Vérifiez le prénom et la date de naissance.");
      return;
    }
    const input =
      who === "company"
        ? {
            kind: "legal_entity" as const,
            displayName: company,
            initial: {
              companyName: company,
              ...(ide ? { registrationNumber: ide } : {}),
            },
          }
        : {
            kind: "person" as const,
            relationship: who,
            displayName: [name, surname].filter(Boolean).join(" "),
            initial: {
              firstName: name,
              ...(surname ? { lastName: surname } : {}),
              ...(dob ? { birthDate: date(dob) } : {}),
            },
          };
    void submit(
      input,
      (o) => api.createManagedProfile(input, o),
      (r) => switchProfile(r.id),
    );
  };
  if (people.isPending) return <p role="status">Chargement…</p>;
  if (people.isError || !profile)
    return (
      <div className="content">
        <h2>Profil indisponible</h2>
        <button className="primary" onClick={() => visit("/account", "self")}>
          Mon compte
        </button>
      </div>
    );
  if (page === "newProfile")
    return (
      <FormProfile
        save={create}
        back={() => {
          go("home");
          show("profile");
        }}
        busy={pending}
        warning={warn}
      />
    );
  const p = profile;
  if (page === "person") {
    const subject = members.find((m) => m.id === editing);
    const exit = () => {
      go("home");
      if (editing !== pid) show("profile");
    };
    return subject ? (
      <ProfileEditor key={editing} p={subject} identity={identity} back={exit} ready={exit} />
    ) : (
      <button onClick={exit}>Retour</button>
    );
  }
  if (page === "signature")
    return (
      <Signature
        me={identity}
        p={p}
        kind={paper}
        back={() => go(previous.current === "docs" ? "docs" : "track")}
      />
    );
  const terms = analysis.data?.terms ?? [];
  const tabs = (labels: string[], value: number, click: (n: number) => void) => (
    <div className="tabs">
      {labels.map((v, n) => (
        <button
          key={v}
          className={value === n ? "on" : ""}
          aria-pressed={value === n}
          onClick={() => click(n)}
        >
          {v}
        </button>
      ))}
    </div>
  );
  const dateLabel = (iso: string) => iso.split("-").reverse().join(".");
  const pendingFile =
    attached &&
    !docs.data?.documents.some((d) => d.id === attached && d.state === "ready" && !d.purpose);
  const labelFor = {
    included: "Garanties principales",
    excluded: "Exclusions",
    conditional: "Sous conditions",
    missing: "Non couvert",
  };
  const loadTerms = analysis.isPending ? (
    <p>Chargement…</p>
  ) : analysis.isError ? (
    <button className="link" onClick={() => void analysis.refetch()}>
      Données indisponibles · Réessayer
    </button>
  ) : null;
  const scope = items.flatMap((c) => {
    const t = terms.find((r) => r.policyId === c.id)?.terms;
    return t ? [{ c, t }] : [];
  });
  const expiry = items.filter(
    (c) => c.endsOn && Date.parse(c.endsOn) - Date.now() <= 90 * 86400000,
  );
  const selectedCategory = design.categories.find((v) => v === chosen);
  const groups: [string, Item["theme"][]][] = [
    ["Mobilité", ["auto", "moto", "scooter", "velo", "bateau"]],
    [
      "Santé et prévoyance",
      ["sante", "complementaire", "prevoyance", "deces", "invalidite", "lpp"],
    ],
    [
      "Habitation et loisirs",
      ["menage", "batiment", "loyer", "animaux", "valeurs", "voyages", "construction"],
    ],
    ["Protection", ["rcprivee", "juridique", "cyber"]],
    ["Entreprise", ["entreprise", "laa", "laac", "pgm", "inventaire", "exploitation", "rcpro"]],
    ["Autre", ["autre"]],
  ];
  function member(m: ManagedProfile, j: number) {
    const active = m.id === pid;
    const count = (active ? portfolio : previews[j])?.data?.policies.filter(
      (x) => x.state !== "expired",
    ).length;
    return (
      <div className="pf14-member" key={m.id} aria-current={active ? "true" : undefined}>
        <button
          onClick={() => edit(m.id)}
          className="pf14-edit"
          aria-label={"Modifier · " + m.displayName}
        >
          <Avatar p={m} j={j} />
          <span className="grow">
            <b>
              {m.displayName} <I n="edit" s={13} />
            </b>
            <small>
              {m.isSelf
                ? "Profil principal"
                : m.kind === "legal_entity"
                  ? "Entreprise"
                  : m.relationship
                    ? relation[m.relationship]
                    : "Profil géré"}
            </small>
          </span>
        </button>
        <button
          className={"pf14-jump" + (active ? " current" : "")}
          onClick={() => switchProfile(m.id)}
          aria-label={"Contrats · " + m.displayName}
        >
          {active && <I n="check" s={15} />}
          {count == null ? "Contrats" : count + " contrat" + (count > 1 ? "s" : "")}
          {!active && <I n="right" s={14} />}
        </button>
      </div>
    );
  }
  const profileMenu = (
    <Sheet title="Profil et compte" close={() => show(null)}>
      <div className="pf14-account">
        <div className="pf14-members">{members.map(member)}</div>
        <button className="pf14-add" onClick={() => go("newProfile")}>
          <I n="plus" s={18} />
          Ajouter un profil
        </button>
      </div>
      <Row
        icon="lock"
        title="Profils et autorisations"
        run={() => visit("/profile?person=" + encodeURIComponent(pid) + "&tab=authorizations", pid)}
      />
      <Row icon="bell" title="Préférences" run={() => visit("/account", pid)} />
      {p.isSelf && (
        <Row
          icon="wallet"
          title="Appareils et déconnexion"
          run={() => visit("/account?tab=devices", pid)}
        />
      )}
    </Sheet>
  );
  const plus = (
    <Sheet title="Que souhaitez-vous faire ?" close={() => show(null)}>
      <Row
        icon="wallet"
        title="Ajouter un contrat"
        sub="J’ai déjà une assurance."
        run={() => go("add")}
      />
      <Row
        icon="compare"
        title="Demander une offre"
        sub="Je veux m’assurer ou comparer."
        run={() => write("offer")}
      />
      <div className="tiny" />
      <small>Pour une panne ou un sinistre, ouvrez Aide.</small>
      <button className="link" onClick={() => go("help")}>
        <I n="help" s={18} />
        Ouvrir l’aide
      </button>
    </Sheet>
  );
  const error = (
    <div role="alert" className="warn">
      Données indisponibles.{" "}
      <button onClick={() => void query.invalidateQueries({ queryKey: key })}>Réessayer</button>
    </div>
  );
  function home() {
    if (portfolio.isError) return error;
    if (portfolio.isPending) return <p role="status">Chargement…</p>;
    if (!items.length)
      return (
        <>
          <h2>
            Mes <span>contrats</span>
          </h2>
          <div className="pf14-empty">
            <Avatar p={p} j={members.indexOf(p)} />
            <h3>{p.displayName}</h3>
            <small>Aucun contrat pour ce profil</small>
          </div>
          <button className="primary" onClick={() => go("add")}>
            <I n="plus" s={18} />
            Ajouter un contrat
          </button>
          <div className="tiny" />
          <button className="outline" onClick={() => write("offer")}>
            <I n="compare" s={18} />
            Demander une offre
          </button>
          <div className="space" />
          <Row icon="edit" title="Compléter le profil" run={() => edit(pid)} />
          <Row icon="team14" title="Changer de profil" run={() => show("profile")} />
        </>
      );
    return (
      <>
        {!portfolio.data?.documentsEnabled && (
          <p>Contrats saisis uniquement · Documents indisponibles</p>
        )}
        <div className="bar">
          <h2>
            Mes <span>contrats</span>
          </h2>
          <div className="switch">
            <button aria-label="Liste" className={!grid ? "on" : ""} onClick={() => toggle(false)}>
              <I n="list" s={18} />
            </button>
            <button aria-label="Grille" className={grid ? "on" : ""} onClick={() => toggle(true)}>
              <I n="grid" s={17} />
            </button>
          </div>
        </div>
        {(split.lines.length > 0 || split.partial) && (
          <button className="amount" onClick={() => go("budget")}>
            <b>{split.lines.length ? split.lines.join(" · ") + " / mois" : "Prime à préciser"}</b>{" "}
            {split.partial
              ? "Total partiel"
              : items.some((c) => c.theme === "lpp")
                ? "hors prévoyance"
                : items.some((c) => c.theme === "prevoyance")
                  ? "hors 3ᵉ pilier"
                  : ""}{" "}
            <em>Mon bilan</em>
            <I n="right" s={14} />
          </button>
        )}
        {unread && (
          <Row
            icon="chat"
            focus
            title="Nouvelle réponse"
            sub="Voir mon suivi"
            run={() => go("track")}
          />
        )}
        <div className={"policies " + (grid ? "grid" : "list-view")}>
          {items.map((c) => (
            <Policy key={c.id} p={c} grid={grid} run={() => open(c.id)} />
          ))}
        </div>
        <div className="space" />
        <button className="outline" onClick={() => go("add")}>
          <I n="plus" s={18} />
          Ajouter un contrat
        </button>
      </>
    );
  }
  function detail() {
    if (!selected)
      return (
        <>
          {bar("Contrats")}
          {error}
        </>
      );
    const c = selected;
    const details = terms.find((t) => t.policyId === c.id)?.terms;
    const files = [
      ...new Set([...c.documentIds, ...(details?.documentId ? [details.documentId] : [])]),
    ];
    const pillar = c.theme === "prevoyance";
    const solutions = items.filter((i) => i.theme === "prevoyance");
    const premium = c.premium
      ? money(c.premium.amountMinor, c.premium.currency) +
        " / " +
        validPeriods[c.premium.period].toLowerCase()
      : "À compléter";
    const coverage = (all: boolean) => (
      <>
        {loadTerms}
        {details && (
          <>
            {(["included", "conditional", "excluded", "missing"] as const).map((k) => {
              const list = details.clauses.filter((v) => v.kind === k);
              if (!list.length || (!all && k !== "included")) return null;
              return (
                <div key={k}>
                  <div className="sub">{labelFor[k]}</div>
                  {(all ? list : list.slice(0, 3)).map((v, i) => (
                    <div className="kv" key={i}>
                      <span>{v.risk}</span>
                      <b>
                        {v.detail}
                        {v.page && <small> · p. {v.page}</small>}
                      </b>
                    </div>
                  ))}
                </div>
              );
            })}
            {all && <small>{details.source}</small>}
          </>
        )}
        {all && !details?.clauses.length && analysis.data && (
          <p>Garanties à vérifier avec votre conseiller.</p>
        )}
      </>
    );
    return (
      <>
        <div className={pillar ? "p3-heading" : ""}>
          {bar(
            "Contrats",
            () => go("home"),
            items.length > 1 ? (
              <span className="fl">
                <button
                  className="icon"
                  aria-label="Précédent"
                  onClick={() => pick(items[(idx + items.length - 1) % items.length]!.id)}
                >
                  <I n="left" />
                </button>
                <small>
                  {idx + 1} / {items.length}
                </small>
                <button
                  className="icon"
                  aria-label="Suivant"
                  onClick={() => pick(items[(idx + 1) % items.length]!.id)}
                >
                  <I n="right" />
                </button>
              </span>
            ) : null,
          )}
          <div className="intro">
            <Art theme={c.theme} />
            <span className="grow">
              <h3>{pillar ? "3ème pilier" : c.title}</h3>
              {pillar ? (
                <small>
                  <label className="p-choice p3-solution cv-pill">
                    <span className="paint" />
                    {c.company} · {details?.pillar?.kind ?? c.title}
                    <I n="down" s={14} />
                    <select
                      aria-label="Choisir la solution"
                      value={c.id}
                      onChange={(e) => pick(e.target.value)}
                    >
                      {solutions.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.company} · {a.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </small>
              ) : (
                <small>{[c.company, c.subject].filter(Boolean).join(" · ")}</small>
              )}
            </span>
          </div>
        </div>
        {tabs(["Aperçu", "Garanties", "Documents"], tab, setTab)}
        {tab === 0 ? (
          pillar && analysis.data ? (
            <Pension
              key={c.id}
              c={c}
              items={items}
              data={analysis.data}
              me={identity}
              refresh={() => analysis.refetch()}
              ask={(text) => write("review", c.id, text)}
            />
          ) : (
            <>
              <div className="spread">
                <div>
                  <small>Prime facturée</small>
                  <div className="money premium">{premium}</div>
                </div>
                <span className={"tag " + (c.state === "active" ? "ok" : "")}>
                  {
                    {
                      active: "En vigueur",
                      unknown: "À vérifier",
                      expired: "Échu",
                      upcoming: "À venir",
                    }[c.state]
                  }
                </span>
              </div>
              {c.number && <small>N° {c.number}</small>}
              <div className="space" />
              <div className="actions">
                <button className="primary" onClick={() => write("chat", c.id)}>
                  <I n="chat" s={17} />
                  Question
                </button>
                <button className="outline" onClick={() => write("claim", c.id)}>
                  <I n="alert" s={17} />
                  Sinistre
                </button>
              </div>
              {coverage(false)}
              <div className="kv">
                <span>Début du contrat</span>
                <b>{c.startsOn ? dateLabel(c.startsOn) : "À compléter"}</b>
              </div>
              <div className="kv">
                <span>Échéance</span>
                <b>{c.endsOn ? dateLabel(c.endsOn) : "À compléter"}</b>
              </div>
            </>
          )
        ) : tab === 1 ? (
          coverage(true)
        ) : (
          <>
            {loadTerms}
            {files.map((id, i) => (
              <Row
                key={id}
                title={details?.documentId === id ? details.source : "Police · " + (i + 1)}
                icon="file"
                run={() => openFile(id)}
              />
            ))}
            {!files.length && <p>Aucun document lié.</p>}
            <Row icon="folder" title="Tous les documents" run={() => go("docs")} />
          </>
        )}
        {(tab !== 0 || pillar) && (
          <Row icon="chat" title="Poser une question" run={() => write("chat", c.id)} />
        )}
        <Row icon="shield" title="Vérifier mes couvertures" run={() => write("review", c.id)} />
      </>
    );
  }

  function content() {
    switch (page) {
      case "home":
        return home();
      case "detail":
        return detail();
      case "add":
        return (
          <>
            {bar("Nouveau contrat")}
            <h2>Comment l’ajouter ?</h2>
            <p>Profil · {p.displayName}</p>
            <div className="space" />
            {portfolio.data?.documentsEnabled && (
              <Upload
                id={pid}
                me={identity}
                title="Importer une police"
                sub="Photo ou PDF"
                done={openFile}
              />
            )}
            <Row
              icon="edit"
              title="Saisir les informations"
              sub="Sans document"
              run={() => go("themes")}
            />
            <Row icon="mail" title="Récupérer mes contrats" run={() => write("help")} />
          </>
        );
      case "themes":
        return (
          <>
            {bar("Nouveau contrat", () => go("add"))}
            <h2>Quelle assurance ?</h2>
            <div className="policy-types">
              {groups.map(([name, types]) => (
                <div key={name}>
                  <div className="sub">{name}</div>
                  {types.map((k) => (
                    <button
                      key={k}
                      className="row"
                      onClick={() => {
                        choose(k);
                        go("manual");
                      }}
                    >
                      <Art theme={k} />
                      <span className="grow">
                        <b>{themeLabel(k)}</b>
                      </span>
                      <I n="right" s={17} />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </>
        );
      case "manual":
        return (
          <>
            {bar("Nouveau contrat", () => go("themes"))}
            <h2>Saisie manuelle</h2>
            <form
              className="cv-fields"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  amount = read(f, "amount").replace(",", ".");
                if (amount && !/^\d{1,9}([.]\d{1,2})?$/.test(amount)) {
                  alert("Vérifiez la prime.");
                  return;
                }
                const input: WalletPolicyInput = {
                  profileId: pid,
                  theme: read(f, "theme") as Item["theme"],
                  company: read(f, "company"),
                  title: read(f, "title"),
                  subject: read(f, "subject") || null,
                  number: read(f, "number") || null,
                  startsOn: read(f, "startsOn") || null,
                  endsOn: read(f, "endsOn") || null,
                  premium: amount
                    ? {
                        amountMinor: Math.round(Number(amount) * 100),
                        currency: read(f, "currency") as "CHF" | "EUR" | "USD",
                        period: read(f, "period") as keyof typeof validPeriods,
                      }
                    : null,
                };
                void submit(
                  input,
                  (o) => api.walletAddPolicy(input, o),
                  () => go("home"),
                );
              }}
            >
              <label>
                Assurance
                <select name="theme" defaultValue={selectedCategory}>
                  {design.categories.map((k) => (
                    <option value={k} key={k}>
                      {themeLabel(k)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nom du contrat
                <input name="title" maxLength={140} required />
              </label>
              <label>
                Compagnie
                <input name="company" maxLength={160} required />
              </label>
              <label>
                Objet assuré
                <input name="subject" maxLength={240} />
              </label>
              <label>
                N° de police
                <input name="number" maxLength={240} />
              </label>
              <label>
                Prime
                <input name="amount" inputMode="decimal" />
              </label>
              <label>
                Devise
                <select name="currency">
                  <option>CHF</option>
                  <option>EUR</option>
                  <option>USD</option>
                </select>
              </label>
              <label>
                Périodicité
                <select name="period">
                  {Object.entries(validPeriods).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Début
                <input type="date" name="startsOn" />
              </label>
              <label>
                Échéance
                <input name="endsOn" type="date" />
              </label>
              <button className="primary" disabled={pending}>
                Enregistrer
              </button>
            </form>
          </>
        );
      case "help":
        return (
          <>
            <h2>Aide</h2>
            <p>Choisissez ce dont vous avez besoin.</p>
            <Row
              icon="phone"
              title="Assistance ou dépannage"
              sub="Contacts et demande d’assistance"
              focus
              run={() => go("assistance")}
            />
            <Row
              icon="alert"
              title="Déclarer un sinistre"
              sub="Même si vous ignorez quelle police utiliser."
              run={() => write("claim")}
            />
            <Row
              icon="chat"
              title="Écrire à mon conseiller"
              sub="Votre conseiller CoverView"
              run={() => write("chat")}
            />
            <div className="sub">Une question de couverture ?</div>
            <Row icon="search" title="Suis-je couvert si…" run={() => write("help")} />
            <Row
              icon="home"
              title="Ma situation change"
              sub="Déménagement, naissance, nouvel emploi…"
              run={() => write("change")}
            />
            <Row
              icon="shield"
              title="Vérifier mes assurances"
              sub="Primes, doublons et lacunes"
              run={() => go("audit")}
            />
            <Row icon="track" title="Suivre mes demandes" run={() => go("track")} />
          </>
        );
      case "alerts":
        return (
          <>
            {bar("Notifications")}
            {threads.data?.items
              .filter((r) => r.unread)
              .map((r) => (
                <Row
                  key={r.id}
                  icon="chat"
                  title={r.subject}
                  sub={stamp(r.updatedAt)}
                  run={() => openThread(r.id)}
                />
              ))}
            <DocumentsToSign me={identity} id={pid} open={openSigner} />
            {loadTerms}
            {analysis.data?.preferences.values.alerts && expiry.length > 0 && (
              <>
                <div className="sub">Échéances · 90 jours</div>
                {expiry.map((c) => (
                  <Row
                    key={c.id}
                    icon="clock"
                    title={c.title}
                    sub={dateLabel(c.endsOn!)}
                    run={() => open(c.id)}
                  />
                ))}
              </>
            )}
            <Row
              icon="compare"
              title="Notifications des offres"
              run={() => visit("/offers/notifications", pid)}
            />
            <Row icon="track" title="Tout le suivi" run={() => go("track")} />
          </>
        );
      case "assistance":
        return (
          <>
            {bar("Assistance", () => go("help"))}
            <h2>Assistance ou dépannage</h2>
            {loadTerms}
            {scope.map(({ c, t }) =>
              t.assistance ? (
                <Row
                  key={c.id}
                  icon="phone"
                  title={c.title}
                  sub={c.company + " · " + t.assistance}
                  run={() => window.location.assign("tel:" + t.assistance!.replace(/[^0-9+]/g, ""))}
                />
              ) : null,
            )}
            <Row
              icon="chat"
              focus
              title="Contacter CoverView"
              sub="Pour une demande non urgente"
              run={() => write("assistance")}
            />
            <Row icon="alert" title="Déclarer un sinistre" run={() => write("claim")} />
          </>
        );
      case "audit": {
        const matches = new Map<string, Set<string>>();
        for (const { c, t } of scope)
          for (const v of t.clauses)
            if (v.kind === "included") {
              const label = v.risk.trim().toLocaleLowerCase("fr-CH");
              if (!matches.has(label)) matches.set(label, new Set());
              matches.get(label)!.add(c.id);
            }
        return (
          <>
            {bar("Mes assurances", () => go(previous.current === "budget" ? "budget" : "help"))}
            <h2>Points à vérifier</h2>
            {loadTerms}
            {Array.from(matches).map(([risk, ids]) =>
              ids.size > 1 ? (
                <Row
                  key={risk}
                  icon="compare"
                  title={"Doublon possible · " + risk}
                  sub={items
                    .filter((c) => ids.has(c.id))
                    .map((c) => c.title)
                    .join(" · ")}
                  run={() =>
                    write(
                      "review",
                      "",
                      "Vérifier les garanties pour " + risk + " sur ces contrats.",
                    )
                  }
                />
              ) : null,
            )}
            {scope.map(({ c, t }) =>
              t.clauses
                .filter((v) => v.kind !== "included")
                .map((v, i) => (
                  <Row
                    key={c.id + i}
                    icon="shield"
                    title={c.title + " · " + v.risk}
                    sub={labelFor[v.kind] + " · " + v.detail}
                    run={() => {
                      open(c.id);
                      setTab(1);
                    }}
                  />
                )),
            )}
            {analysis.data && (
              <p>
                {scope.filter(({ t }) => !!t.clauses.length).length} / {items.length} contrats avec
                garanties renseignées.
              </p>
            )}
            <Row
              icon="chat"
              title="Demander un audit"
              sub="Besoins, primes et couvertures"
              run={() => write("review")}
            />
          </>
        );
      }
      case "budget":
        return (
          <>
            {bar("Mon bilan")}
            <h2>Primes mensuelles</h2>
            {split.lines.map((v) => (
              <h3 key={v}>{v}</h3>
            ))}
            <small>{split.partial ? "Total partiel · " : ""}Hors prévoyance</small>
            {items.map((c) => (
              <Policy key={c.id} p={c} grid={false} run={() => open(c.id)} />
            ))}
            {portfolio.data?.totals.lines.map((l) => (
              <div className="kv" key={l.currency}>
                <span>Par an</span>
                <b>{money(l.annualMinor, l.currency)}</b>
              </div>
            ))}
            <Row icon="shield" title="Vérifier mes assurances" run={() => go("audit")} />
          </>
        );
      case "docs":
        if (!portfolio.data?.documentsEnabled)
          return (
            <>
              {bar("Documents")}
              <p>Documents indisponibles</p>
              <Row icon="chat" title="Contacter mon conseiller" run={() => write("help")} />
            </>
          );
        return <Files id={pid} me={identity} sign={openSigner} open={openFile} />;
      case "track":
        return (
          <>
            <h2>Suivi</h2>
            {tabs(["En cours", "À faire", "Offres", "Terminés"], trackTab, (n) => {
              track(n);
              next(0);
            })}
            {trackTab === 2 ? (
              <Offers id={pid} me={identity} ask={() => write("offer")} />
            ) : (
              <>
                <DocumentsToSign
                  me={identity}
                  id={pid}
                  open={openSigner}
                  archive={trackTab === 3}
                />
                {trackTab === 1 && (
                  <Row icon="pen9" title="Mes autres actions" run={() => visit("/actions", pid)} />
                )}
                <Row
                  icon="file"
                  title="Demandes d’assurance"
                  run={() => visit("/insurance-requests", pid)}
                />
                <div className="sub">Échanges avec CoverView</div>
                {threads.isError ? (
                  error
                ) : threads.isPending ? (
                  <p>Chargement…</p>
                ) : threads.data.items.length ? (
                  threads.data.items
                    .filter((r) =>
                      trackTab === 3
                        ? r.status === "resolved"
                        : trackTab === 1
                          ? r.status === "waiting"
                          : r.status !== "resolved",
                    )
                    .map((r) => (
                      <Row
                        key={r.id}
                        icon={r.kind === "claim" ? "alert" : "chat"}
                        title={r.subject}
                        sub={states[r.status] + " · " + stamp(r.updatedAt)}
                        focus={r.unread}
                        run={() => openThread(r.id)}
                      />
                    ))
                ) : (
                  <small>Aucun échange pour le moment.</small>
                )}
                {offset > 0 && (
                  <button className="link" onClick={() => next(Math.max(0, offset - 30))}>
                    Précédents
                  </button>
                )}
                {threads.data?.nextOffset != null && (
                  <button className="link" onClick={() => next(offset + 30)}>
                    Suivants
                  </button>
                )}
                <div className="space" />
                <button className="outline" onClick={() => write("chat")}>
                  Écrire à mon conseiller
                </button>
              </>
            )}
          </>
        );
      case "write":
        return (
          <>
            {bar("CoverView", () => go(previous.current))}
            <h2>{titles[kind]}</h2>
            <small>Profil · {p.displayName}</small>
            {kind === "assistance" && <p>Demande non urgente, traitée par votre conseiller.</p>}
            {kind === "claim" && (
              <p>Transmis à CoverView pour suivi. La confirmation de l’assureur reste à venir.</p>
            )}
            <form
              className="cv-fields"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  policyId = read(f, "policyId") || null;
                const title = items.find((x) => x.id === policyId)?.title ?? "";
                const input: WalletRequest = {
                  profileId: pid,
                  kind,
                  subject: [titles[kind], title].filter(Boolean).join(" · ").slice(0, 140),
                  policyId,
                  documentId: read(f, "documentId") || null,
                  occurredOn: read(f, "occurredOn") || null,
                  message: read(f, "body"),
                };
                void submit(
                  input,
                  (o) => api.walletStart(input, o),
                  (r) => {
                    next(0);
                    openThread(r.id);
                  },
                );
              }}
            >
              {items.length > 0 && (
                <label>
                  Contrat
                  <select name="policyId" defaultValue={which}>
                    <option value="">Sans contrat précis</option>
                    {items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} · {c.company}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {kind === "claim" && (
                <label>
                  Date du sinistre
                  <input type="date" name="occurredOn" />
                </label>
              )}
              <label>
                Message
                <textarea
                  name="body"
                  defaultValue={message}
                  required
                  maxLength={4000}
                  placeholder="Votre message…"
                />
              </label>
              {portfolio.data?.documentsEnabled && !!docs.data?.documents.length && (
                <label>
                  Document du profil
                  <select
                    name="documentId"
                    value={attached}
                    onChange={(e) => attach(e.target.value)}
                  >
                    <option value="">Aucun</option>
                    {docs.data.documents
                      .filter((d) => d.state === "ready" && !d.purpose)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title || d.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {portfolio.data?.documentsEnabled && (
                <Upload id={pid} me={identity} title="Joindre un fichier" done={attach} />
              )}
              {pendingFile && (
                <>
                  <small>Fichier en attente de validation.</small>
                  <button type="button" className="link" onClick={() => attach("")}>
                    Retirer la pièce jointe
                  </button>
                </>
              )}
              <button disabled={pending || !!pendingFile} className="primary">
                <I n="send" s={18} />
                {pending ? "Envoi…" : "Envoyer"}
              </button>
            </form>
          </>
        );
      case "thread":
        return (
          <>
            {bar("Suivi", () => go("track"))}
            {thread.isError ? (
              error
            ) : !t ? (
              <p>Chargement…</p>
            ) : (
              <>
                <h3>{t.subject}</h3>
                <small>{states[t.status]}</small>
                {(t.events[0]?.version ?? 0) > 1 && (
                  <button
                    className="link"
                    onClick={() => {
                      if (!replyVersion.current || window.confirm("Quitter le brouillon ?")) {
                        replyVersion.current = 0;
                        historyBefore(t.events[0]?.version);
                      }
                    }}
                  >
                    Messages précédents
                  </button>
                )}
                <div role="log">
                  {t.events.map((e) => (
                    <div
                      key={e.version}
                      className={"thread-msg" + (e.author === "wallet" ? " out" : "")}
                    >
                      <small>
                        {e.author === "wallet" ? "Vous" : "CoverView"} · {stamp(e.at)}
                      </small>
                      {e.message ??
                        (e.action === "assign"
                          ? "Dossier attribué"
                          : e.action === "resolve"
                            ? "Dossier clôturé"
                            : "Dossier rouvert")}
                    </div>
                  ))}
                </div>
                {t.documentId && (
                  <Row
                    icon="file"
                    title="Document transmis"
                    run={() => visit("/documents/" + encodeURIComponent(t.documentId ?? ""), pid)}
                  />
                )}
                {beforeVersion ? (
                  <button className="outline" onClick={() => historyBefore(undefined)}>
                    Derniers messages
                  </button>
                ) : t.status === "resolved" ? (
                  <button className="outline" onClick={() => write("chat")}>
                    Nouvelle demande
                  </button>
                ) : (
                  <form
                    className="cv-fields"
                    key={t.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const input = {
                        id: t.id,
                        profileId: pid,
                        revision: replyVersion.current || t.revision,
                        message: read(new FormData(form), "reply"),
                      };
                      void submit(
                        input,
                        (o) => api.walletReply(input, o),
                        () => {
                          form.reset();
                          replyVersion.current = 0;
                        },
                      );
                    }}
                  >
                    <label>
                      Réponse
                      <textarea
                        required
                        maxLength={4000}
                        name="reply"
                        onChange={(e) => {
                          if (!replyVersion.current || !e.target.value)
                            replyVersion.current = t.revision;
                        }}
                      />
                    </label>
                    <button disabled={pending} className="primary">
                      Envoyer
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        );
      default:
        return null;
    }
  }
  return (
    <>
      <div className="top" inert={!!modal || pending}>
        <button aria-label="Retour aux contrats" onClick={() => go("home")}>
          <span className="brand">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="1920"
              height="1752"
              viewBox="0 0 80 73"
              aria-hidden="true"
            >
              <path fillRule="evenodd" d={design.mark} />
            </svg>
            <span>Wallet</span>
          </span>
        </button>
        <div className="fl">
          <div className="pf-account">
            <button className="pf-trigger" aria-label="Mon profil" onClick={() => edit(pid)}>
              <Avatar p={p} j={members.indexOf(p)} />
            </button>
            <button
              className="profile"
              aria-label="Profil et compte"
              onClick={() => show("profile")}
            >
              <span className="pf14-title">
                <small>Profils</small>
                <span className="pf-active-name">
                  {p.kind === "legal_entity" ? p.displayName : p.displayName.split(" ")[0]}
                </span>
              </span>
              <I n="down" s={14} />
            </button>
          </div>
          <button
            className={"icon " + (unread ? "bell" : "")}
            aria-label="Notifications"
            onClick={() => go("alerts")}
          >
            <I n="bell" />
          </button>
        </div>
      </div>
      {warn && (
        <div className="warn" role="alert">
          {warn}
        </div>
      )}
      <div ref={current} className="scroller" inert={!!modal || pending}>
        <div className="content" key={page + "-" + pid}>
          {content()}
        </div>
      </div>
      <div className="bottom" inert={!!modal || pending}>
        {nav.map(([id, i, label]) => (
          <button
            key={id}
            className={
              id === "new"
                ? "add"
                : page === id ||
                    (page === "detail" && id === "home") ||
                    (page === "thread" && id === "track")
                  ? "selected"
                  : ""
            }
            onClick={() => (id === "new" ? show("new") : go(id))}
          >
            {id === "new" ? (
              <strong>
                <I n="plus" s={24} />
              </strong>
            ) : (
              <I n={i} s={22} />
            )}
            {label}
          </button>
        ))}
      </div>
      {modal === "profile" ? profileMenu : modal === "new" ? plus : null}
    </>
  );
}
