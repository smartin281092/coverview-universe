import { useRef, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { IdentityMe } from "@coverview/api-client";
import {
  authorizationDrawingSchema,
  type AuthorizationDocument,
  type AuthorizationReceipt,
  type ManagedProfile,
} from "@coverview/contracts";
import { api } from "../../api";
import { SignaturePad } from "../authorizations/SignaturePad";
import { ProfileEditor } from "./Profile";
import { I } from "./components";

export type Paper = AuthorizationDocument["kind"];
const names: Record<Paper, string> = {
  information: "LSA 45",
  mandate: "Mandat de gestion",
  procuration: "Procuration",
};
export const labels: Record<string, string> = {
  firstName: "Prénom",
  lastName: "Nom",
  birthDate: "Date de naissance",
  companyName: "Raison sociale",
  registrationNumber: "IDE",
  country: "Pays",
  contactEmail: "E-mail",
  phone: "Téléphone",
  street: "Adresse",
  postalCode: "NPA",
  city: "Localité",
};
function usePaper(me: IdentityMe, id: string, kind: Paper) {
  return useQuery({
    queryKey: ["private", me.user.id, me.session.id, "nitro", id, "authorization", kind],
    queryFn: ({ signal }) => api.authorization(kind, id, { signal }),
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}
export function DocumentsToSign({
  me,
  id,
  open,
  archive = false,
}: {
  me: IdentityMe;
  id: string;
  open: (kind: Paper) => void;
  archive?: boolean;
}) {
  const mandate = usePaper(me, id, "mandate"),
    lsa = usePaper(me, id, "information");
  const entries = [mandate, lsa];
  if (entries.some((q) => q.isPending)) return <small>Documents en cours de chargement…</small>;
  if (entries.every((q) => q.data && Boolean(q.data.signedAt) !== archive)) return null;
  return (
    <div className="sg-group">
      <div className="sub">{archive ? "Documents signés" : "À signer"}</div>
      {entries.map((q, i) => {
        const d = q.data;
        const kind = i ? "information" : "mandate";
        if (!d)
          return (
            <button className="link" key={kind} onClick={() => void q.refetch()}>
              {names[kind]} · Réessayer
            </button>
          );
        if (Boolean(d.signedAt) !== archive) return null;
        return (
          <button key={d.kind} className="row sg-task" onClick={() => open(d.kind)}>
            <span className="tile">
              <I n={i ? "read9" : "pen9"} />
            </span>
            <span className="grow">
              <b>{names[d.kind]}</b>
              <small>
                {d.signedAt
                  ? new Date(d.signedAt).toLocaleDateString("fr-CH")
                  : !d.canSign || !d.values.city
                    ? "À compléter · 2 étapes"
                    : i
                      ? "Devoir d’information"
                      : "Gestion de vos assurances"}
              </small>
            </span>
            <span className={archive ? "sg-signed" : "sg-go"}>{archive ? "Ouvrir" : "Signer"}</span>
          </button>
        );
      })}
    </div>
  );
}
export function Signature({
  me,
  p,
  kind,
  back,
}: {
  me: IdentityMe;
  p: ManagedProfile;
  kind: Paper;
  back: () => void;
}) {
  const q = usePaper(me, p.id, kind);
  const id = q.data?.signatureId;
  const signed = useQuery({
    enabled: !!id,
    queryKey: ["private", me.user.id, me.session.id, "nitro", p.id, "receipt", id],
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) => api.signedAuthorization(id!, { signal }),
  });
  const [edit, setEdit] = useState(false);
  if (q.isError || (id && signed.isError))
    return (
      <div className="content">
        <h3>Document indisponible</h3>
        <button className="outline" onClick={back}>
          Retour
        </button>
      </div>
    );
  if (!q.data || (id && !signed.data))
    return (
      <div role="status" className="content">
        Chargement…
      </div>
    );
  const d = signed.data?.document ?? q.data;
  if (!id && (edit || !d.canSign || !d.values.city))
    return (
      <ProfileEditor
        p={p}
        identity={me}
        back={edit ? () => setEdit(false) : back}
        signing
        ready={() => {
          setEdit(false);
          void q.refetch();
        }}
      />
    );
  return (
    <Reader
      key={d.contentHash + (id ?? "")}
      d={d}
      me={me}
      back={back}
      edit={() => setEdit(true)}
      receipt={signed.data}
      refresh={async () => {
        await q.refetch();
      }}
    />
  );
}
function Reader({
  d,
  me,
  receipt,
  back,
  edit,
  refresh,
}: {
  d: AuthorizationDocument;
  me: IdentityMe;
  receipt: AuthorizationReceipt | undefined;
  back: () => void;
  edit: () => void;
  refresh: () => Promise<void>;
}) {
  const qc = useQueryClient();
  const [drawing, draw] = useState<[number, number][][]>([]);
  const [busy, wait] = useState(false),
    [err, show] = useState(""),
    [name, setName] = useState(d.profileId === "self" ? d.profileName : ""),
    [place, setPlace] = useState(d.values.city ?? ""),
    [step, setStep] = useState(d.profileId !== "self" && !receipt);
  const [text, mode] = useState(false),
    [page, move] = useState(0);
  const scroll = useRef<HTMLDivElement>(null);
  const key = useRef({ data: "", id: "" }),
    sending = useRef(false);
  const part = Math.max(1, Math.ceil(d.sections.length / 2)),
    count = Math.max(1, Math.ceil(d.sections.length / part));
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [page, text]);
  async function send() {
    if (sending.current || receipt) return;
    if (!authorizationDrawingSchema.safeParse(drawing).success) {
      show("Tracez votre signature.");
      return;
    }
    const data = {
      profileId: d.profileId,
      profileRevision: d.profileRevision,
      signerName: name.trim(),
      place: place.trim(),
      representative: d.profileId !== "self",
      contentHash: d.contentHash,
      accepted: true as const,
      drawing,
    };
    const serialized = JSON.stringify(data);
    if (key.current.data !== serialized)
      key.current = { data: serialized, id: crypto.randomUUID() };
    sending.current = true;
    wait(true);
    show("");
    try {
      const r = await api.signAuthorization(d.kind, data, {
        csrfToken: me.csrfToken,
        idempotencyKey: key.current.id,
      });
      qc.setQueryData(
        ["private", me.user.id, me.session.id, "nitro", d.profileId, "receipt", r.id],
        r,
      );
      await refresh();
      await qc.invalidateQueries({
        queryKey: ["private", me.user.id, me.session.id],
      });
    } catch (e) {
      const conflict = (e as { status?: number }).status === 409;
      show(
        conflict
          ? "Document modifié. Relisez-le avant de signer."
          : "Signature non confirmée. Vérifiez vos informations et réessayez.",
      );
      if (conflict) {
        draw([]);
        await refresh();
      }
    } finally {
      sending.current = false;
      wait(false);
    }
  }
  async function download() {
    if (!receipt) return;
    try {
      const { downloadAuthorization } = await import("../authorizations/download-authorization");
      await downloadAuthorization(receipt, {
        signed: "Signé le",
        signer: "Signataire",
        place: "Lieu",
        accepted: "Signé",
        integrity: "Empreinte",
        fields: labels,
      });
    } catch {
      show("Téléchargement indisponible. Réessayez.");
    }
  }
  return (
    <>
      <div className="sg-bar">
        <button
          type="button"
          aria-label="Retour"
          className="sg-icon"
          disabled={busy}
          onClick={back}
        >
          <I n="back" />
        </button>
        <strong>{names[d.kind]}</strong>
        {!receipt && (
          <button className="sg-edit" disabled={busy} onClick={edit}>
            Modifier
          </button>
        )}
      </div>
      {step ? (
        <form
          className="content cv-fields"
          onSubmit={(e) => {
            e.preventDefault();
            setStep(false);
          }}
        >
          <h3>Représenter {d.profileName}</h3>
          <label>
            Nom du représentant
            <input
              required
              minLength={2}
              maxLength={160}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Lieu de signature
            <input required value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <button className="primary" disabled={name.trim().length < 2 || !place.trim()}>
            Signer en tant que représentant
          </button>
        </form>
      ) : (
        <>
          <div className="sg-controls">
            <div className="sg-switch">
              {["Page", "Texte"].map((s, i) => (
                <button key={s} aria-pressed={text === !!i} onClick={() => mode(!!i)}>
                  {s}
                </button>
              ))}
            </div>
            {!text && (
              <div className="sg-pages">
                <button
                  className="sg-icon"
                  aria-label="Page précédente"
                  disabled={!page}
                  onClick={() => move(page - 1)}
                >
                  <I n="left" />
                </button>
                <span>
                  {page + 1} / {count}
                </span>
                <button
                  className="sg-icon"
                  aria-label="Page suivante"
                  disabled={page + 1 === count}
                  onClick={() => move(page + 1)}
                >
                  <I n="right" />
                </button>
              </div>
            )}
          </div>
          <div ref={scroll} className={"scroller sg-view " + (text ? "cv-text" : "cv-paper")}>
            <article className="cv-document">
              <b>CoverView</b>
              <h2>{d.title}</h2>
              <small>{d.organization}</small>
              {(text || !page) && (
                <dl>
                  {Object.entries(d.values).map(([k, v]) => (
                    <div key={k}>
                      <dt>{labels[k] ?? k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {(text ? d.sections : d.sections.slice(part * page, part * (page + 1))).map(
                (s, i) => (
                  <section key={i}>
                    <h4>{s.title}</h4>
                    <p>{s.text}</p>
                  </section>
                ),
              )}
              <small>{d.version}</small>
            </article>
          </div>
          <section className="sg-tray">
            {err && (
              <div className="warn" role="alert">
                {err}
              </div>
            )}
            {receipt ? (
              <>
                <div className="sg-head">
                  <b>Signé le {new Date(receipt.signedAt).toLocaleDateString("fr-CH")}</b>
                </div>
                <button className="primary" onClick={() => void download()}>
                  Télécharger le PDF signé
                </button>
              </>
            ) : (
              <>
                <div className="sg-head">
                  <b>Votre signature</b>
                  <button
                    className="sg-clear"
                    disabled={busy}
                    onClick={() => {
                      draw([]);
                      show("");
                    }}
                  >
                    Effacer
                  </button>
                </div>
                <div className="sg-pad cv-ink">
                  <SignaturePad value={drawing} onChange={draw} disabled={busy} />
                  {!drawing.length && <div className="sg-invite">Signez ici</div>}
                </div>
                <button
                  className="primary sg-send"
                  disabled={busy || !drawing.length}
                  onClick={() => void send()}
                >
                  {busy ? "Envoi…" : "Envoyer"}
                </button>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}
