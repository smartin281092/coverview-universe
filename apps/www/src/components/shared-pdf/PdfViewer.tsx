import { useEffect, useRef, useState } from "react";
import { placeSignature, type SignatureZone } from "@coverview/api-client/shared-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { sharedPdf as copy } from "../../content/fr/shared-pdf";
import {
  centreZone,
  clamp,
  DEFAULT_ZONE,
  fitZone,
  MIN_HEIGHT,
  MIN_WIDTH,
  resizeZone,
  type Corner,
} from "./zone-geometry";

// Keyboard step, and how far (px) a press must travel before it counts as a drag.
const STEP = 0.01,
  DRAG_THRESHOLD = 6;
const corners: Corner[] = ["nw", "ne", "sw", "se"];
type Gesture =
  | { kind: "place"; x: number; y: number; origin: { x: number; y: number }; drawing: boolean }
  | { kind: "move"; x: number; y: number; zone: SignatureZone; moved: boolean }
  | { kind: "resize"; x: number; y: number; corner: Corner; zone: SignatureZone };

const percent = (value: number) => Math.round(value * 100);

export function PdfViewer({
  bytes,
  page,
  onPage,
  zone,
  onZone,
  drawing,
  follow,
}: {
  bytes: ArrayBuffer;
  page: number;
  onPage: (page: number) => void;
  zone: SignatureZone | null;
  onZone?: ((zone: SignatureZone) => void) | undefined;
  // The signature being drawn: shown in the zone as the signed PDF will place it.
  drawing?: [number, number][][] | undefined;
  // Brings the zone into view, and again each time it changes.
  follow?: boolean | undefined;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    area = useRef<HTMLDivElement>(null),
    zoneBox = useRef<HTMLDivElement>(null),
    gesture = useRef<Gesture | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null),
    [error, setError] = useState(false),
    [ready, setReady] = useState(false),
    // Displayed page size in PDF points, the unit the signed PDF is drawn in.
    [size, setSize] = useState<{ width: number; height: number } | null>(null);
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
        if (disposed) return;
        setSize({ width: viewport.width, height: viewport.height });
        setReady(true);
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
      task?.cancel();
    };
  }, [pdf, page]);
  const current = zone?.page === page ? zone : null,
    displayed = draft ?? current;
  const ink =
      drawing?.length && ready && current && size ? placeSignature(current, size, drawing) : null,
    shown = ready ? current : null;
  useEffect(() => {
    if (!follow || !shown) return;
    zoneBox.current?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [follow, shown]);
  function position(event: React.PointerEvent) {
    const box = area.current!.getBoundingClientRect();
    return {
      x: clamp((event.clientX - box.left) / box.width, 0, 1),
      y: clamp((event.clientY - box.top) / box.height, 0, 1),
    };
  }
  function pointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!onZone || event.button !== 0) return;
    const target = event.target as HTMLElement,
      corner = target.closest<HTMLElement>("[data-corner]")?.dataset.corner as Corner | undefined;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (current && corner)
      gesture.current = {
        kind: "resize",
        x: event.clientX,
        y: event.clientY,
        corner,
        zone: current,
      };
    else if (current && target.closest(".pdf-signature-zone"))
      gesture.current = {
        kind: "move",
        x: event.clientX,
        y: event.clientY,
        zone: current,
        moved: false,
      };
    else
      gesture.current = {
        kind: "place",
        x: event.clientX,
        y: event.clientY,
        origin: position(event),
        drawing: false,
      };
  }
  // The zone a gesture would produce at this pointer position, or null for a plain click.
  function shape(active: Gesture, event: React.PointerEvent): SignatureZone | null {
    if (active.kind === "resize") {
      // The dragged corner follows the pointer's movement, wherever the handle was grabbed.
      const box = area.current!.getBoundingClientRect(),
        z = active.zone,
        west = active.corner.includes("w"),
        north = active.corner.includes("n");
      return resizeZone(z, active.corner, {
        x: clamp((west ? z.x : z.x + z.width) + (event.clientX - active.x) / box.width, 0, 1),
        y: clamp((north ? z.y : z.y + z.height) + (event.clientY - active.y) / box.height, 0, 1),
      });
    }
    const distance = Math.hypot(event.clientX - active.x, event.clientY - active.y);
    if (active.kind === "move") {
      if (!active.moved && distance < DRAG_THRESHOLD) return null;
      active.moved = true;
      const box = area.current!.getBoundingClientRect();
      return fitZone({
        ...active.zone,
        x: active.zone.x + (event.clientX - active.x) / box.width,
        y: active.zone.y + (event.clientY - active.y) / box.height,
      });
    }
    if (!active.drawing && distance < DRAG_THRESHOLD) return null;
    active.drawing = true;
    const p = position(event),
      a = active.origin;
    return {
      page,
      x: Math.min(a.x, p.x),
      y: Math.min(a.y, p.y),
      width: Math.abs(p.x - a.x),
      height: Math.abs(p.y - a.y),
    };
  }
  function pointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!gesture.current || !onZone) return;
    const next = shape(gesture.current, event);
    if (next) setDraft(next);
  }
  function pointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    gesture.current = null;
    if (!active || !onZone) return;
    const next = shape(active, event);
    if (active.kind !== "place") {
      if (next) onZone(next);
    } else if (next && next.width >= MIN_WIDTH && next.height >= MIN_HEIGHT) {
      // A drawn rectangle large enough to sign in replaces the zone.
      onZone(fitZone(next));
    } else {
      // A click, or a stroke too small to sign in, centres the zone there, keeping its size.
      onZone(centreZone(page, active.origin, zone ?? DEFAULT_ZONE));
    }
    setDraft(null);
  }
  function keyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!onZone) return;
    if ((event.key === "Enter" || event.key === " ") && !current) {
      event.preventDefault();
      onZone(fitZone({ ...(zone ?? DEFAULT_ZONE), page }));
      return;
    }
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    };
    const delta = moves[event.key];
    if (!delta || !current) return;
    event.preventDefault();
    onZone(
      fitZone(
        event.shiftKey
          ? { ...current, width: current.width + delta[0], height: current.height + delta[1] }
          : { ...current, x: current.x + delta[0], y: current.y + delta[1] },
      ),
    );
  }
  const status = current
    ? copy.zoneStatus
        .replace("{page}", String(current.page))
        .replace("{x}", String(percent(current.x)))
        .replace("{y}", String(percent(current.y)))
        .replace("{width}", String(percent(current.width)))
        .replace("{height}", String(percent(current.height)))
    : copy.zoneEmpty;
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
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={() => {
              gesture.current = null;
              setDraft(null);
            }}
            onKeyDown={keyDown}
          >
            {displayed && (
              <div
                ref={zoneBox}
                className="pdf-signature-zone"
                data-editable={onZone ? "" : undefined}
                data-signed={ink ? "" : undefined}
                style={{
                  left: `${displayed.x * 100}%`,
                  top: `${displayed.y * 100}%`,
                  width: `${displayed.width * 100}%`,
                  height: `${displayed.height * 100}%`,
                }}
              >
                {!ink && <span>{copy.zone}</span>}
                {onZone &&
                  corners.map((corner) => (
                    <span
                      key={corner}
                      className="pdf-zone-handle"
                      data-corner={corner}
                      aria-hidden="true"
                    />
                  ))}
              </div>
            )}
            {ink && size && (
              <svg
                className="pdf-signature-ink"
                viewBox={`0 0 ${size.width} ${size.height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {ink.strokes.map((stroke, index) => (
                  <polyline
                    key={index}
                    points={stroke
                      .map(([u, v]) => `${u * size.width},${v * size.height}`)
                      .join(" ")}
                    strokeWidth={ink.thickness}
                  />
                ))}
              </svg>
            )}
          </div>
        )}
        {onZone && ready && (
          <p className="pdf-visually-hidden" aria-live="polite">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
