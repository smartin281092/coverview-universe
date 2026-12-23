import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import type { ManagedProfile, WalletPolicy } from "@coverview/contracts";
import { design } from "./assets";

export type Icon = keyof typeof design.glyph;
export type Item = WalletPolicy;
export const themeLabel = (k: Item["theme"]) => design.theme[design.categories.indexOf(k)];
export const titles = {
  chat: "Écrire à mon conseiller",
  help: "Question de couverture",
  offer: "Demander une offre",
  claim: "Déclarer un sinistre",
  review: "Vérifier mes assurances",
  change: "Ma situation change",
  assistance: "Assistance",
};
export const states = {
  open: "Envoyé",
  assigned: "En cours",
  waiting: "Réponse reçue",
  resolved: "Clôturé",
};
export const relation = {
  partner: "Conjoint·e",
  child: "Enfant",
  company: "Entreprise",
  other: "Autre proche",
};
export const money = (minor: number, currency: string) => {
  const n = Math.abs(Math.round(minor));
  return (
    (minor < 0 ? "−" : "") +
    String(Math.trunc(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, "’") +
    (n % 100 ? "," + String(n % 100).padStart(2, "0") : "") +
    " " +
    currency
  );
};
export function I({ n, s = 20 }: { n: Icon; s?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={s}
      height={s}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.55"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={design.glyph[n]} />
    </svg>
  );
}
export function Art({ theme }: { theme: Item["theme"] }) {
  const index = design.categories.indexOf(theme),
    v = design.colors[index];
  return (
    <span className={"art art-" + theme} data-obj={index} aria-hidden="true">
      <span className="disc" data-color={v}>
        <img alt="" src={"/nitro/fond-" + v + ".webp"} />
        <canvas width="240" height="240" />
      </span>
      <img className="object" alt="" draggable={false} src={"/nitro/" + theme + ".webp"} />
    </span>
  );
}
export function Avatar({ p, j }: { p: ManagedProfile; j: number }) {
  return (
    <span className="pf-orb" aria-hidden="true">
      <img
        alt=""
        src={"/nitro/fond-" + design.badge[Math.max(0, j) % design.badge.length] + ".webp"}
      />
      <b>
        {p.kind === "legal_entity" ? (
          <I n="firm14" />
        ) : (
          p.displayName
            .split(" ")
            .slice(0, 2)
            .map((x) => x[0])
            .join("")
            .toUpperCase()
        )}
      </b>
    </span>
  );
}
export function Row({
  icon,
  title,
  sub,
  run,
  focus = false,
}: {
  icon: Icon | ReactElement;
  title: string;
  sub?: string;
  run: () => void;
  focus?: boolean;
}) {
  return (
    <button type="button" className={focus ? "row focus" : "row"} onClick={run}>
      {typeof icon === "string" ? (
        <span className="tile">
          <I n={icon} />
        </span>
      ) : (
        icon
      )}
      <span className="grow">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      <I n="right" s={17} />
    </button>
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const before = (el?.getRootNode() as ShadowRoot).activeElement as HTMLElement | null;
    el?.querySelector("button")?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="shade"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="sheet"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          if (e.key === "Tab") {
            const group = Array.from(
              ref.current?.querySelectorAll("button:not(:disabled)") ?? [],
            ) as HTMLButtonElement[];
            const last = group.at(-1);
            if (e.target === (e.shiftKey ? group[0] : last)) {
              e.preventDefault();
              (e.shiftKey ? last : group[0])?.focus();
            }
          }
        }}
      >
        <div className="handle" />
        <div className="bar">
          <h2>{title}</h2>
          <button className="icon" aria-label="Fermer" onClick={close}>
            <I n="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Policy({ p, grid, run }: { p: Item; grid: boolean; run: () => void }) {
  const a = p.annualMinor;
  const price = p.premium
    ? money(a === null ? p.premium.amountMinor : a / 12, p.premium.currency)
    : "À préciser";
  const unit =
    a == null
      ? p.premium?.period === "once"
        ? "unique"
        : ""
      : ["prevoyance", "lpp"].includes(p.theme)
        ? "versés / mois"
        : "/ mois";
  const body = (
    <>
      <b>{p.title}</b>
      <small>{[p.company, p.subject].filter(Boolean).join(" · ")}</small>
    </>
  );
  return (
    <button className={grid ? "card covered" : "row item covered"} onClick={run}>
      <Art theme={p.theme} />
      {grid ? (
        <span className="txt">
          {body}
          <strong>{price}</strong>
          <em> {unit}</em>
        </span>
      ) : (
        <>
          <span className="grow">{body}</span>
          <span className="end">
            {price}
            <small>{unit}</small>
          </span>
        </>
      )}
    </button>
  );
}
export function FormProfile({
  back,
  save,
  busy,
  warning,
}: {
  back: () => void;
  busy: boolean;
  warning: string;
  save: (v: FormData, kind: keyof typeof relation) => void;
}) {
  const [type, choose] = useState<keyof typeof relation>("partner");
  const order = [
    ["partner", "team14"],
    ["child", "child14"],
    ["company", "firm14"],
    ["other", "user"],
  ] as const;
  const field = (key: string, label: string, placeholder: string, required = false) => (
    <div key={key} className="pf-field pf-w2">
      <label htmlFor={key}>{label}</label>
      <div className="pf-in">
        <input
          id={key}
          name={key}
          maxLength={55}
          placeholder={placeholder}
          required={required}
          disabled={busy}
        />
      </div>
      <small role="alert" className="pf-error" />
    </div>
  );
  return (
    <form
      className="pf-form pf14-create"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        save(new FormData(e.currentTarget), type);
      }}
    >
      <div className="pf-nav">
        <button
          type="button"
          className="pf-back"
          disabled={busy}
          onClick={back}
          aria-label="Retour"
        >
          <I n="back" s={21} />
        </button>
        <strong>Profil et compte</strong>
      </div>
      <div className="scroller pf-scroll">
        <div className="pf-wrap">
          <h2>Ajouter un profil</h2>
          <div role="group" aria-label="Type de profil" className="pf14-kinds">
            {order.map(([v, i]) => (
              <button
                key={v}
                type="button"
                disabled={busy}
                data-kind={v}
                aria-pressed={type === v}
                onClick={() => choose(v)}
              >
                <I n={i} s={21} />
                <span>{relation[v]}</span>
                <I n="check" s={15} />
              </button>
            ))}
          </div>
          {type === "company" ? (
            <div className="pf-fields pf14-business">
              {field("business", "Raison sociale", "Nom de l’entreprise", true)}
              {field("ide", "Numéro IDE", "CHE-000.000.000 · facultatif")}
            </div>
          ) : (
            <div className="pf-fields pf14-personal">
              {field("first", "Prénom", "Prénom", true)}
              {field("last", "Nom", "Facultatif")}
              {field("birth", "Date de naissance", "JJ.MM.AAAA · facultatif")}
            </div>
          )}
          <small>Vous pourrez compléter la fiche plus tard.</small>
          {warning && (
            <div className="warn" role="alert">
              {warning}
            </div>
          )}
        </div>
      </div>
      <div className="pf-foot">
        <button className="primary pf-save" type="submit" disabled={busy}>
          Créer le profil
        </button>
        <small>
          <I n="lock" s={12} />
          Accessible dans votre compte
        </small>
      </div>
    </form>
  );
}
