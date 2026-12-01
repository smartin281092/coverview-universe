import { useEffect, useMemo, useRef, useState } from "react";
import { SignaturePad } from "@coverview/ui/signature-pad";
import { createLsa45Client, Lsa45ApiError } from "@coverview/api-client/public-lsa45";
import {
  lsa45IdentitySchema,
  lsa45SubmitSchema,
  lsa45Template,
  type Lsa45Status,
  type Lsa45Submit,
} from "@coverview/api-client/public-lsa45";
import { lsa45 as copy } from "../../content/fr/lsa45";
import documentText from "../../content/fr/lsa45-document.json";

function ProcessingDots() {
  return (
    <span className="lsa-processing-dots" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

export function Lsa45Form({ apiUrl }: { apiUrl: string }) {
  const api = useMemo(() => createLsa45Client(apiUrl), [apiUrl]);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const savedKey = useRef<string | null>(null);
  const [values, setValues] = useState({ fullName: "", email: "" });
  const [drawing, setDrawing] = useState<[number, number][][]>([]);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Lsa45Status | null>(null);
  const [pollError, setPollError] = useState(false);
  const [website, setWebsite] = useState("");
  const [pending, setPending] = useState(false);
  const command = useRef<{ key: string; body: Lsa45Submit } | null>(null);
  const submitting = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const signing = useRef<HTMLDivElement>(null);
  const [zoomPage, setZoomPage] = useState(1);
  const current = copy.steps[step - 1];
  useEffect(() => {
    const root = signing.current;
    const island = root?.querySelector<HTMLElement>(".lsa-signature-island");
    if (!root || !island) return;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--signature-height", island.getBoundingClientRect().height + "px");
    });
    observer.observe(island);
    return () => observer.disconnect();
  }, [step, status?.state]);
  useEffect(() => {
    const controller = new AbortController();
    try {
      savedKey.current = sessionStorage.getItem("coverview-lsa45-command");
    } catch {
      /* Storage may be disabled; in-memory retries remain idempotent. */
    }
    if (savedKey.current && !/^[0-9a-f-]{36}$/i.test(savedKey.current)) savedKey.current = null;
    if (!savedKey.current) {
      setReady(true);
      return () => controller.abort();
    }
    void api
      .recover(savedKey.current, controller.signal)
      .then((result) => setStatus(result))
      .catch((cause) => {
        if (!controller.signal.aborted && !(cause instanceof Lsa45ApiError && cause.status === 404))
          setError(copy.unavailable);
      })
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, [api]);
  useEffect(() => {
    if (step > 0) {
      field.current?.focus();
      if (step === 3) heading.current?.focus();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);
  useEffect(() => {
    if (status?.state !== "received") return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let checks = 0;
    const poll = async () => {
      try {
        const next = await api.status(status.id, controller.signal);
        setStatus(next);
        setPollError(false);
        if (next.state !== "received") return;
      } catch {
        if (controller.signal.aborted) return;
        setPollError(true);
      }
      // Stop autonomous polling after five minutes; the explicit status button remains usable.
      if (++checks < 100 && !controller.signal.aborted) timer = setTimeout(() => void poll(), 3000);
    };
    timer = setTimeout(() => void poll(), 1500);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [api, status?.id, status?.state]);
  function next(event: React.FormEvent) {
    event.preventDefault();
    if (!current) return;
    const schema = lsa45IdentitySchema.shape[current.field];
    if (!schema.safeParse(values[current.field]).success) {
      setError(copy.invalid);
      field.current?.focus();
      return;
    }
    setError("");
    setStep(step + 1);
  }
  async function send() {
    if (submitting.current) return;
    if (!command.current) {
      const body = lsa45SubmitSchema.safeParse({
        ...values,
        version: lsa45Template.version,
        sourceHash: lsa45Template.sha256,
        accepted,
        drawing,
        website,
      });
      if (!body.success) {
        setError(copy.signatureInvalid);
        return;
      }
      command.current = { key: savedKey.current ?? crypto.randomUUID(), body: body.data };
      savedKey.current = command.current.key;
      try {
        sessionStorage.setItem("coverview-lsa45-command", command.current.key);
      } catch {
        /* No PII is persisted in browser storage. */
      }
    }
    submitting.current = true;
    setBusy(true);
    setPending(true);
    setError("");
    try {
      const session = await api.browser();
      if (!session.available) throw new Lsa45ApiError("LSA45_UNAVAILABLE", 503);
      const result = await api.submit(command.current.body, session.csrfToken, command.current.key);
      setStatus(result);
      setDrawing([]);
      setAccepted(false);
    } catch (cause) {
      setError(
        cause instanceof Lsa45ApiError && cause.code === "LSA45_UNAVAILABLE"
          ? copy.unavailable
          : copy.uncertain,
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function check() {
    setBusy(true);
    try {
      if (status) setStatus(await api.status(status.id));
      setPollError(false);
    } catch {
      setPollError(true);
    } finally {
      setBusy(false);
    }
  }
  if (status)
    return (
      <section className="lsa-result" aria-live="polite">
        <div
          className={`lsa-result-symbol ${status.state === "completed" ? "is-complete" : ""}`}
          aria-hidden="true"
        >
          {status.state === "completed" ? (
            "✓"
          ) : status.state === "received" ? (
            <ProcessingDots />
          ) : (
            "!"
          )}
        </div>
        <p className="stage-label">{copy.document}</p>
        <h1>
          {status.state === "completed"
            ? copy.completed
            : status.state === "failed"
              ? copy.failedTitle
              : copy.processing}
        </h1>
        <p>
          {status.state === "completed"
            ? copy.completedHint
            : status.state === "failed"
              ? copy.failed
              : copy.processingHint}
        </p>
        <small>{copy.reference.replace("{id}", status.id)}</small>
        {pollError && <p role="alert">{copy.checkFailed}</p>}
        <div className="lsa-actions">
          {status.state === "received" && (
            <button className="lsa-button" disabled={busy} onClick={() => void check()}>
              {copy.check}
            </button>
          )}
          <a
            className="lsa-button secondary"
            href={status.state === "completed" ? "/" : "/contact"}
          >
            {status.state === "completed" ? copy.home : copy.contact}
          </a>
          {status.state === "completed" && (
            <button
              className="lsa-back"
              onClick={() => {
                savedKey.current = null;
                command.current = null;
                try {
                  sessionStorage.removeItem("coverview-lsa45-command");
                } catch {
                  /* Storage disabled. */
                }
                setValues({ fullName: "", email: "" });
                setStep(0);
                setPending(false);
                setStatus(null);
              }}
            >
              {copy.another}
            </button>
          )}
        </div>
      </section>
    );
  return (
    <>
      <div
        className="lsa-progress"
        aria-label={copy.progress.replace("{current}", String(step + 1))}
      >
        <span style={{ width: `${(step + 1) * 25}%` }} />
      </div>
      {step === 0 ? (
        <div className="lsa-question-shell lsa-welcome">
          <p className="stage-label">{copy.eyebrow}</p>
          <h1>{copy.heading}</h1>
          <button
            className="lsa-button"
            disabled={!ready}
            onClick={() => {
              setError("");
              setStep(1);
            }}
          >
            {copy.start}
          </button>
          {error && (
            <p className="lsa-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : current ? (
        <div className="lsa-question-shell">
          <form className="lsa-question" onSubmit={next} key={step} noValidate>
            <p className="lsa-step-count">{copy.progress.replace("{current}", String(step + 1))}</p>
            <h1>
              <label htmlFor={current.field}>{current.label}</label>
            </h1>
            <p id="lsa-field-hint">{current.hint}</p>
            <input
              ref={field}
              id={current.field}
              name={current.field}
              type={current.field === "email" ? "email" : "text"}
              autoComplete={current.autocomplete}
              inputMode={current.field === "email" ? "email" : "text"}
              maxLength={current.field === "email" ? 254 : 161}
              required
              disabled={!ready}
              value={values[current.field]}
              aria-describedby={`lsa-field-hint${error ? " lsa-error" : ""}`}
              aria-invalid={!!error}
              onChange={(e) => {
                setValues({ ...values, [current.field]: e.target.value });
                setError("");
              }}
            />
            <div className="lsa-honeypot" aria-hidden="true">
              <label htmlFor="lsa-website">{copy.honeypot}</label>
              <input
                id="lsa-website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            {error && (
              <p id="lsa-error" className="lsa-error" role="alert">
                {error}
              </p>
            )}
            <div className="lsa-actions">
              <button className="lsa-button" type="submit" disabled={!ready}>
                {copy.next}
              </button>
              <span className="lsa-enter">{copy.enter}</span>
              {step > 0 && (
                <button
                  className="lsa-back"
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep(step - 1);
                  }}
                >
                  {copy.back}
                </button>
              )}
            </div>
          </form>
          <p className="lsa-privacy">{copy.privacy}</p>
        </div>
      ) : (
        <div className="lsa-signing" ref={signing}>
          <header className="lsa-document-heading">
            <p className="stage-label">{copy.document}</p>
            <h1 ref={heading} tabIndex={-1}>
              {copy.readTitle}
            </h1>
            <p>{copy.readHint}</p>
            <div className="lsa-identity">
              <span>
                {values.fullName} · {values.email}
              </span>
              <button disabled={pending} onClick={() => setStep(1)}>
                {copy.edit}
              </button>
            </div>
          </header>
          <div className="lsa-document-pages">
            {[1, 2].map((page) => (
              <figure key={page}>
                <figcaption>
                  <span>{copy.page.replace("{page}", String(page))}</span>
                  <button
                    onClick={() => {
                      setZoomPage(page);
                      dialog.current?.showModal();
                    }}
                  >
                    {copy.enlarge}
                  </button>
                </figcaption>
                <img
                  src={`/documents/lsa45/page-${page}.webp`}
                  width="1274"
                  height="1800"
                  alt={copy.document}
                  loading={page === 1 ? "eager" : "lazy"}
                />
                <p className="sr-only">{documentText[page - 1]}</p>
              </figure>
            ))}
          </div>
          <a
            className="lsa-original"
            href="/documents/lsa45/original.pdf"
            target="_blank"
            rel="noreferrer"
          >
            {copy.original}
          </a>
          <aside className="lsa-signature-island" aria-label={copy.sign}>
            <div className="lsa-signature-pad">
              <h2>{copy.sign}</h2>
              <p>{copy.signHint}</p>
              <SignaturePad
                value={drawing}
                onChange={setDrawing}
                disabled={pending}
                labels={copy.pad}
              />
            </div>
            <div className="lsa-signature-submit">
              <label className="lsa-consent">
                <input
                  type="checkbox"
                  checked={accepted}
                  disabled={pending}
                  onChange={(e) => setAccepted(e.target.checked)}
                />
                <span>{copy.consent}</span>
              </label>
              <p className="lsa-date">
                {copy.place.replace(
                  "{date}",
                  new Intl.DateTimeFormat("fr-CH", {
                    dateStyle: "long",
                    timeZone: "Europe/Zurich",
                  }).format(new Date()),
                )}
              </p>
              <small>{copy.dateHint}</small>
              {error && (
                <p role="alert" className="lsa-error">
                  {error}
                </p>
              )}
              <button
                className="lsa-button"
                disabled={
                  busy ||
                  (!pending &&
                    (!accepted || !lsa45SubmitSchema.shape.drawing.safeParse(drawing).success))
                }
                onClick={() => void send()}
              >
                {busy && <ProcessingDots />}
                {busy ? copy.sending : pending ? copy.retry : copy.send}
              </button>
            </div>
          </aside>
          <dialog className="lsa-zoom" ref={dialog}>
            <div className="lsa-zoom-bar">
              <span>{copy.page.replace("{page}", String(zoomPage))}</span>
              <button onClick={() => dialog.current?.close()}>{copy.close}</button>
            </div>
            <div className="lsa-zoom-scroll">
              <img
                src={`/documents/lsa45/page-${zoomPage}.webp`}
                alt={copy.document}
                width="1274"
                height="1800"
              />
            </div>
          </dialog>
        </div>
      )}
    </>
  );
}
