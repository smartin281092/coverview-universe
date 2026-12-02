import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createSharedPdfClient,
  SharedPdfApiError,
  type SharedPdfInfo,
  type SharedPdfPublic,
  type SignatureZone,
} from "@coverview/api-client/shared-pdf";
import { SignaturePad } from "@coverview/ui/signature-pad";
import { PdfViewer } from "./PdfViewer";
import { sharedPdf as copy } from "../../content/fr/shared-pdf";
const date = (value: string) =>
  new Intl.DateTimeFormat("fr-CH", { dateStyle: "medium", timeZone: "Europe/Zurich" }).format(
    new Date(value),
  );
function errorText(error: unknown) {
  return error instanceof SharedPdfApiError && error.code in copy.errors
    ? copy.errors[error.code as keyof typeof copy.errors]
    : copy.errors.generic;
}
function Dots() {
  return (
    <span className="lsa-processing-dots" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}
function download(bytes: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function PdfSharingEngine({ apiUrl }: { apiUrl: string }) {
  const api = useMemo(() => createSharedPdfClient(apiUrl), [apiUrl]);
  const [csrf, setCsrf] = useState(""),
    [auth, setAuth] = useState("loading"),
    [items, setItems] = useState<SharedPdfInfo[]>([]),
    [cursor, setCursor] = useState<string | null>(null);
  const [document, setDocument] = useState<SharedPdfInfo | null>(null),
    [bytes, setBytes] = useState<ArrayBuffer | null>(null),
    [page, setPage] = useState(1),
    [zone, setZone] = useState<SignatureZone | null>(null);
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const lock = useRef(false),
    uploadCommand = useRef<{ file: File; key: string } | null>(null),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const refresh = useCallback(async () => {
    try {
      const session = await api.session();
      const result = await api.list();
      if (!mounted.current) return;
      setCsrf(session.csrfToken);
      setItems(result.items);
      setCursor(result.nextCursor);
      setAuth("ready");
      setError("");
    } catch (cause) {
      if (!mounted.current) return;
      setAuth(cause instanceof SharedPdfApiError && cause.status === 403 ? "forbidden" : "login");
    }
  }, [api]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  async function action(task: () => Promise<void>, label: string = copy.loading) {
    if (lock.current) return;
    lock.current = true;
    setBusy(label);
    setError("");
    try {
      await task();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy("");
      lock.current = false;
    }
  }
  async function open(item: SharedPdfInfo) {
    await action(async () => {
      const result = ["checking", "rejected"].includes(item.state)
        ? null
        : await api.ownerPdf(item.id, "source");
      setDocument(item);
      setBytes(result);
      setPage(item.zone?.page ?? 1);
      setZone(item.zone);
      setCopied(false);
    });
  }
  async function uploadFile(file: File) {
    if (file.size > 10 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".pdf")) {
      setError(copy.errors.PDF_INVALID);
      return;
    }
    if (uploadCommand.current?.file !== file)
      uploadCommand.current = { file, key: crypto.randomUUID() };
    await action(async () => {
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () =>
          resolve((typeof reader.result === "string" ? reader.result : "").split(",")[1] ?? "");
        reader.readAsDataURL(file);
      });
      const result = await api.upload(file.name, content, csrf, uploadCommand.current!.key);
      const data = result.state === "checking" ? null : await api.ownerPdf(result.id, "source");
      setDocument(result);
      setBytes(data);
      setZone(null);
      setPage(1);
      uploadCommand.current = null;
      await refresh();
    }, copy.uploading);
  }
  useEffect(() => {
    if (document?.state !== "checking" && document?.state !== "received") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await api.item(document.id);
        if (disposed) return;
        setDocument(result);
        if (result.state === "draft") {
          const data = await api.ownerPdf(result.id, "source");
          if (!disposed) setBytes(data);
        }
      } catch (cause) {
        if (!disposed) setError(errorText(cause));
      } finally {
        if (!disposed) timer = setTimeout(() => void poll(), 2500);
      }
    };
    timer = setTimeout(() => void poll(), 1500);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [api, document?.id, document?.state]);
  if (auth === "loading") return <p role="status">{copy.loading}</p>;
  if (auth !== "ready")
    return (
      <section className="pdf-login">
        <h2>{copy.loginTitle}</h2>
        <p>{auth === "forbidden" ? copy.noAccess : copy.loginHelp}</p>
        <div className="lsa-actions">
          <a className="lsa-button" href={api.loginUrl} target="_blank" rel="noopener noreferrer">
            {copy.login} ↗
          </a>
          <button className="lsa-button-secondary" onClick={() => void refresh()}>
            {copy.retry}
          </button>
        </div>
      </section>
    );
  const updateZone = (key: "x" | "y" | "width" | "height", value: number) => {
    if (!zone || !Number.isFinite(value)) return;
    const next = { ...zone, [key]: value / 100 };
    next.width = Math.max(0.05, Math.min(1, next.width));
    next.height = Math.max(0.025, Math.min(1, next.height));
    next.x = Math.max(0, Math.min(1 - next.width, next.x));
    next.y = Math.max(0, Math.min(1 - next.height, next.y));
    setZone(next);
  };
  return (
    <div className="pdf-workspace" aria-busy={!!busy}>
      {busy && (
        <div className="pdf-progress" role="status">
          <Dots />
          <span>{busy}</span>
        </div>
      )}
      {error && (
        <p className="lsa-error" role="alert">
          {error}
        </p>
      )}
      {!document ? (
        <>
          <div className="pdf-upload-card">
            <span className="pdf-upload-icon" aria-hidden="true">
              ↥
            </span>
            <label className="lsa-button pdf-file-label">
              {copy.upload}
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={!!busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadFile(file);
                  event.target.value = "";
                }}
              />
            </label>
            <p>{copy.uploadHelp}</p>
            <small>{copy.uploadDetail}</small>
            {uploadCommand.current && (
              <button
                className="lsa-button-secondary"
                disabled={!!busy}
                onClick={() => void uploadFile(uploadCommand.current!.file)}
              >
                {copy.retry}
              </button>
            )}
          </div>
          <div className="pdf-list-heading">
            <h2>{copy.recent}</h2>
            <button
              className="lsa-button-secondary"
              disabled={!!busy}
              onClick={() => void action(refresh)}
            >
              {copy.refresh}
            </button>
          </div>
          {!items.length && <p>{copy.empty}</p>}
          <ul className="pdf-document-list">
            {items.map((item) => (
              <li key={item.id}>
                <button disabled={!!busy} onClick={() => void open(item)}>
                  <span className="pdf-file-icon" aria-hidden="true">
                    PDF
                  </span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {date(item.createdAt)} · {item.pages} {copy.page.toLowerCase()}
                      {item.pages > 1 ? "s" : ""}
                    </small>
                  </span>
                  <span className={`pdf-status pdf-status-${item.state}`}>
                    {copy.status[item.state]}
                  </span>
                  <span aria-hidden="true">↗</span>
                </button>
                {item.state === "completed" && <small>{copy.email[item.emailState]}</small>}
              </li>
            ))}
          </ul>
          {cursor && (
            <button
              className="lsa-button-secondary"
              disabled={!!busy}
              onClick={() =>
                void action(async () => {
                  const result = await api.list(cursor);
                  setItems((current) => [...current, ...result.items]);
                  setCursor(result.nextCursor);
                })
              }
            >
              {copy.more}
            </button>
          )}
        </>
      ) : (
        <>
          <button
            className="lsa-button-secondary"
            disabled={!!busy}
            onClick={() => {
              setDocument(null);
              setBytes(null);
              void refresh();
            }}
          >
            ← {copy.back}
          </button>
          <div className="pdf-document-title">
            <h2>{document.state === "draft" ? copy.prepare : document.name}</h2>
            <p>{document.state === "draft" ? copy.prepareHelp : copy.status[document.state]}</p>
          </div>
          {document.state === "checking" && (
            <div className="pdf-progress" role="status">
              <Dots />
              {copy.uploading}
            </div>
          )}
          {document.state === "rejected" && (
            <p className="lsa-error" role="alert">
              {copy.rejectedHelp}
            </p>
          )}
          {document.state === "shared" && document.shareUrl && (
            <div className="pdf-share-card">
              <h3>{copy.published}</h3>
              <p>{copy.publishedHelp}</p>
              <label htmlFor="pdf-share-url">{copy.share}</label>
              <input
                id="pdf-share-url"
                readOnly
                value={document.shareUrl}
                onFocus={(event) => event.target.select()}
              />
              <div className="lsa-actions">
                <button
                  className="lsa-button"
                  onClick={() =>
                    void action(async () => {
                      await navigator.clipboard.writeText(document.shareUrl!);
                      setCopied(true);
                    })
                  }
                >
                  {copied ? copy.copied : copy.copy} ↗
                </button>
                <a
                  className="lsa-button-secondary"
                  href={document.shareUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {copy.open}
                </a>
                <button
                  className="lsa-button-secondary"
                  disabled={!!busy}
                  onClick={() =>
                    void action(async () => setDocument(await api.revoke(document.id, csrf)))
                  }
                >
                  {copy.revoke}
                </button>
              </div>
              <small>
                {copy.expires} {date(document.expiresAt!)}
              </small>
            </div>
          )}
          {document.state === "completed" && (
            <div className="pdf-share-card">
              <p>
                {copy.signedOn} {date(document.signedAt!)} · {copy.email[document.emailState]}
              </p>
              <button
                className="lsa-button"
                disabled={!!busy}
                onClick={() =>
                  void action(async () =>
                    download(
                      await api.ownerPdf(document.id, "signed"),
                      document.name.replace(/\.pdf$/i, "-signe.pdf"),
                    ),
                  )
                }
              >
                {copy.download} ↓
              </button>
            </div>
          )}
          {bytes && (
            <PdfViewer
              bytes={bytes}
              page={page}
              onPage={setPage}
              zone={zone}
              onZone={document.state === "draft" ? setZone : undefined}
            />
          )}
          {document.state === "draft" && (
            <div className="pdf-placement-controls">
              <button
                className="lsa-button-secondary"
                disabled={!!busy}
                onClick={() => setZone({ page, x: 0.15, y: 0.75, width: 0.45, height: 0.12 })}
              >
                {copy.defaultZone}
              </button>
              {zone && (
                <fieldset>
                  <legend>
                    {copy.zone} · {copy.page} {zone.page}
                  </legend>
                  <div className="pdf-coordinate-grid">
                    {(["x", "y", "width", "height"] as const).map((key) => (
                      <label key={key}>
                        {copy[key]}
                        <input
                          type="number"
                          min={key === "width" ? 5 : key === "height" ? 2.5 : 0}
                          max={100}
                          step={0.5}
                          value={Number((zone[key] * 100).toFixed(1))}
                          onChange={(event) => updateZone(key, Number(event.target.value))}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <button
                className="lsa-button"
                disabled={!!busy || !zone}
                onClick={() =>
                  void action(async () => {
                    if (zone)
                      setDocument(await api.publish(document.id, zone, document.sourceHash, csrf));
                  }, copy.publishing)
                }
              >
                {copy.publish} ↗
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PdfSignerEngine({ apiUrl }: { apiUrl: string }) {
  const api = useMemo(() => createSharedPdfClient(apiUrl), [apiUrl]);
  const [token] = useState(() =>
    typeof window !== "undefined" ? window.location.hash.slice(1) : "",
  );
  const [document, setDocument] = useState<SharedPdfPublic | null>(null),
    [bytes, setBytes] = useState<ArrayBuffer | null>(null),
    [page, setPage] = useState(1),
    [error, setError] = useState("");
  const [drawing, setDrawing] = useState<[number, number][][]>([]),
    [accepted, setAccepted] = useState(false),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false);
  const lock = useRef(false),
    root = useRef<HTMLDivElement>(null),
    command = useRef<{ key: string; drawing: [number, number][][] } | null>(null);
  const load = useCallback(async () => {
    setError("");
    try {
      if (!token) throw Error("link");
      const info = await api.status(token);
      setDocument(info);
      if (info.state === "shared") {
        setBytes(await api.pdf(token));
        setReady(true);
      }
    } catch (cause) {
      setError(cause instanceof SharedPdfApiError ? errorText(cause) : copy.invalidLink);
    }
  }, [api, token]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (document?.state !== "received") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await api.status(token);
        if (!disposed) {
          setDocument(result);
          setError("");
        }
      } catch (cause) {
        if (!disposed) setError(errorText(cause));
      } finally {
        if (!disposed) timer = setTimeout(() => void poll(), 3000);
      }
    };
    timer = setTimeout(() => void poll(), 1500);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [api, token, document?.state]);
  useEffect(() => {
    const island = root.current?.querySelector(".lsa-signature-island");
    if (!island) return;
    const observer = new ResizeObserver(() =>
      root.current?.style.setProperty(
        "--signature-height",
        `${island.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(island);
    return () => observer.disconnect();
  }, [ready, document?.state]);
  async function sign() {
    if (lock.current || !document) return;
    if (!drawing.length || !accepted) {
      setError(copy.errors.signature);
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    command.current ??= { key: crypto.randomUUID(), drawing };
    try {
      setDocument(
        await api.sign(
          {
            token,
            sourceHash: document.sourceHash,
            drawing: command.current.drawing,
            accepted: true,
          },
          command.current.key,
        ),
      );
    } catch (cause) {
      setError(errorText(cause));
      try {
        const status = await api.status(token);
        if (status.state !== "shared") setDocument(status);
      } catch {
        /* A retry retains the same command and signature. */
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const state = document?.state;
  return (
    <div
      ref={root}
      className={`pdf-recipient ${state === "shared" && ready ? "pdf-recipient-signing" : ""}`}
      aria-busy={busy}
    >
      {error && (
        <div className="lsa-error" role="alert">
          <p>{error}</p>
          {!document && (
            <button className="lsa-button-secondary" onClick={() => void load()}>
              {copy.retry}
            </button>
          )}
        </div>
      )}
      {!document && !error && (
        <div className="pdf-progress" role="status">
          <Dots />
          {copy.previewLoading}
        </div>
      )}
      {state === "received" && (
        <section className="pdf-result" role="status">
          <Dots />
          <h2>{copy.processing}</h2>
          <p>{copy.busyHelp}</p>
        </section>
      )}
      {document && state === "completed" && (
        <section className="pdf-result">
          <span className="pdf-check" aria-hidden="true">
            ✓
          </span>
          <h2>{copy.complete}</h2>
          <p>{copy.completeHelp}</p>
          <small>
            {copy.signedOn} {date(document.signedAt!)}
          </small>
        </section>
      )}
      {state === "failed" && (
        <section className="pdf-result">
          <h2>{copy.status.failed}</h2>
          <p>{copy.failed}</p>
        </section>
      )}
      {document && state === "shared" && (
        <>
          <p className="pdf-recipient-name">
            {document.name} · {document.pages} {copy.page.toLowerCase()}
            {document.pages > 1 ? "s" : ""}
          </p>
          {bytes && <PdfViewer bytes={bytes} page={page} onPage={setPage} zone={document.zone} />}
          {ready && (
            <div className="lsa-signature-island">
              <div className="lsa-signature-pad">
                <SignaturePad
                  value={drawing}
                  onChange={(value) => {
                    setDrawing(value);
                    command.current = null;
                  }}
                  disabled={busy}
                  labels={copy.pad}
                />
              </div>
              <div className="pdf-signature-actions">
                <label className="lsa-consent">
                  <input
                    type="checkbox"
                    checked={accepted}
                    disabled={busy}
                    onChange={(event) => setAccepted(event.target.checked)}
                  />
                  <span>{copy.consent}</span>
                </label>
                <button
                  className="lsa-button"
                  disabled={busy || !drawing.length || !accepted}
                  onClick={() => void sign()}
                >
                  {busy ? (
                    <>
                      <Dots />
                      {copy.processing}
                    </>
                  ) : (
                    <>{copy.sign} ↗</>
                  )}
                </button>
                {error && (
                  <p className="lsa-error" role="alert">
                    {error}
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
