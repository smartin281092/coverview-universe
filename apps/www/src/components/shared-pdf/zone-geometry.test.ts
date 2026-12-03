import { describe, expect, it } from "vitest";
import { centreZone, fitZone, MIN_HEIGHT, MIN_WIDTH, resizeZone, sameZone } from "./zone-geometry";

const zone = { page: 1, x: 0.2, y: 0.3, width: 0.4, height: 0.1 };
const edges = (z: typeof zone) => ({ right: z.x + z.width, bottom: z.y + z.height });

describe("géométrie de la zone de signature", () => {
  it("garde la zone dans la page et au-dessus de la taille minimale", () => {
    expect(fitZone({ page: 2, x: -0.1, y: 0.95, width: 0.01, height: 0.5 })).toEqual({
      page: 2,
      x: 0,
      y: 0.5,
      width: MIN_WIDTH,
      height: 0.5,
    });
    expect(fitZone({ page: 1, x: 0.9, y: 0, width: 2, height: 0.1 })).toMatchObject({
      x: 0,
      width: 1,
    });
  });

  it("centre la zone sur le clic sans changer sa taille, même au bord", () => {
    expect(centreZone(3, { x: 0.5, y: 0.5 }, zone)).toEqual({
      page: 3,
      x: 0.3,
      y: 0.45,
      width: 0.4,
      height: 0.1,
    });
    const corner = centreZone(1, { x: 1, y: 0 }, zone);
    expect(corner.x).toBeCloseTo(0.6, 10);
    expect(corner).toMatchObject({ y: 0, width: 0.4, height: 0.1 });
  });

  it("redimensionne par un coin en laissant le coin opposé fixe", () => {
    const larger = resizeZone(zone, "se", { x: 0.8, y: 0.5 });
    expect(larger).toMatchObject({ x: 0.2, y: 0.3 });
    expect(larger.width).toBeCloseTo(0.6, 10);
    expect(larger.height).toBeCloseTo(0.2, 10);

    const fromTopLeft = resizeZone(zone, "nw", { x: 0.1, y: 0.2 });
    expect(edges(fromTopLeft).right).toBeCloseTo(0.6, 10);
    expect(edges(fromTopLeft).bottom).toBeCloseTo(0.4, 10);
    expect(fromTopLeft).toMatchObject({ x: 0.1, y: 0.2 });
  });

  it("ne retourne jamais la zone : au-delà du coin opposé, elle garde la taille minimale", () => {
    const crushed = resizeZone(zone, "nw", { x: 0.95, y: 0.95 });
    expect(crushed.width).toBeCloseTo(MIN_WIDTH, 10);
    expect(crushed.height).toBeCloseTo(MIN_HEIGHT, 10);
    expect(edges(crushed).right).toBeCloseTo(0.6, 10);
    expect(edges(crushed).bottom).toBeCloseTo(0.4, 10);

    const flipped = resizeZone(zone, "se", { x: 0, y: 0 });
    expect(flipped).toMatchObject({ x: 0.2, y: 0.3, width: MIN_WIDTH, height: MIN_HEIGHT });
  });

  it("reconnaît une zone inchangée, quel que soit l’ordre de ses champs", () => {
    expect(sameZone(zone, { height: 0.1, width: 0.4, y: 0.3, x: 0.2, page: 1 })).toBe(true);
    expect(sameZone(zone, { ...zone, page: 2 })).toBe(false);
    expect(sameZone(zone, { ...zone, x: 0.21 })).toBe(false);
    expect(sameZone(null, null)).toBe(true);
    expect(sameZone(zone, null)).toBe(false);
  });
});
