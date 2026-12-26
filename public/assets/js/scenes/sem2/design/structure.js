// How the floors stand up. Sizes are indicative. First floor: a six-pointed star of beams from column to column, whose
// middle is the void; short beams on the bay walls hold up the void's corners. Second floor: beams from every node meet in
// the centre; that is too far to span alone, so they are hung halfway on steel ties in the room walls from the roof beams, which lean on the skylight ring and hand the load to the frame.
import * as T from "three";
import { bar, dress } from "./parts.js";
import { at } from "./rooms.js";
import { FLIGHTS } from "./envelope.js";
const RAD = Math.PI / 180,
  pol = (deg, r, y) => [Math.cos(deg * RAD) * r, y, Math.sin(deg * RAD) * r],
  inSector = (i, s, d, y) => {
    const [x, z] = at(i, s, d);
    return [x, y, z];
  },
  lifted = (p, k) => [p[0], p[1] + k, p[2]],
  UP = [0, 1, 0];
const iBeam = (a, b, h, w = 0.12) => [
  bar(lifted(a, h / 2 - 0.008), lifted(b, h / 2 - 0.008), w, 0.016, UP),
  bar(lifted(a, 0.008 - h / 2), lifted(b, 0.008 - h / 2), w, 0.016, UP),
  bar(a, b, 0.012, h - 0.03, UP),
];
const sector = (deg, s, d, y) => {
  const cos = Math.cos(deg * RAD),
    sin = Math.sin(deg * RAD);
  return [cos * d - sin * s, y, sin * d + cos * s];
};
export function floors() {
  const steel1 = [],
    ring = [],
    star = [],
    spokes = [],
    wood1 = [],
    steel2 = [],
    wood2 = [],
    ties = [],
    roof = [],
    woodR = [],
    t30 = Math.tan(30 * RAD);
  {
    // two triangles between alternate columns make a six-pointed star; the hexagon in its middle is the void
    const h = 0.3,
      y = 3 - h / 2,
      j = 3 - 0.09,
      RADIUS = 6.46,
      VOID_RADIUS = RADIUS / Math.sqrt(3),
      col = (k) => pol(30 + k * 60, RADIUS, y),
      voidCorner = (k) => pol(k * 60, VOID_RADIUS, y); // pt(k): where two star beams cross, a corner of the void
    // column k sends one beam to column k+2: out to a void corner, along the void edge, on to the far column. Column 4 is at the stair.
    for (let k = 0; k < 6; k++) {
      const a = voidCorner(k + 1),
        b = voidCorner(k + 2);
      if (k !== 4) star.push(...iBeam(col(k), a, h, 0.14));
      if ((k + 2) % 6 !== 4) star.push(...iBeam(b, col(k + 2), h, 0.14));
      if ((k + 1) % 6 !== 4) star.push(...iBeam(a, b, h, 0.14));
    }
    for (let i = 0; i < 6; i++) {
      for (const e of [-1, 1]) {
        steel1.push(...iBeam(inSector(i, e * 1.8, 5.3, y), inSector(i, e * 1.8, 3.4, y), 0.22, 0.1));
        for (const d of [3.8, 4.4, 5, 5.6, 6.1]) {
          const s0 = i ? (RADIUS - d) * t30 + 0.06 : 1.86;
          if (d * t30 - 0.05 > s0)
            wood1.push(bar(inSector(i, e * s0, d, j), inSector(i, e * (d * t30 - 0.05), d, j), 0.06, 0.18, UP));
        }
      }
      steel1.push(...iBeam(sector(i * 60, 0, VOID_RADIUS + 0.05, y), sector(i * 60, 0, 7.42, y), 0.22, 0.1));
      if (i)
        for (const d of [3.8, 4.4, 5, 5.6])
          wood1.push(
            bar(
              inSector(i, -(RADIUS - d) * t30 + 0.06, d, j),
              inSector(i, (RADIUS - d) * t30 - 0.06, d, j),
              0.06,
              0.18,
              UP,
            ),
          );
      else steel1.push(...iBeam(inSector(0, -1.8, 6.02, y), inSector(0, 1.8, 6.02, y), h));
    }
  }
  {
    const h = 0.3,
      y = 6.15 - h / 2,
      j = 6.15 - 0.11;
    for (let side = 0; side < 6; side++) {
      const angle = 30 + side * 60,
        spoke = side * 60,
        lobby = spoke === 300;
      spokes.push(...iBeam(pol(angle, 6.44, y), pol(angle, 0.2, y), h, 0.14));
      if (lobby)
        spokes.push(
          ...iBeam(pol(spoke, 7.42, y), pol(spoke, 6.02, y), h, 0.14),
          ...iBeam(pol(spoke, 2.76, y), pol(spoke, 0.2, y), h, 0.14),
        );
      else spokes.push(...iBeam(pol(spoke, 7.42, y), pol(spoke, 0.2, y), h, 0.14));
      steel2.push(...iBeam(pol(angle, 3.25, y), pol(angle + 60, 3.25, y), 0.22, 0.1));
      if (lobby) {
        steel2.push(...iBeam(sector(spoke, -3.44, 6.02, y), sector(spoke, 3.44, 6.02, y), h));
        for (const e of [-1, 1])
          steel2.push(...iBeam(sector(spoke, e * 1.68, 2.86, y), sector(spoke, e * 1.68, 6.02, y), h, 0.09));
      }
      for (const d of [3.4, 4, 4.6, 5.2, 5.8]) {
        const e = d * t30 - 0.06;
        if (!lobby) wood2.push(bar(sector(spoke, -e, d, j), sector(spoke, e, d, j), 0.06, 0.22, UP));
        else if (e > 1.8)
          for (const s of [-1, 1])
            wood2.push(bar(sector(spoke, s * 1.72, d, j), sector(spoke, s * e, d, j), 0.06, 0.22, UP));
      }
      const ROOF_LEVEL = 9.18;
      roof.push(...iBeam(pol(angle, 6.42, ROOF_LEVEL), pol(angle, 1.86, ROOF_LEVEL), 0.22));
      ring.push(...iBeam(pol(angle, 1.84, ROOF_LEVEL), pol(angle + 60, 1.84, ROOF_LEVEL), 0.24, 0.16));
      for (const d of [2.35, 3.15, 3.95, 4.75])
        woodR.push(
          bar(
            sector(spoke, -d * t30 + 0.06, d, ROOF_LEVEL + 0.02),
            sector(spoke, d * t30 - 0.06, d, ROOF_LEVEL + 0.02),
            0.05,
            0.16,
            UP,
          ),
        );
      ties.push(
        bar(pol(angle, 3.25, 5.9), pol(angle, 3.25, 9.1), 0.07, 0.07),
        bar(pol(angle, 3.32, 6.12), pol(angle, 6.32, 9.12), 0.05, 0.05, UP),
      );
    }
    for (let k = 0; k < 6; k++)
      for (const d of [1.1, 1.7, 2.3])
        for (const e of [-1, 1])
          wood2.push(bar(sector(k * 60, e * 0.08, d, j), sector(k * 60, e * (d * t30 - 0.06), d, j), 0.06, 0.2, UP));
    spokes.push(dress(new T.CylinderGeometry(0.24, 0.24, h + 0.04, 12).translate(0, y, 0)));
  }
  // the edge of each stair opening, and steel under each landing, back to the stair's centre post
  const rims = FLIGHTS.flatMap((flight, which) => {
    const [x, z] = flight.c,
      STEPS = 48,
      edges = [],
      onRim = (a, r) => {
        const t = (flight.from + 72 + (a * 288) / STEPS) * RAD;
        return [x + Math.cos(t) * r, z + Math.sin(t) * r];
      };
    for (let i = 0; i < STEPS; i++) {
      const a = onRim(i, flight.r),
        b = onRim(i + 1, flight.r);
      if (!which && (a[1] > -3.25 || b[1] > -3.25)) continue;
      edges.push([a, b]);
    }
    edges.push([onRim(0, 0), onRim(0, flight.r)], [onRim(STEPS, 0), onRim(STEPS, flight.r)]);
    const y = flight.y1;
    return edges.map(([a, b]) => bar([a[0], y - 0.075, a[1]], [b[0], y - 0.075, b[1]], 0.012, 0.148, UP));
  });
  {
    const [a, b] = FLIGHTS,
      e = (f, deg, r, y) => [f.c[0] + Math.cos(deg * RAD) * r, y, f.c[1] + Math.sin(deg * RAD) * r],
      y = 2.89;
    steel1.push(
      ...iBeam([a.c[0], y, a.c[1]], [1.8, y, a.c[1]], 0.2, 0.09),
      ...iBeam([a.c[0], y, a.c[1]], e(a, 72, 1.12, y), 0.2, 0.09),
      ...iBeam(e(a, 72, 1.06, y), [1.86, y, -3.3], 0.2, 0.09),
    );
    const Z = 6.04;
    steel2.push(
      ...iBeam([b.c[0], Z, b.c[1]], e(b, 31, 1.36, Z), 0.2, 0.09),
      ...iBeam([b.c[0], Z, b.c[1]], e(b, 101, 1.3, Z), 0.2, 0.09),
    );
  }
  return { ring, star, spokes, steel1, wood1, steel2, wood2, ties, roof, woodR, rims };
}
/** The way the weight goes, one route for each corner */
export const ROUTES = [...Array(6)].map((_, k) => {
  const a = 30 + k * 60;
  return [
    pol(a, 0.9, 5.95),
    pol(a, 3.25, 5.95),
    pol(a, 3.25, 9.18),
    pol(a, 6.4, 9.25),
    pol(a + 30, 7.45, 6.3),
    pol(a, 6.4, 3),
    pol(a, 6.4, -0.75),
  ].map((p) => new T.Vector3(...p));
});
