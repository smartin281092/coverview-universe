import type { SignatureZone } from "@coverview/api-client/shared-pdf";

// Zone geometry is normalised to the displayed page (0–1), as the API expects.
export const MIN_WIDTH = 0.05,
  MIN_HEIGHT = 0.025,
  DEFAULT_ZONE = { x: 0.15, y: 0.75, width: 0.45, height: 0.12 };
export type Corner = "nw" | "ne" | "sw" | "se";

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const sameZone = (a: SignatureZone | null, b: SignatureZone | null) =>
  a === b ||
  (!!a &&
    !!b &&
    a.page === b.page &&
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height);

// Keeps a zone at least the minimum size and entirely inside its page.
export function fitZone(zone: SignatureZone): SignatureZone {
  const width = clamp(zone.width, MIN_WIDTH, 1),
    height = clamp(zone.height, MIN_HEIGHT, 1);
  return {
    page: zone.page,
    width,
    height,
    x: clamp(zone.x, 0, 1 - width),
    y: clamp(zone.y, 0, 1 - height),
  };
}

// Moves one corner to a point on the page; the opposite corner stays where it is.
export function resizeZone(
  zone: SignatureZone,
  corner: Corner,
  point: { x: number; y: number },
): SignatureZone {
  const right = zone.x + zone.width,
    bottom = zone.y + zone.height;
  const x = corner.includes("w") ? Math.min(point.x, right - MIN_WIDTH) : zone.x,
    y = corner.includes("n") ? Math.min(point.y, bottom - MIN_HEIGHT) : zone.y;
  return fitZone({
    page: zone.page,
    x,
    y,
    width: corner.includes("w") ? right - x : Math.max(MIN_WIDTH, point.x - zone.x),
    height: corner.includes("n") ? bottom - y : Math.max(MIN_HEIGHT, point.y - zone.y),
  });
}

// A zone of the given size centred on a point of the page, pushed back inside it.
export function centreZone(
  page: number,
  point: { x: number; y: number },
  size: { width: number; height: number },
): SignatureZone {
  return fitZone({
    page,
    x: point.x - size.width / 2,
    y: point.y - size.height / 2,
    width: size.width,
    height: size.height,
  });
}
