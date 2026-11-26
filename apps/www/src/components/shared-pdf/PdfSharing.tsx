import { useEffect, useState } from "react";
import { sharedPdf as copy } from "../../content/fr/shared-pdf";
export function PdfSharing({ apiUrl, mode }: { apiUrl: string; mode: "prepare" | "sign" }) {
  const [Engine, setEngine] = useState<((props: { apiUrl: string }) => React.JSX.Element) | null>(
      null,
    ),
    [error, setError] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let disposed = false;
    setError(false);
    void import("./PdfSharingEngine")
      .then((module) => {
        if (!disposed)
          setEngine(() => (mode === "prepare" ? module.PdfSharingEngine : module.PdfSignerEngine));
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
    };
  }, [mode, attempt]);
  return (
    <div className="pdf-flow ph-no-capture">
      <header className="pdf-heading">
        <p className="stage-label">{copy.brand}</p>
        <h1>{mode === "prepare" ? copy.title : copy.signerTitle}</h1>
        <p>{mode === "prepare" ? copy.description : copy.signerDescription}</p>
      </header>
      {Engine ? (
        <Engine apiUrl={apiUrl} />
      ) : error ? (
        <div role="alert">
          <p>{copy.loadError}</p>
          <button className="lsa-button" onClick={() => setAttempt(attempt + 1)}>
            {copy.retry}
          </button>
        </div>
      ) : (
        <p role="status">{copy.loading}</p>
      )}
    </div>
  );
}
