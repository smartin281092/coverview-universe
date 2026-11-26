import { useEffect, useRef, useState } from "react";
import type { HealthTerminationDetails } from "@coverview/api-client/health-termination";
import { healthTermination as copy } from "../../content/fr/health-termination";
import { TerminationLetter } from "./TerminationLetter";
import { swissToday } from "./letter";

type TextField = keyof typeof copy.fields;
const fieldsByStep: TextField[][] = [
  [],
  ["fullName"],
  ["street", "postalCode", "city", "email"],
  ["insurer", "policyNumber", "insurerStreet", "insurerPostalCode", "insurerCity"],
  ["place"],
];
const autocomplete: Partial<Record<TextField, string>> = {
  fullName: "name",
  street: "address-line1",
  postalCode: "postal-code",
  city: "address-level2",
  email: "email",
};
const maxLengths: Record<TextField, number> = {
  fullName: 120,
  street: 100,
  postalCode: 4,
  city: 60,
  email: 254,
  insurer: 100,
  insurerStreet: 100,
  insurerPostalCode: 4,
  insurerCity: 60,
  policyNumber: 60,
  place: 60,
};

export function HealthTerminationForm({ apiUrl }: { apiUrl: string }) {
  const [InsurerLookup, setInsurerLookup] = useState<
    (typeof import("./InsurerLookup"))["InsurerLookup"] | null
  >(null);
  const [today] = useState(() => swissToday());
  const year = Number(today.slice(0, 4));
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [values, setValues] = useState<HealthTerminationDetails>({
    fullName: "",
    street: "",
    postalCode: "",
    city: "",
    email: "",
    insurer: "",
    insurerStreet: "",
    insurerPostalCode: "",
    insurerCity: "",
    policyNumber: "",
    terminationDate: `${year + (today.slice(5) > "11-30" ? 1 : 0)}-12-31`,
    ordinaryModelConfirmed: false,
    place: "",
  });
  const [issuedOn, setIssuedOn] = useState(today);
  const [drawing, setDrawing] = useState<[number, number][][]>([]);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<TextField, string>>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [SignaturePad, setSignaturePad] = useState<
    (typeof import("@coverview/ui/signature-pad"))["SignaturePad"] | null
  >(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  const june = values.terminationDate.endsWith("06-30");
  const deadline = `${values.terminationDate.slice(0, 4)}-${june ? "03-31" : "11-30"}`;
  useEffect(() => {
    mounted.current = true;
    setReady(true);
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(
    () => () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    },
    [downloadUrl],
  );
  useEffect(() => {
    const island = root.current?.querySelector(".lsa-signature-island");
    if (!island) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        root.current?.style.setProperty(
          "--signature-height",
          `${entry.target.getBoundingClientRect().height}px`,
        );
    });
    observer.observe(island);
    return () => observer.disconnect();
  }, [step]);
  useEffect(() => {
    if (step > 0) {
      const element =
        step < 5
          ? root.current?.querySelector<HTMLElement>("input, select")
          : root.current?.querySelector<HTMLElement>("h1");
      element?.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  function update(field: TextField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setError("");
  }
  async function next(event: React.FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setChecking(true);
    try {
      const { healthTerminationDetailsSchema } =
        await import("@coverview/api-client/health-termination");
      const nextErrors: Partial<Record<TextField, string>> = {};
      const normalized = { ...values };
      for (const field of fieldsByStep[step] ?? []) {
        normalized[field] = values[field].trim();
        if (!healthTerminationDetailsSchema.shape[field].safeParse(normalized[field]).success)
          nextErrors[field] = copy.fields[field].invalid;
      }
      setValues(normalized);
      setErrors(nextErrors);
      setError("");
      const invalid = Object.keys(nextErrors)[0];
      if (invalid) {
        root.current?.querySelector<HTMLInputElement>(`#termination-${invalid}`)?.focus();
        return;
      }
      if (step === 2) {
        const lookup = await import("./InsurerLookup");
        setInsurerLookup(() => lookup.InsurerLookup);
      }
      if (step === 4) {
        if (normalized.terminationDate <= swissToday()) {
          setError(copy.pastError);
          return;
        }
        if (june && !values.ordinaryModelConfirmed) {
          setError(copy.juneError);
          return;
        }
        const pad = await import("@coverview/ui/signature-pad");
        setSignaturePad(() => pad.SignaturePad);
        setIssuedOn(swissToday());
      }
      if (step === 3 && !values.place)
        setValues((current) => ({ ...current, place: current.city }));
      setStep(step + 1);
    } catch {
      setError(copy.stepError);
    } finally {
      lock.current = false;
      if (mounted.current) setChecking(false);
    }
  }
  function edit() {
    if (busy) return;
    setDrawing([]);
    setAccepted(false);
    setDownloadUrl("");
    setDownloaded(false);
    setError("");
    setStep(1);
  }
  async function generate() {
    if (lock.current) return;
    // A letter left open overnight must be reviewed again with today's date.
    if (issuedOn !== swissToday()) {
      setIssuedOn(swissToday());
      setDrawing([]);
      setAccepted(false);
      setError(copy.dateRefreshed);
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { healthTerminationSchema } = await import("@coverview/api-client/health-termination");
      const parsed = healthTerminationSchema.safeParse({ ...values, issuedOn, drawing, accepted });
      if (!parsed.success) {
        setError(copy.signatureError);
        return;
      }
      const { createTerminationPdf } = await import("./pdf");
      const blob = await createTerminationPdf(parsed.data);
      if (!mounted.current) return;
      setDownloadUrl(URL.createObjectURL(blob));
      setStep(6);
    } catch (cause) {
      if (mounted.current)
        setError(
          cause instanceof Error && cause.message === "PDF_CHARACTER_UNSUPPORTED"
            ? copy.characterError
            : copy.generationError,
        );
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function field(id: TextField) {
    const content = copy.fields[id];
    return (
      <div key={id} className={`termination-field termination-field-${id}`}>
        <label htmlFor={`termination-${id}`}>{content.label}</label>
        <input
          id={`termination-${id}`}
          name={id}
          type={id === "email" ? "email" : "text"}
          inputMode={id.toLowerCase().includes("postalcode") ? "numeric" : undefined}
          autoComplete={autocomplete[id] ?? "off"}
          autoCapitalize={id === "email" ? "none" : "words"}
          spellCheck={false}
          readOnly={checking}
          required={id !== "email"}
          maxLength={maxLengths[id]}
          placeholder={content.placeholder}
          value={values[id]}
          onChange={(event) => update(id, event.target.value)}
          aria-invalid={Boolean(errors[id])}
          aria-describedby={errors[id] ? `termination-error-${id}` : undefined}
        />
        {errors[id] && (
          <p id={`termination-error-${id}`} className="lsa-error" role="alert">
            {errors[id]}
          </p>
        )}
      </div>
    );
  }

  return (
    <div ref={root} className="termination-flow ph-no-capture">
      {step > 0 && step < 6 && (
        <div
          className="lsa-progress"
          role="progressbar"
          aria-label={copy.progress.replace("{step}", String(step))}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={step}
        >
          <span style={{ width: `${step * 20}%` }} />
        </div>
      )}
      {step === 0 && (
        <section className="lsa-question-shell termination-intro">
          <p className="stage-label">{copy.eyebrow}</p>
          <h1>{copy.heading}</h1>
          <p className="contact-lead">{copy.introduction}</p>
          <div className="lsa-actions">
            <button
              type="button"
              className="lsa-button"
              disabled={!ready}
              onClick={() => setStep(1)}
            >
              {copy.start}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          <p className="termination-scope">{copy.scope}</p>
          <p className="lsa-privacy">{copy.privacy}</p>
        </section>
      )}
      {step > 0 && step < 5 && (
        <section className="lsa-question-shell">
          <p className="stage-label">{copy.progress.replace("{step}", String(step))}</p>
          <form
            noValidate
            onSubmit={(event) => void next(event)}
            className="lsa-question"
            key={step}
            aria-busy={checking}
          >
            <h1>{copy.steps[step - 1]!.title}</h1>
            <p>{copy.steps[step - 1]!.help}</p>
            {step === 4 && (
              <>
                <div className="termination-date-controls">
                  <div className="termination-field">
                    <label htmlFor="termination-period">{copy.period}</label>
                    <select
                      id="termination-period"
                      value={june ? "06-30" : "12-31"}
                      onChange={(event) => {
                        setError("");
                        setValues((current) => ({
                          ...current,
                          terminationDate: `${current.terminationDate.slice(0, 4)}-${event.target.value}`,
                          ordinaryModelConfirmed: false,
                        }));
                      }}
                    >
                      <option value="12-31">{copy.annual}</option>
                      <option value="06-30">{copy.midyear}</option>
                    </select>
                  </div>
                  <div className="termination-field">
                    <label htmlFor="termination-year">{copy.year}</label>
                    <select
                      id="termination-year"
                      value={values.terminationDate.slice(0, 4)}
                      onChange={(event) => {
                        setError("");
                        setValues((current) => ({
                          ...current,
                          terminationDate: `${event.target.value}-${june ? "06-30" : "12-31"}`,
                        }));
                      }}
                    >
                      {[year, year + 1, year + 2].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {june && (
                  <label className="lsa-consent termination-eligibility">
                    <input
                      type="checkbox"
                      checked={values.ordinaryModelConfirmed}
                      onChange={(event) => {
                        setError("");
                        setValues((current) => ({
                          ...current,
                          ordinaryModelConfirmed: event.target.checked,
                        }));
                      }}
                    />
                    {copy.juneConfirmation}
                  </label>
                )}
                <p className="termination-note">{june ? copy.juneDeadline : copy.annualDeadline}</p>
                {today > deadline && (
                  <p className="termination-warning" role="status">
                    {copy.deadlinePassed}
                  </p>
                )}
              </>
            )}
            <div className={`termination-fields ${step === 1 ? "is-name" : ""}`}>
              {(fieldsByStep[step] ?? []).map((id) =>
                id === "insurer" && InsurerLookup ? (
                  <InsurerLookup
                    key={id}
                    apiUrl={apiUrl}
                    value={values.insurer}
                    onChange={(insurer) =>
                      setValues((current) => ({
                        ...current,
                        insurer,
                        insurerStreet: "",
                        insurerPostalCode: "",
                        insurerCity: "",
                      }))
                    }
                    onSelect={(contact) => {
                      setValues((current) => ({
                        ...current,
                        insurer: contact.name,
                        insurerStreet: contact.street,
                        insurerPostalCode: contact.postalCode,
                        insurerCity: contact.city,
                      }));
                      setErrors({});
                    }}
                  />
                ) : (
                  field(id)
                ),
              )}
            </div>
            {error && (
              <p className="lsa-error" role="alert">
                {error}
              </p>
            )}
            <div className="lsa-actions">
              <button type="submit" className="lsa-button" disabled={checking}>
                {copy.next}
                <span aria-hidden="true">↗</span>
              </button>
              <span className="lsa-enter">{copy.enter}</span>
              <button
                type="button"
                className="lsa-button-secondary lsa-back"
                disabled={checking}
                onClick={() => {
                  setErrors({});
                  setError("");
                  setStep(step - 1);
                }}
              >
                {copy.back}
              </button>
            </div>
          </form>
        </section>
      )}
      {step === 5 && (
        <section className="lsa-signing termination-signing" aria-busy={busy}>
          <header className="lsa-document-heading">
            <p className="stage-label">{copy.progress.replace("{step}", "5")}</p>
            <h1 tabIndex={-1}>{copy.reviewHeading}</h1>
            <p>{copy.reviewHelp}</p>
            <button type="button" className="lsa-button-secondary" onClick={edit} disabled={busy}>
              {copy.edit}
            </button>
          </header>
          <TerminationLetter values={values} issuedOn={issuedOn} drawing={drawing} />
          <div className="lsa-signature-island">
            <div className="lsa-signature-pad">
              <h2>{copy.sign}</h2>
              <p>{copy.signHelp}</p>
              {SignaturePad && (
                <SignaturePad
                  value={drawing}
                  onChange={(value) => {
                    setDrawing(value);
                    setError("");
                  }}
                  labels={copy.pad}
                  disabled={busy}
                />
              )}
            </div>
            <div className="lsa-signature-submit">
              <label className="lsa-consent">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  disabled={busy}
                />
                {copy.consent}
              </label>
              <button
                type="button"
                className="lsa-button"
                onClick={() => void generate()}
                disabled={busy || !drawing.length || !accepted}
              >
                {busy ? (
                  <>
                    <span className="lsa-processing-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    {copy.generating}
                  </>
                ) : (
                  copy.generate
                )}
              </button>
              <small>{copy.privacy}</small>
              {error && (
                <p className="lsa-error" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>
        </section>
      )}
      {step === 6 && (
        <section className="lsa-result termination-result">
          <div className="lsa-result-symbol is-complete" aria-hidden="true">
            ✓
          </div>
          <p className="stage-label">{copy.eyebrow}</p>
          <h1 tabIndex={-1}>{copy.successHeading}</h1>
          <p>{copy.successText}</p>
          <div className="lsa-actions">
            <a
              className="lsa-button"
              href={downloadUrl}
              download={`resiliation-assurance-maladie-${values.terminationDate}.pdf`}
              onClick={() => setDownloaded(true)}
            >
              {downloaded ? copy.downloadAgain : copy.download}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
          <p className="termination-download-status" role="status">
            {downloaded ? copy.downloaded : ""}
          </p>
          <div className="termination-delivery">
            <h2>{copy.deliveryHeading}</h2>
            {copy.delivery.map((text) => (
              <p key={text}>{text}</p>
            ))}
            <a href={copy.rulesUrl} target="_blank" rel="noopener noreferrer">
              {copy.rules} ↗
            </a>
          </div>
          <button type="button" className="lsa-button-secondary" onClick={edit}>
            {copy.edit}
          </button>
        </section>
      )}
    </div>
  );
}
