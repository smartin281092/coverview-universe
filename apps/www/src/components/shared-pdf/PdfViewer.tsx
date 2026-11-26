import { useEffect, useRef, useState } from "react";
import type { SignatureZone } from "@coverview/api-client/shared-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { sharedPdf as copy } from "../../content/fr/shared-pdf";
export function PdfViewer({
  bytes,
  page,
  onPage,
  zone,
  onZone,
}: {
  bytes: ArrayBuffer;
  page: number;
  onPage: (page: number) => void;
  zone: SignatureZone | null;
  onZone?: ((zone: SignatureZone) => void) | undefined;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    area = useRef<HTMLDivElement>(null),
    start = useRef<{ x: number; y: number } | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null),
    [error, setError] = useState(false),
    [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<SignatureZone | null>(null);
  useEffect(() => {
    let disposed = false;
    let loading: ReturnType<(typeof import("pdfjs-dist"))["getDocument"]> | undefined;
    setPdf(null);
    setError(false);
    setReady(false);
    void Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")])
      .then(([library, worker]) => {
        if (disposed) return;
        library.GlobalWorkerOptions.workerSrc = worker.default;
        loading = library.getDocument({
          data: new Uint8Array(bytes.slice(0)),
          stopAtErrors: true,
          useSystemFonts: true,
        });
        return loading.promise;
      })
      .then((result) => {
        if (result && !disposed) setPdf(result);
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
      if (loading) void loading.destroy();
    };
  }, [bytes]);
  useEffect(() => {
    if (!pdf) return;
    let disposed = false;
    let task: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    setReady(false);
    setError(false);
    void pdf
      .getPage(page)
      .then(async (sheet) => {
        const target = canvas.current;
        if (disposed || !target) return;
        const viewport = sheet.getViewport({ scale: 1 });
        const scale = Math.min(2, 1400 / viewport.width, 2000 / viewport.height);
        const view = sheet.getViewport({ scale });
        target.width = view.width;
        target.height = view.height;
        task = sheet.render({ canvas: target, viewport: view });
        await task.promise;
        if (!disposed) setReady(true);
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
      task?.cancel();
    };
  }, [pdf, page]);
  const displayed = draft ?? (zone?.page === page ? zone : null);
  function position(event: React.PointerEvent) {
    const box = area.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    };
  }
  return (
    <div className="pdf-viewer">
      <div className="pdf-page-controls">
        <button
          type="button"
          aria-label={copy.previous}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          ←
        </button>
        <label>
          {copy.page}{" "}
          <select
            aria-label={copy.page}
            value={page}
            onChange={(event) => onPage(Number(event.target.value))}
          >
            {Array.from({ length: pdf?.numPages ?? page }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>{" "}
          / {pdf?.numPages ?? "—"}
        </label>
        <button
          type="button"
          aria-label={copy.next}
          disabled={!pdf || page >= pdf.numPages}
          onClick={() => onPage(page + 1)}
        >
          →
        </button>
      </div>
      {!ready && !error && <p role="status">{copy.previewLoading}</p>}
      {error && <p role="alert">{copy.previewError}</p>}
      <div
        ref={area}
        className={`pdf-sheet ${onZone ? "pdf-sheet-edit" : ""}`}
        style={{ visibility: ready ? "visible" : "hidden" }}
      >
        <canvas ref={canvas} aria-label={copy.preview} />
        {ready && (
          <div
            className="pdf-overlay"
            role={onZone ? "application" : undefined}
            tabIndex={onZone ? 0 : undefined}
            aria-label={onZone ? copy.zoneLabel : copy.zone}
            aria-description={onZone ? copy.zoneKeyboard : undefined}
            onPointerDown={(event) => {
              if (!onZone || event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              start.current = position(event);
              setDraft(null);
            }}
            onPointerMove={(event) => {
              if (!start.current || !onZone) return;
              const p = position(event),
                a = start.current;
              setDraft({
                page,
                x: Math.min(a.x, p.x),
                y: Math.min(a.y, p.y),
                width: Math.abs(p.x - a.x),
                height: Math.abs(p.y - a.y),
              });
            }}
            onPointerUp={(event) => {
              if (!start.current || !onZone) return;
              const p = position(event),
                a = start.current;
              const rectangle = {
                page,
                x: Math.min(a.x, p.x),
                y: Math.min(a.y, p.y),
                width: Math.abs(p.x - a.x),
                height: Math.abs(p.y - a.y),
              };
              if (rectangle.width >= 0.05 && rectangle.height >= 0.025) onZone(rectangle);
              start.current = null;
              setDraft(null);
            }}
            onPointerCancel={() => {
              start.current = null;
              setDraft(null);
            }}
          >
            {displayed && (
              <div
                className="pdf-signature-zone"
                style={{
                  left: `${displayed.x * 100}%`,
                  top: `${displayed.y * 100}%`,
                  width: `${displayed.width * 100}%`,
                  height: `${displayed.height * 100}%`,
                }}
              >
                <span>{copy.zone}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
