// Stairs, glass railings, top-floor windows and solar panels. Windows, louvres, fan units and the panels on posts follow the
// student's elevations; railing and stair construction is worked out here, sizes indicative.
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { bar, bolt, box, dress } from "./parts.js";
const RAD = Math.PI / 180,
  UP = [0, 1, 0],
  sec = (deg, s, d, y) => {
    const cos = Math.cos(deg * RAD),
      sin = Math.sin(deg * RAD);
    return [cos * d - sin * s, y, sin * d + cos * s];
  };
const secondStair = sec(-60, 0.35, 4.18, 0);
/** centre, clear radius of the opening, first tread's angle, floor levels, stair radii. The floor stays in as a landing for 72 degrees after `from` */
export const FLIGHTS = [
  { c: [0.075, -4.365], r: 1.6, from: 0, y0: 0, y1: 3.15, in: 0.34, out: 1.45 },
  { c: [secondStair[0], secondStair[2]], r: 1.32, from: 30, y0: 3.15, y1: 6.3, in: 0.3, out: 1.2 },
];
const STEPS = 20,
  STEP = 288 / STEPS,
  quad = (a, b, c, d) => {
    const geometry = new T.BufferGeometry().setFromPoints([a, b, c, a, c, d].map((p) => new T.Vector3(...p)));
    geometry.computeVertexNormals();
    return dress(geometry);
  };
export function stairs() {
  const steel = [],
    wood = [],
    rail = [],
    hand = [];
  for (const flight of FLIGHTS) {
    const onFlight = (a, r, y) => [
        flight.c[0] + Math.cos((flight.from - a) * RAD) * r,
        flight.y0 + y,
        flight.c[1] + Math.sin((flight.from - a) * RAD) * r,
      ],
      rise = (a) => (a / STEP) * 0.15 + 0.15;
    steel.push(
      dress(new T.CylinderGeometry(0.06, 0.06, 3, 14).translate(flight.c[0], flight.y0 + 1.5, flight.c[1])),
      box(0.3, 0.02, 0.3, flight.c[0], flight.y0 + 0.01, flight.c[1]),
    );
    for (let i = 0; i < STEPS; i++) {
      const angle = i * STEP,
        angleEnd = angle + STEP + 1.2,
        y = 0.15 * (i + 1),
        tread = new T.Shape(
          [
            [angle, flight.in],
            [angle, flight.out],
            [(angle + angleEnd) / 2, flight.out],
            [angleEnd, flight.out],
            [angleEnd, flight.in],
          ].map(([q, r]) => {
            const v = onFlight(q, r, 0);
            return new T.Vector2(v[0], v[2]);
          }),
        );
      wood.push(
        dress(
          new T.ExtrudeGeometry(tread, { depth: 0.045, bevelEnabled: false })
            .rotateX(Math.PI / 2)
            .translate(0, flight.y0 + y, 0),
        ),
      );
      for (const q of [angle + 2.5, angle + STEP - 2.5])
        steel.push(bar(onFlight(q, flight.in, y - 0.065), onFlight(q, flight.out, y - 0.065), 0.04, 0.04, UP)); // angles the tread is screwed to
      for (const [r, qs] of /** @type {[number, number[]][]} */ ([
        [flight.out + 0.03, [angle + STEP * 0.25, angle + STEP * 0.75]],
        [flight.in - 0.03, [angle + STEP * 0.5]],
      ]))
        for (const q of qs)
          rail.push(bar(onFlight(q, r, rise(q) - 0.05), onFlight(q, r, rise(q) + 0.93), 0.016, 0.016));
    }
    for (const r of [flight.in - 0.03, flight.out + 0.03])
      for (let k = 0; k < STEPS * 2; k++) {
        const a = k * STEP * 0.5,
          b = a + STEP * 0.5;
        steel.push(bar(onFlight(a, r, rise(a) - 0.13), onFlight(b, r, rise(b) - 0.13), 0.02, 0.26, UP));
        hand.push(bar(onFlight(a, r, rise(a) + 0.95), onFlight(b + 0.6, r, rise(b) + 0.95), 0.045, 0.045, UP));
      }
    for (const r of [flight.in - 0.03, flight.out + 0.03])
      for (const a of [0, 288]) {
        const y = Math.min(rise(a), 3.15);
        rail.push(bar(onFlight(a, r, a ? y - 0.2 : 0), onFlight(a, r, y + 0.97), 0.04, 0.04));
        if (!a) {
          const q = onFlight(0, r, 0.008);
          steel.push(box(0.14, 0.016, 0.14, ...q));
        }
      }
  }
  return { steel, wood, rail, hand };
}
/** glass panels standing in a steel channel, with one steel handrail on top */
export function rails() {
  const steel = [],
    glass = [],
    fix = [],
    RAIL_HEIGHT = 1.1;
  const run = (pts, y, step = 1.25) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [start, end] = [pts[i], pts[i + 1]],
        long = Math.hypot(end[0] - start[0], end[1] - start[1]);
      if (long < 0.05) continue;
      const count = Math.max(1, Math.round(long / step)),
        at = (k, h) => [start[0] + (end[0] - start[0]) * k, y + h, start[1] + (end[1] - start[1]) * k],
        gap = Math.min(0.015, long * 0.02) / long;
      steel.push(
        bar(at(0, 0.07), at(1, 0.07), 0.07, 0.14, UP),
        bar(at(0, RAIL_HEIGHT), at(1, RAIL_HEIGHT), 0.05, 0.04, UP),
      );
      for (let k = 0; k < count; k++)
        glass.push(
          quad(
            at(k / count + gap, 0.14),
            at((k + 1) / count - gap, 0.14),
            at((k + 1) / count - gap, RAIL_HEIGHT - 0.02),
            at(k / count + gap, RAIL_HEIGHT - 0.02),
          ),
        );
      if (step > 1)
        for (let k = 0; k < count; k++)
          for (const e of [0.25, 0.75]) {
            const q = at((k + e) / count, 0.07),
              nx = (end[1] - start[1]) / long,
              nz = -(end[0] - start[0]) / long;
            for (const s of [-1, 1])
              fix.push(bolt([q[0] + nx * s * 0.036, q[1], q[2] + nz * s * 0.036], [nx * s, 0, nz * s], 0.016, 0.012));
          }
    }
  };
  const hex = (R, k, y) => {
      const point = sec(k * 60, 0, R, y);
      return [point[0], point[2]];
    },
    flatAt = (deg, s, d) => {
      const point = sec(deg, s, d, 0);
      return [point[0], point[2]];
    };
  run(
    [0, 1, 2, 3, 4, 5, 6].map((k) => hex(7.17, k)),
    3.15,
  ); // first floor, just inside the leaning frame
  run(
    [5, 6, 7, 8, 9, 10].map((k) => hex(3.87, k)),
    3.15,
  ); // round the void
  for (let k = 0; k < 6; k++) {
    const t = 0.832,
      e = flatAt(k * 60, 0, 7.17),
      m = (s) => {
        const q = hex(7.17, k + s),
          v = [(q[0] - e[0]) * 0.5, (q[1] - e[1]) * 0.5];
        return [e[0] + v[0] * t, e[1] + v[1] * t];
      };
    run([m(-1), e, m(1)], 6.3);
  } // second floor: one balcony to each room
  const arc = (f, a, b, r, keep) => {
      let line = [];
      for (let q = a; q <= b + 0.01; q += (b - a) / Math.round((b - a) / 12)) {
        const p = [f.c[0] + Math.cos(q * RAD) * r, f.c[1] + Math.sin(q * RAD) * r];
        if (keep && !keep(p)) {
          run(line, f.y1, 0.6);
          line = [];
        } else line.push(p);
      }
      run(line, f.y1, 0.6);
    },
    edge = (f) => {
      const c = Math.cos((f.from + 1) * RAD),
        s = Math.sin((f.from + 1) * RAD);
      run(
        [
          [f.c[0] + c * 0.1, f.c[1] + s * 0.1],
          [f.c[0] + c * (f.r + 0.05), f.c[1] + s * (f.r + 0.05)],
        ],
        f.y1,
        1.6,
      );
    };
  const [lowFlight, highFlight] = FLIGHTS;
  arc(lowFlight, 141.8, 360, 1.65);
  edge(lowFlight);
  {
    const l = hex(3.87, 4),
      r = hex(3.87, 5);
    run([l, [lowFlight.c[0] - 1.297, l[1]]], 3.15);
    run([r, [0.52, r[1]]], 3.15);
  }
  arc(highFlight, 104, 390, 1.37, (p) => {
    const d = p[0] * Math.cos(-60 * RAD) + p[1] * Math.sin(-60 * RAD);
    return d > 3 && d < 5.42;
  });
  edge(highFlight);
  return { steel, glass, fix };
}
/** what the wall leaves out: along the wall from s0 to s1, floor to head; and the bathroom louvre */
export const WIN = { s0: -2.45, s1: 0.95, y0: 6.32, y1: 8.6 },
  LOUVRE = { s0: 1.5, s1: 2.05, y0: 8.02, y1: 8.55 };
/** doors from the living room: s from, to for the bedrooms, then for the stair lobby */
export const DOOR = [-0.25, 0.65, 0.74, 1.5];
export function windows() {
  const steel = [],
    glass = [],
    white = [],
    wood = [],
    wall = [],
    bath = [],
    outerFace = 5.55;
  for (let side = 0; side < 6; side++) {
    const onWall = (s, d, y) => sec(side * 60, s, d, y),
      turn = -side * 60 * RAD,
      [doorLeft, doorRight] = DOOR.slice(side === 5 ? 2 : 0),
      innerFace = 2.81,
      swing = side === 5 ? 1.5 : 1.45 + (side % 3) * 0.06;
    for (const s of [doorLeft, doorRight])
      wood.push(bar(onWall(s, innerFace, 6.3), onWall(s, innerFace, 8.42), 0.34, 0.06, onWall(0, 1, 0)));
    wood.push(bar(onWall(doorLeft - 0.03, innerFace, 8.4), onWall(doorRight + 0.03, innerFace, 8.4), 0.34, 0.06, UP)); // frame, and the leaf standing open into the room
    {
      const L = doorRight - doorLeft - 0.08,
        q = (t, y) => onWall(doorLeft + 0.05 + Math.cos(swing) * t, innerFace + 0.17 + Math.sin(swing) * t, y),
        f = onWall(-Math.sin(swing), Math.cos(swing), 0);
      wood.push(bar(q(0, 7.36), q(L, 7.36), 2.04, 0.045, f));
      for (const e of [-1, 1]) {
        const h = q(L - 0.09, 7.3),
          v = e * 0.05;
        steel.push(box(0.12, 0.03, 0.03, h[0] + f[0] * v, h[1], h[2] + f[2] * v, turn));
      }
    }
    if (side !== 5) {
      const s = 1.15,
        m = (a, b, y0, y1) =>
          wall.push(bar(onWall(s, a, (y0 + y1) / 2), onWall(s, b, (y0 + y1) / 2), 0.09, y1 - y0, UP));
      m(2.95, 3.25, 6.3, 9.29);
      m(3.95, 5.47, 6.3, 9.29);
      m(3.25, 3.95, 8.4, 9.29); // bathroom wall with its own door
      wood.push(bar(onWall(s + 0.05, 3.27, 7.34), onWall(s + 0.6, 3.6, 7.34), 0.045, 2.06, UP));
      bath.push(
        box(0.42, 0.4, 0.36, ...onWall(2.1, 4.55, 6.5), turn),
        box(0.18, 0.42, 0.4, ...onWall(2.32, 4.55, 6.86), turn),
        box(0.36, 0.12, 0.46, ...onWall(1.5, 5.2, 7.12), turn),
        box(0.1, 0.78, 0.1, ...onWall(1.5, 5.25, 6.69), turn),
      );
    }
    if (side !== 5) {
      const wallAngle = side * 60 - 30,
        inBath = (r, v, y) => {
          const cos = Math.cos(wallAngle * RAD),
            sin = Math.sin(wallAngle * RAD);
          return [cos * r - sin * v, y, sin * r + cos * v];
        },
        bathBox = (l, h, w, r, v, y) => box(l, h, w, ...inBath(r, v, y), -wallAngle * RAD); // bed along the side wall, clear of the door
      bath.push(
        bathBox(1.9, 0.3, 1.1, 4.52, 0.68, 6.48),
        bathBox(1.86, 0.14, 1.06, 4.52, 0.68, 6.7),
        bathBox(0.34, 0.1, 0.78, 3.82, 0.68, 6.82),
      );
      wood.push(bathBox(0.06, 0.95, 1.14, 3.54, 0.68, 6.775));
      wood.push(
        box(0.95, 0.04, 0.48, ...onWall(0.86, 4.72, 7.03), turn),
        box(0.03, 0.72, 0.44, ...onWall(0.86, 4.28, 6.66), turn),
        box(0.03, 0.72, 0.44, ...onWall(0.86, 5.16, 6.66), turn),
        box(0.38, 0.04, 0.38, ...onWall(0.42, 4.72, 6.75), turn),
        box(0.36, 0.4, 0.03, ...onWall(0.25, 4.72, 6.97), turn + Math.PI / 2),
      );
      for (const [a, b] of [
        [0.27, 4.57],
        [0.27, 4.87],
        [0.57, 4.57],
        [0.57, 4.87],
      ])
        wood.push(box(0.03, 0.44, 0.03, ...onWall(a, b, 6.52), turn));
    } // desk and chair
    else {
      const counterDepth = 2.35,
        mid = -0.27,
        counterLong = 1.66;
      bath.push(box(0.56, 0.78, counterLong, ...onWall(mid, counterDepth, 6.77), turn));
      wood.push(box(0.62, 0.04, counterLong + 0.04, ...onWall(mid, counterDepth - 0.02, 7.2), turn));
      for (let i = 1; i < 4; i++)
        steel.push(
          box(
            0.01,
            0.7,
            0.012,
            ...onWall(mid - counterLong / 2 + (counterLong * i) / 4, counterDepth - 0.285, 6.77),
            turn,
          ),
        ); // kitchen counter: doors, sink, tap, hob, shelf
      steel.push(
        box(0.36, 0.015, 0.46, ...onWall(-0.68, counterDepth, 7.225), turn),
        box(0.03, 0.26, 0.03, ...onWall(-0.68, counterDepth + 0.22, 7.35), turn),
        box(0.18, 0.025, 0.025, ...onWall(-0.68, counterDepth + 0.14, 7.47), turn),
        box(0.44, 0.015, 0.52, ...onWall(0.18, counterDepth, 7.225), turn),
      );
      for (const [a, b] of [
        [0.05, -0.1],
        [0.05, 0.1],
        [0.31, -0.1],
        [0.31, 0.1],
      ])
        steel.push(
          dress(
            new T.CylinderGeometry(0.075, 0.075, 0.02, 14).translate(
              .../** @type {Point} */ (onWall(a, counterDepth + b, 7.24)),
            ),
          ),
        );
      wood.push(box(0.26, 0.035, counterLong, ...onWall(mid, 2.53, 7.95), turn));
      for (let i = 0; i < 6; i++)
        bath.push(
          dress(
            new T.CylinderGeometry(0.05, 0.045, 0.13, 10).translate(
              .../** @type {Point} */ (onWall(-0.9 + i * 0.25, 2.53, 8.035)),
            ),
          ),
        );
    }
    {
      const point = sec(240, 0.93, 2.34, 0);
      if (side === 4) {
        bath.push(box(0.5, 1.75, 0.42, point[0], 7.18, point[2], turn));
        steel.push(
          box(0.02, 0.012, 0.42, ...sec(240, 0.93, 2.085, 7.45), turn),
          box(0.03, 0.3, 0.02, ...sec(240, 0.79, 2.075, 7.7), turn),
        );
      }
    } // fridge
    const opening = WIN,
      louvre = LOUVRE,
      out = onWall(0, 1, 0);
    for (const s of [opening.s0, opening.s1])
      steel.push(bar(onWall(s, outerFace, opening.y0), onWall(s, outerFace, opening.y1), 0.2, 0.06, out));
    for (const y of [opening.y0 + 0.02, opening.y1])
      steel.push(bar(onWall(opening.s0 - 0.03, outerFace, y), onWall(opening.s1 + 0.03, outerFace, y), 0.2, 0.06, UP));
    const w = (opening.s1 - opening.s0) / 3,
      open = [0.12, 0.42, 0.05, 0.3, 0, 0.5][side];
    for (let i = 0; i < 3; i++) {
      const d = outerFace + (i === 1 ? 0.045 : -0.03),
        a = opening.s0 + w * i + (i === 1 ? w * open : 0) + 0.02,
        b = a + w - 0.02,
        y0 = opening.y0 + 0.05,
        y1 = opening.y1 - 0.04; // the middle one slides
      for (const s of [a + 0.02, b - 0.02]) steel.push(bar(onWall(s, d, y0), onWall(s, d, y1), 0.04, 0.05, out));
      for (const y of [y0 + 0.02, y1 - 0.02]) steel.push(bar(onWall(a, d, y), onWall(b, d, y), 0.04, 0.05, UP));
      glass.push(quad(onWall(a, d, y0), onWall(b, d, y0), onWall(b, d, y1), onWall(a, d, y1)));
    }
    for (const s of [louvre.s0, louvre.s1])
      steel.push(bar(onWall(s, outerFace, louvre.y0), onWall(s, outerFace, louvre.y1), 0.18, 0.03, out));
    for (const y of [louvre.y0, louvre.y1])
      steel.push(bar(onWall(louvre.s0, outerFace, y), onWall(louvre.s1, outerFace, y), 0.18, 0.03, UP));
    for (let i = 0; i < 6; i++) {
      const y = louvre.y0 + 0.06 + i * 0.08;
      steel.push(
        bar(
          onWall(louvre.s0, outerFace, y),
          onWall(louvre.s1, outerFace, y),
          0.09,
          0.014,
          onWall(0, 0.6, 1).map((v, j) => (j === 1 ? 1 : v)),
        ),
      );
    }
    if (side !== 5) {
      const m = onWall(2.5, 5.62 + 0.17, 8.28);
      white.push(box(0.3, 0.48, 0.66, ...m, -side * 60 * RAD));
      const c = onWall(2.44, 5.62 + 0.325, 8.28),
        n = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...out));
      steel.push(
        dress(
          new T.TorusGeometry(0.17, 0.012, 6, 20)
            .rotateX(Math.PI / 2)
            .applyQuaternion(n)
            .translate(.../** @type {Point} */ (c)),
        ),
        dress(new T.CylinderGeometry(0.05, 0.05, 0.02, 10).applyQuaternion(n).translate(.../** @type {Point} */ (c))),
      );
    }
  }
  return { steel, glass, white, wood, wall, bath };
}
/** rows of tilted panels on posts, clear of the skylight */
export function solar() {
  const panel = [],
    steel = [],
    ROOF_LEVEL = 9.45,
    tilt = 18 * RAD,
    PANEL_WIDE = 1.62,
    DEP = 1.02,
    up = 0.42,
    halfAcross = Math.cos(tilt) * DEP * 0.5,
    halfRise = Math.sin(tilt) * DEP * 0.5;
  for (const z of [-4.35, -2.95, -1.5, 1.5, 2.95, 4.35]) {
    const far = Math.abs(z) + 0.55,
      edge = Math.min(5.35, (6.45 - far) * 1.732 - 0.1),
      list = [];
    if (Math.abs(z) < 2)
      for (const e of [-1, 1]) for (let x = 2.95; x + PANEL_WIDE / 2 <= edge; x += PANEL_WIDE + 0.03) list.push(e * x);
    else {
      const n = Math.floor((edge * 2) / (PANEL_WIDE + 0.03));
      for (let i = 0; i < n; i++) list.push((i - (n - 1) / 2) * (PANEL_WIDE + 0.03));
    }
    for (const x of list) {
      const q = (dx, v, h) => [
        x + dx,
        ROOF_LEVEL + up + halfRise * -v * 1 + h * Math.cos(tilt),
        z + halfAcross * v + h * Math.sin(tilt),
      ];
      panel.push(
        bar(q(-PANEL_WIDE / 2, 0, 0), q(PANEL_WIDE / 2, 0, 0), DEP, 0.035, [0, Math.cos(tilt), Math.sin(tilt)]),
      );
      for (const v of [-0.55, 0.55])
        steel.push(bar(q(-PANEL_WIDE / 2, v, -0.045), q(PANEL_WIDE / 2, v, -0.045), 0.04, 0.04, UP));
      for (const dx of [-0.5, 0.5]) {
        for (const v of [-0.55, 0.55]) {
          const t = q(dx, v, -0.06);
          steel.push(
            bar([t[0], ROOF_LEVEL, t[2]], t, 0.04, 0.04),
            box(0.14, 0.012, 0.14, t[0], ROOF_LEVEL + 0.006, t[2]),
          );
        }
        const a = q(dx, -0.55, -0.08),
          b = q(dx, 0.55, -0.06);
        steel.push(bar([a[0], a[1], a[2]], [b[0], ROOF_LEVEL + 0.04, b[2]], 0.025, 0.025));
      }
    }
  }
  return { panel, steel };
}
