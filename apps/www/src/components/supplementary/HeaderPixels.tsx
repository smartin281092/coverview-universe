import { useEffect, useRef } from "react";
import { mountPixelField } from "@coverview/ui/pixel-field";

/** One island animates both the static title and its adjoining interactive tools. */
export function HeaderPixels() {
  const host = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvases = host.current
      ?.closest(".sc-page")
      ?.querySelectorAll<HTMLCanvasElement>(".sc-band-pixels");
    if (!canvases) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stops: Array<() => void> = [];
    const stop = () => {
      stops.forEach((dispose) => dispose());
      stops = [];
    };
    const update = () => {
      stop();
      // Remounting also lets the shared renderer pick up a changed motion preference.
      if (document.visibilityState === "visible") stops = Array.from(canvases, mountPixelField);
    };
    update();
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      stop();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return <canvas ref={host} className="sc-band-pixels" aria-hidden="true" />;
}
