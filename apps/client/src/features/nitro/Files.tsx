import { useState, useRef, useEffect } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { IdentityMe } from "@coverview/api-client";
import { api } from "../../api";
import { Row, I } from "./components";
import { DocumentsToSign, type Paper } from "./Signature";

export function Upload({
  id,
  me,
  done,
  title = "Importer un document",
  sub = "Photo, PDF ou courrier reçu",
}: {
  id: string;
  me: IdentityMe;
  done: (id: string) => void;
  title?: string;
  sub?: string;
}) {
  const field = useRef<HTMLInputElement>(null);
  const cache = useQueryClient();
  const cmd = useRef<{ file: File; key: string; id?: string } | null>(null);
  const [stage, setStage] = useState(""),
    [err, error] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function upload(file: File) {
    if (active.current) return;
    if (!file.size || file.size > 20 * 1024 * 1024) {
      error("Fichier vide ou supérieur à 20 Mo.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    error("");
    if (cmd.current?.file !== file) cmd.current = { file, key: crypto.randomUUID() };
    const attempt = cmd.current;
    const opts = {
      csrfToken: me.csrfToken,
      idempotencyKey: attempt.key,
      signal: controller.signal,
    };
    try {
      if (!attempt.id) {
        setStage("Préparation…");
        const checksum = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())),
          (v) => v.toString(16).padStart(2, "0"),
        ).join("");
        const doc = await api.createDocument(
          {
            profileId: id,
            detectProfile: false,
            name: file.name,
            size: file.size,
            mime: file.type || "application/octet-stream",
            checksum,
            analysisRequested: true,
          },
          opts,
        );
        attempt.id = doc.id;
      }
      setStage("Envoi…");
      await api.uploadDocument(attempt.id, file, opts);
      if (controller.signal.aborted) return;
      cmd.current = null;
      await cache.invalidateQueries({
        queryKey: ["private", me.user.id, me.session.id],
      });
      if (!controller.signal.aborted) done(attempt.id);
    } catch {
      if (!controller.signal.aborted) error("Import non confirmé. Vérifiez le fichier.");
    } finally {
      active.current = null;
      setStage("");
    }
  }
  return (
    <>
      <input
        hidden
        ref={field}
        aria-label="Choisir un fichier"
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/heic,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
      <Row
        icon="scan"
        focus
        title={stage || title}
        sub={sub}
        run={() => {
          if (!stage) field.current?.click();
        }}
      />
      {err && (
        <p role="alert" className="warn">
          {err}{" "}
          {cmd.current && (
            <button
              className="link"
              onClick={() => {
                if (cmd.current) void upload(cmd.current.file);
              }}
            >
              Réessayer
            </button>
          )}
        </p>
      )}
    </>
  );
}
export function Files({
  id,
  me,
  open,
  sign,
}: {
  id: string;
  me: IdentityMe;
  open: (id: string) => void;
  sign: (kind: Paper) => void;
}) {
  const [filter, set] = useState("Tous"),
    [term, search] = useState(""),
    [show, display] = useState(false),
    [added, add] = useState("");
  const results = useInfiniteQuery({
    queryKey: ["private", me.user.id, me.session.id, "nitro", id, "documents"],
    gcTime: 0,
    retry: false,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api.documents(pageParam, { signal }, { profileId: id, scope: "profile" }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    refetchInterval: (q) =>
      q.state.data?.pages.some((p) =>
        p.documents.some((d) => ["queued", "reading", "scanning", "pending"].includes(d.state)),
      )
        ? 5000
        : false,
  });
  const docs = results.data?.pages.flatMap((p) => p.documents) ?? [];
  const shown = docs.filter((d) => {
    const name = [d.name, d.title].join(" ").toLocaleLowerCase("fr");
    return (
      name.includes(term.toLocaleLowerCase("fr")) &&
      (filter === "Tous" ||
        (filter === "Polices" && (d.category === "insurance" || d.category === "pension")) ||
        (filter === "Identité" && d.category === "identity") ||
        (filter === "Fiscalité" && /fisc|impôt|tax/.test(name)) ||
        (filter === "Courrier" && d.category === "correspondence"))
    );
  });
  return (
    <>
      <div className="bar">
        <h2>Documents</h2>
        <button
          className="icon"
          aria-label="Rechercher"
          onClick={() => {
            display(!show);
            search("");
          }}
        >
          <I n="search" />
        </button>
      </div>
      {show && (
        <div className="cv-fields">
          <input
            aria-label="Rechercher un document"
            type="search"
            value={term}
            onChange={(e) => search(e.target.value)}
            placeholder="Rechercher…"
          />
        </div>
      )}
      <Upload id={id} me={me} done={add} />
      {added && <small role="status">Document reçu · contrôle en cours</small>}
      <div className="chips">
        {["Tous", "Polices", "Fiscalité", "Identité", "Courrier"].map((k) => (
          <button key={k} className={filter === k ? "on" : ""} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      {results.isPending ? (
        <p>Chargement…</p>
      ) : results.isError ? (
        <button className="link" onClick={() => void results.refetch()}>
          Réessayer
        </button>
      ) : shown.length ? (
        shown.map((d) => (
          <Row
            icon="file"
            key={d.id}
            title={d.title || d.name}
            sub={
              d.state === "ready"
                ? new Date(d.createdAt).toLocaleDateString("fr-CH")
                : d.state === "quarantined"
                  ? "En quarantaine"
                  : d.state === "failed"
                    ? "Échec du traitement"
                    : "En cours"
            }
            run={() => open(d.id)}
          />
        ))
      ) : (
        <p>Aucun document affiché</p>
      )}
      {results.hasNextPage && (
        <button
          className="outline"
          disabled={results.isFetchingNextPage}
          onClick={() => void results.fetchNextPage()}
        >
          Charger la suite
        </button>
      )}
      {filter === "Tous" && !term && <DocumentsToSign me={me} id={id} open={sign} archive />}
    </>
  );
}
