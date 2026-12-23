import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { IdentityMe } from "@coverview/api-client";
import type { WalletCommand, WalletThread } from "@coverview/contracts";
import { api } from "../../api";
type Props = { identity: IdentityMe; blocked: boolean; onPending: (v: boolean) => void };
const labels = { open: "À traiter", assigned: "En cours", waiting: "Répondu", resolved: "Clôturé" };
const kinds = {
  chat: "Message",
  help: "Question",
  review: "Audit",
  offer: "Offre",
  change: "Changement",
  claim: "Sinistre",
  assistance: "Assistance",
};
const stamp = (s: string) =>
  new Date(s).toLocaleString("fr-CH", { dateStyle: "short", timeStyle: "short" });
const actions = {
  assign: "Attribution",
  reopen: "Réouverture",
  resolve: "Clôture",
  create: "Demande",
  reply: "Réponse",
};
export function WalletPending({ identity, blocked }: Pick<Props, "identity" | "blocked">) {
  const counter = useQuery({
    queryKey: ["private", identity.user.id, identity.session.id, "wallet-inbox", "pending-count"],
    enabled: !blocked,
    retry: false,
    gcTime: 0,
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
    queryFn: ({ signal }) => api.adminWalletPending({ signal }),
  });
  const n = counter.data?.count ?? 0;
  return (
    <span aria-live="polite">
      {!blocked && n > 0 ? (
        <span
          className="ml-1 inline-flex rounded-full bg-foreground px-2 text-background"
          aria-label={n + " à traiter"}
        >
          {n}
        </span>
      ) : null}
    </span>
  );
}
export function WalletInbox({ identity, blocked, onPending }: Props) {
  const [id, select] = useState(""),
    [offset, page] = useState(0),
    [status, filter] = useState<keyof typeof labels | undefined>();
  const [writing, busy] = useState(false),
    [message, write] = useState(""),
    [notice, notify] = useState("");
  const key = useRef<string>(""),
    previous = useRef(""),
    lock = useRef(false),
    version = useRef(0);
  const qc = useQueryClient();
  const root = ["private", identity.user.id, identity.session.id, "wallet-inbox"];
  const common = {
    gcTime: 0,
    enabled: !blocked,
    retry: false,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  };
  const list = useQuery({
    ...common,
    queryKey: [...root, status, offset],
    queryFn: ({ signal }) => api.adminWalletThreads({ status, offset }, { signal }),
  });
  const [beforeVersion, historyBefore] = useState<number>();
  const detail = useQuery({
    ...common,
    enabled: !blocked && !!id,
    queryKey: [...root, id, beforeVersion],
    queryFn: ({ signal }) => api.adminWalletThread({ id, beforeVersion }, { signal }),
  });
  const t = detail.data;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [id, t?.revision]);
  function move(run: () => void) {
    if (
      writing ||
      blocked ||
      (message.trim() && !window.confirm("Abandonner la réponse en cours ?"))
    )
      return;
    write("");
    notify("");
    version.current = 0;
    historyBefore(undefined);
    run();
  }
  async function attachment(thread: WalletThread) {
    if (blocked || !thread.documentId || !thread.userId || lock.current) return;
    notify("");
    try {
      const file = await api.downloadAdminDocument(
        thread.userId,
        thread.profileId,
        thread.documentId,
      );
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      const types: Record<string, string> = {
        "application/pdf": "pdf",
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
        "image/heic": "heic",
      };
      link.download = "piece-" + thread.documentId + "." + (types[file.type] ?? "bin");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      notify("Pièce indisponible. Vérifiez les droits et le statut du document.");
    }
  }
  async function send(thread: WalletThread, action: WalletCommand["action"]) {
    if (lock.current || blocked) return;
    const revision = action === "reply" && version.current ? version.current : thread.revision;
    const payload: WalletCommand =
      action === "reply"
        ? { action, id: thread.id, revision, message: message.trim() }
        : { action, id: thread.id, revision };
    if (previous.current !== JSON.stringify(payload)) {
      previous.current = JSON.stringify(payload);
      key.current = crypto.randomUUID();
    }
    lock.current = true;
    busy(true);
    onPending(true);
    notify("");
    try {
      await api.adminWalletCommand(payload, {
        csrfToken: identity.csrfToken,
        idempotencyKey: key.current,
      });
      write("");
      version.current = 0;
      notify(action === "reply" ? "Réponse enregistrée." : "Dossier actualisé.");
    } catch (e) {
      if ((e as { status?: number }).status === 409) {
        notify("Dossier modifié. Relisez le fil avant de renvoyer.");
        version.current = 0;
      } else notify("Envoi non confirmé. Votre texte est conservé.");
    } finally {
      await qc.invalidateQueries({ queryKey: root });
      busy(false);
      lock.current = false;
      onPending(false);
    }
  }
  if (blocked) return <p>Accès suspendu</p>;
  const link = "rounded-xl border px-3 py-2 text-sm disabled:opacity-50";
  return (
    <section
      aria-label="Demandes Wallet"
      className="grid gap-5 md:grid-cols-[minmax(15rem,1fr)_2fr] ph-no-capture"
    >
      <div className="min-w-0 space-y-2">
        <select
          aria-label="Statut"
          className={link}
          value={status ?? ""}
          onChange={(e) =>
            move(() => {
              filter((e.target.value || undefined) as typeof status);
              page(0);
              select("");
            })
          }
        >
          <option value="">Tous les dossiers</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {list.isPending ? (
          <p>Chargement…</p>
        ) : list.isError ? (
          <p role="alert">Liste indisponible</p>
        ) : !list.data.items.length ? (
          <p>Aucune demande</p>
        ) : (
          list.data.items.map((r) => (
            <button
              className="block w-full rounded-xl border p-3 text-left aria-pressed:bg-muted"
              key={r.id}
              aria-pressed={id === r.id}
              onClick={() => move(() => select(r.id))}
            >
              <span className="text-xs">
                {kinds[r.kind]} · {labels[r.status]}
              </span>
              <strong className="block break-words">{r.profileName}</strong>
              <span className="block break-words">{r.subject}</span>
              <small>{stamp(r.updatedAt)}</small>
            </button>
          ))
        )}
        {offset > 0 && (
          <button className={link} onClick={() => move(() => page(Math.max(0, offset - 30)))}>
            Précédents
          </button>
        )}
        {list.data?.nextOffset != null && (
          <button className={link} onClick={() => move(() => page(offset + 30))}>
            Suivants
          </button>
        )}
      </div>
      {!id ? (
        <p>Choisissez une demande.</p>
      ) : detail.isError ? (
        <p role="alert">Fil indisponible</p>
      ) : !t ? (
        <p>Chargement…</p>
      ) : (
        <article className="min-w-0 space-y-3">
          <h2 className="text-xl font-medium">
            {t.profileName} · {t.subject}
          </h2>
          <p>
            {kinds[t.kind]} · {labels[t.status]}{" "}
            {t.owned ? "· À moi" : t.assigned ? "· Attribué" : ""}
          </p>
          {t.occurredOn && <p>Événement du {t.occurredOn}</p>}
          {t.userId && (
            <a
              className="underline"
              href={
                "/users/" +
                encodeURIComponent(t.userId) +
                "?profile=" +
                encodeURIComponent(t.profileId)
              }
            >
              Dossier client
            </a>
          )}
          {t.policyId && <p className="break-all text-xs">Réf. contrat · {t.policyId}</p>}
          {t.documentId && t.userId && (
            <button
              type="button"
              className="underline"
              disabled={writing || blocked}
              onClick={() => void attachment(t)}
            >
              Télécharger la pièce jointe
            </button>
          )}
          <div ref={scroller} role="log" className="max-h-[48vh] space-y-3 overflow-auto">
            {(t.events[0]?.version ?? 0) > 1 && (
              <button
                className={link}
                onClick={() => move(() => historyBefore(t.events[0]?.version))}
              >
                Messages précédents
              </button>
            )}
            {t.events.map((e) => (
              <div className="rounded-xl bg-muted p-3" key={e.version}>
                <small>
                  {e.author === "admin" ? "CoverView" : "Client"} · {actions[e.action]} ·{" "}
                  {stamp(e.at)}
                </small>
                {e.message && <p className="whitespace-pre-wrap break-words">{e.message}</p>}
              </div>
            ))}
          </div>
          <p aria-live="polite">{notice}</p>
          {beforeVersion ? (
            <button className={link} onClick={() => historyBefore(undefined)}>
              Derniers messages
            </button>
          ) : t.status === "resolved" ? (
            <button className={link} disabled={writing} onClick={() => void send(t, "reopen")}>
              Rouvrir
            </button>
          ) : (
            <>
              {!t.owned && (
                <button className={link} disabled={writing} onClick={() => void send(t, "assign")}>
                  {t.assigned ? "Reprendre" : "M’attribuer"}
                </button>
              )}
              {(!t.assigned || t.owned) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (message.trim()) void send(t, "reply");
                  }}
                >
                  <textarea
                    aria-label="Votre réponse"
                    placeholder="Votre réponse"
                    value={message}
                    maxLength={4000}
                    className="block w-full rounded-xl border p-3"
                    disabled={writing}
                    onChange={(e) => {
                      if (!message) version.current = t.revision;
                      write(e.target.value);
                    }}
                  />
                  <div className="mt-3 flex justify-between">
                    <button
                      className={link}
                      type="button"
                      disabled={writing || !!message.trim()}
                      onClick={() => void send(t, "resolve")}
                    >
                      Clôturer
                    </button>
                    <button
                      className="rounded-full bg-black px-5 py-2 text-white disabled:opacity-50"
                      disabled={writing || !message.trim()}
                    >
                      Répondre
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </article>
      )}
    </section>
  );
}
