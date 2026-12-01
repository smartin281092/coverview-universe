import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./Button";

type Point = [number, number];
type Gesture = { kind: "pointer" | "touch"; id: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function SignaturePad({
  value,
  onChange,
  disabled,
  labels,
}: {
  value: Point[][];
  onChange: (value: Point[][]) => void;
  disabled: boolean;
  labels: {
    drawHelp: string;
    keyboardHelp: string;
    drawLabel: string;
    penDown: string;
    penUp: string;
    clear: string;
  };
}) {
  const surface = useRef<HTMLDivElement>(null);
  const active = useRef<Gesture | null>(null);
  const drawing = useRef(value);
  const current = useRef({ onChange, disabled });
  const helpId = useId();
  const [cursor, setCursor] = useState<Point>([0.1, 0.5]);
  const [pen, setPen] = useState(false);

  // Native listeners stay attached throughout a stroke, even when a parent
  // supplies a new onChange function on every render.
  useLayoutEffect(() => {
    current.current = { onChange, disabled };
    drawing.current = value;
  });
  const publish = useCallback((next: Point[][]) => {
    drawing.current = next;
    current.current.onChange(next);
  }, []);
  const finish = useCallback(() => {
    const gesture = active.current;
    active.current = null;
    setPen(false);
    if (gesture?.kind === "pointer" && surface.current?.hasPointerCapture(gesture.id))
      surface.current.releasePointerCapture(gesture.id);
    const complete = drawing.current.filter((stroke) => stroke.length >= 2);
    if (complete.length !== drawing.current.length) publish(complete);
  }, [publish]);

  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const position = (point: { clientX: number; clientY: number }): Point => {
      const box = element.getBoundingClientRect();
      // Use the drawable content box, excluding its border. Keep the SVG's 3:1
      // proportions: the PDF renderers use these same normalized coordinates.
      return [
        clamp((point.clientX - box.left - element.clientLeft) / element.clientWidth),
        clamp((point.clientY - box.top - element.clientTop) / element.clientHeight),
      ];
    };
    const begin = (gesture: Gesture, point: { clientX: number; clientY: number }) => {
      if (
        current.current.disabled ||
        active.current ||
        drawing.current.length >= 30 ||
        drawing.current.flat().length >= 2998
      )
        return false;
      setPen(false);
      active.current = gesture;
      publish([...drawing.current.filter((stroke) => stroke.length >= 2), [position(point)]]);
      return true;
    };
    const move = (point: { clientX: number; clientY: number }) => {
      if (current.current.disabled) return;
      const last = drawing.current.at(-1);
      if (!last || last.length >= 500 || drawing.current.flat().length >= 3000) return;
      const next = position(point);
      const previous = last.at(-1);
      if (previous && previous[0] === next[0] && previous[1] === next[1]) return;
      publish([...drawing.current.slice(0, -1), [...last, next]]);
    };
    const pointerDown = (event: PointerEvent) => {
      // Touch has its own non-passive path below. Never record the same finger
      // twice through both the Touch and Pointer APIs (notably on iOS).
      if (event.pointerType === "touch" || !event.isPrimary || event.button !== 0) return;
      if (!begin({ kind: "pointer", id: event.pointerId }, event)) return;
      event.preventDefault();
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        finish();
      }
    };
    const pointerMove = (event: PointerEvent) => {
      if (active.current?.kind === "pointer" && active.current.id === event.pointerId) move(event);
    };
    const pointerUp = (event: PointerEvent) => {
      if (active.current?.kind !== "pointer" || active.current.id !== event.pointerId) return;
      move(event);
      finish();
    };
    const pointerCancel = (event: PointerEvent) => {
      if (active.current?.kind === "pointer" && active.current.id === event.pointerId) finish();
    };
    const stopScroll = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    const touchStart = (event: TouchEvent) => {
      if (current.current.disabled) return;
      stopScroll(event);
      // Track one identifier until it ends; a second finger cannot replace it.
      const touch = event.changedTouches[0];
      if (touch) begin({ kind: "touch", id: touch.identifier }, touch);
    };
    const touchMove = (event: TouchEvent) => {
      if (active.current?.kind !== "touch") return;
      stopScroll(event);
      const touch = Array.from(event.changedTouches).find(
        (item) => item.identifier === active.current?.id,
      );
      if (touch) move(touch);
    };
    const touchEnd = (event: TouchEvent) => {
      if (active.current?.kind !== "touch") return;
      stopScroll(event);
      const touch = Array.from(event.changedTouches).find(
        (item) => item.identifier === active.current?.id,
      );
      if (!touch) return;
      if (event.type === "touchend") move(touch);
      finish();
    };
    const hidden = () => {
      if (document.hidden) finish();
    };
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerUp);
    element.addEventListener("pointercancel", pointerCancel);
    element.addEventListener("lostpointercapture", pointerCancel);
    // React's delegated touch listeners are passive. A native non-passive
    // listener is needed to cancel scrolling/selection reliably on iPhone.
    element.addEventListener("touchstart", touchStart, { passive: false });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd, { passive: false });
    element.addEventListener("touchcancel", touchEnd, { passive: false });
    window.addEventListener("blur", finish);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      active.current = null;
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerUp);
      element.removeEventListener("pointercancel", pointerCancel);
      element.removeEventListener("lostpointercapture", pointerCancel);
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("blur", finish);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [finish, publish]);
  useEffect(() => {
    if (disabled) finish();
  }, [disabled, finish]);

  return (
    <div className="cv-signature-pad space-y-2">
      <p id={helpId} className="cv-signature-help text-sm text-muted-foreground">
        {labels.drawHelp} {labels.keyboardHelp}
      </p>
      <div
        ref={surface}
        role="application"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-describedby={helpId}
        aria-label={labels.drawLabel}
        className="cv-signature-surface group relative w-full overflow-hidden rounded-lg border border-border bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
        }}
        onContextMenu={(event) => event.preventDefault()}
        onBlur={finish}
        onKeyDown={(event) => {
          if (disabled || active.current) return;
          if (event.key === "Escape") {
            finish();
            return;
          }
          if (event.key === " ") {
            event.preventDefault();
            if (pen) finish();
            else if (drawing.current.length < 30 && drawing.current.flat().length < 2998) {
              setPen(true);
              publish([...drawing.current, [cursor]]);
            }
            return;
          }
          const offsets: Partial<Record<string, Point>> = {
            ArrowLeft: [-0.02, 0],
            ArrowRight: [0.02, 0],
            ArrowUp: [0, -0.04],
            ArrowDown: [0, 0.04],
          };
          const offset = offsets[event.key];
          if (!offset) return;
          event.preventDefault();
          const next: Point = [clamp(cursor[0] + offset[0]), clamp(cursor[1] + offset[1])];
          setCursor(next);
          const last = drawing.current.at(-1);
          if (pen && last && last.length < 500 && drawing.current.flat().length < 3000)
            publish([...drawing.current.slice(0, -1), [...last, next]]);
        }}
      >
        <svg
          viewBox="0 0 600 200"
          aria-hidden="true"
          style={{
            display: "block",
            width: "100%",
            height: "auto",
            aspectRatio: "3 / 1",
            pointerEvents: "none",
          }}
        >
          {value.map((stroke, index) => (
            <polyline
              key={index}
              points={stroke.map(([x, y]) => `${x * 600},${y * 200}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          <circle
            cx={cursor[0] * 600}
            cy={cursor[1] * 200}
            r="3"
            fill="none"
            stroke="currentColor"
            className="opacity-0 group-focus-visible:opacity-50"
          />
        </svg>
      </div>
      <p className="sr-only" aria-live="polite">
        {pen ? labels.penDown : labels.penUp}
      </p>
      <Button
        type="button"
        variant="secondary"
        className="cv-signature-clear min-h-11"
        disabled={disabled || value.length === 0}
        onClick={() => {
          finish();
          publish([]);
        }}
      >
        {labels.clear}
      </Button>
    </div>
  );
}
