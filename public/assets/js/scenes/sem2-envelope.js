// Stairs, glass railings, top-floor windows and solar panels. Windows, louvres, fan units and the panels on posts follow the
// student's elevations; railing and stair construction is worked out here, sizes indicative.
import * as T from "three";
import { bar, bolt, box, dress } from "./sem2-parts.js";
const D = Math.PI / 180,
  UP = [0, 1, 0],
  sec = (deg, s, d, y) => {
    const c = Math.cos(deg * D),
      n = Math.sin(deg * D);
    return [c * d - n * s, y, n * d + c * s];
  };
const c2 = sec(-60, 0.35, 4.18, 0);
/** centre, clear radius of the opening, first tread's angle, floor levels, stair radii. The floor stays in as a landing for 72 degrees after `from` */
export const FLIGHTS = [
  { c: [0.075, -4.365], r: 1.6, from: 0, y0: 0, y1: 3.15, in: 0.34, out: 1.45 },
  { c: [c2[0], c2[2]], r: 1.32, from: 30, y0: 3.15, y1: 6.3, in: 0.3, out: 1.2 },
];
const N = 20,
  STEP = 288 / N,
  quad = (a, b, c, d) => {
    const g = new T.BufferGeometry().setFromPoints([a, b, c, a, c, d].map((p) => new T.Vector3(...p)));
    g.computeVertexNormals();
    return dress(g);
  };
export function stairs() {
  const steel = [],
    wood = [],
    rail = [],
    hand = [];
  for (const f of FLIGHTS) {
    const p = (a, r, y) => [f.c[0] + Math.cos((f.from - a) * D) * r, f.y0 + y, f.c[1] + Math.sin((f.from - a) * D) * r],
      rise = (a) => (a / STEP) * 0.15 + 0.15;
    steel.push(
      dress(new T.CylinderGeometry(0.06, 0.06, 3, 14).translate(f.c[0], f.y0 + 1.5, f.c[1])),
      box(0.3, 0.02, 0.3, f.c[0], f.y0 + 0.01, f.c[1]),
    );
    for (let i = 0; i < N; i++) {
      const a = i * STEP,
        b = a + STEP + 1.2,
        y = 0.15 * (i + 1),
        s = new T.Shape(
          [
            [a, f.in],
            [a, f.out],
            [(a + b) / 2, f.out],
            [b, f.out],
            [b, f.in],
          ].map(([q, r]) => {
            const v = p(q, r, 0);
            return new T.Vector2(v[0], v[2]);
          }),
        );
      wood.push(
        dress(
          new T.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false })
            .rotateX(Math.PI / 2)
            .translate(0, f.y0 + y, 0),
        ),
      );
      for (const q of [a + 2.5, a + STEP - 2.5])
        steel.push(bar(p(q, f.in, y - 0.065), p(q, f.out, y - 0.065), 0.04, 0.04, UP)); // angles the tread is screwed to
      for (const [r, qs] of [
        [f.out + 0.03, [a + STEP * 0.25, a + STEP * 0.75]],
        [f.in - 0.03, [a + STEP * 0.5]],
      ])
        for (const q of qs) rail.push(bar(p(q, r, rise(q) - 0.05), p(q, r, rise(q) + 0.93), 0.016, 0.016));
    }
    for (const r of [f.in - 0.03, f.out + 0.03])
      for (let k = 0; k < N * 2; k++) {
        const a = k * STEP * 0.5,
          b = a + STEP * 0.5;
        steel.push(bar(p(a, r, rise(a) - 0.13), p(b, r, rise(b) - 0.13), 0.02, 0.26, UP));
        hand.push(bar(p(a, r, rise(a) + 0.95), p(b + 0.6, r, rise(b) + 0.95), 0.045, 0.045, UP));
      }
    for (const r of [f.in - 0.03, f.out + 0.03])
      for (const a of [0, 288]) {
        const y = Math.min(rise(a), 3.15);
        rail.push(bar(p(a, r, a ? y - 0.2 : 0), p(a, r, y + 0.97), 0.04, 0.04));
        if (!a) {
          const q = p(0, r, 0.008);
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
    H = 1.1;
  const run = (pts, y, step = 1.25) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) continue;
      const n = Math.max(1, Math.round(L / step)),
        at = (k, h) => [a[0] + (b[0] - a[0]) * k, y + h, a[1] + (b[1] - a[1]) * k],
        g = Math.min(0.015, L * 0.02) / L;
      steel.push(bar(at(0, 0.07), at(1, 0.07), 0.07, 0.14, UP), bar(at(0, H), at(1, H), 0.05, 0.04, UP));
      for (let k = 0; k < n; k++)
        glass.push(
          quad(at(k / n + g, 0.14), at((k + 1) / n - g, 0.14), at((k + 1) / n - g, H - 0.02), at(k / n + g, H - 0.02)),
        );
      if (step > 1)
        for (let k = 0; k < n; k++)
          for (const e of [0.25, 0.75]) {
            const q = at((k + e) / n, 0.07),
              nx = (b[1] - a[1]) / L,
              nz = -(b[0] - a[0]) / L;
            for (const s of [-1, 1])
              fix.push(bolt([q[0] + nx * s * 0.036, q[1], q[2] + nz * s * 0.036], [nx * s, 0, nz * s], 0.016, 0.012));
          }
    }
  };
  const hex = (R, k, y) => {
      const p = sec(k * 60, 0, R, y);
      return [p[0], p[2]];
    },
    xz = (deg, s, d) => {
      const p = sec(deg, s, d, 0);
      return [p[0], p[2]];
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
      e = xz(k * 60, 0, 7.17),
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
        const p = [f.c[0] + Math.cos(q * D) * r, f.c[1] + Math.sin(q * D) * r];
        if (keep && !keep(p)) {
          run(line, f.y1, 0.6);
          line = [];
        } else line.push(p);
      }
      run(line, f.y1, 0.6);
    },
    edge = (f) => {
      const c = Math.cos((f.from + 1) * D),
        s = Math.sin((f.from + 1) * D);
      run(
        [
          [f.c[0] + c * 0.1, f.c[1] + s * 0.1],
          [f.c[0] + c * (f.r + 0.05), f.c[1] + s * (f.r + 0.05)],
        ],
        f.y1,
        1.6,
      );
    };
  const [a, b] = FLIGHTS;
  arc(a, 141.8, 360, 1.65);
  edge(a);
  {
    const l = hex(3.87, 4),
      r = hex(3.87, 5);
    run([l, [a.c[0] - 1.297, l[1]]], 3.15);
    run([r, [0.52, r[1]]], 3.15);
  }
  arc(b, 104, 390, 1.37, (p) => {
    const d = p[0] * Math.cos(-60 * D) + p[1] * Math.sin(-60 * D);
    return d > 3 && d < 5.42;
  });
  edge(b);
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
    dO = 5.55;
  for (let k = 0; k < 6; k++) {
    const p = (s, d, y) => sec(k * 60, s, d, y),
      R = -k * 60 * D,
      [e0, e1] = DOOR.slice(k === 5 ? 2 : 0),
      dI = 2.81,
      sw = k === 5 ? 1.5 : 1.45 + (k % 3) * 0.06;
    for (const s of [e0, e1]) wood.push(bar(p(s, dI, 6.3), p(s, dI, 8.42), 0.34, 0.06, p(0, 1, 0)));
    wood.push(bar(p(e0 - 0.03, dI, 8.4), p(e1 + 0.03, dI, 8.4), 0.34, 0.06, UP)); // frame, and the leaf standing open into the room
    {
      const L = e1 - e0 - 0.08,
        q = (t, y) => p(e0 + 0.05 + Math.cos(sw) * t, dI + 0.17 + Math.sin(sw) * t, y),
        f = p(-Math.sin(sw), Math.cos(sw), 0);
      wood.push(bar(q(0, 7.36), q(L, 7.36), 2.04, 0.045, f));
      for (const e of [-1, 1]) {
        const h = q(L - 0.09, 7.3),
          v = e * 0.05;
        steel.push(box(0.12, 0.03, 0.03, h[0] + f[0] * v, h[1], h[2] + f[2] * v, R));
      }
    }
    if (k !== 5) {
      const s = 1.15,
        m = (a, b, y0, y1) => wall.push(bar(p(s, a, (y0 + y1) / 2), p(s, b, (y0 + y1) / 2), 0.09, y1 - y0, UP));
      m(2.95, 3.25, 6.3, 9.29);
      m(3.95, 5.47, 6.3, 9.29);
      m(3.25, 3.95, 8.4, 9.29); // bathroom wall with its own door
      wood.push(bar(p(s + 0.05, 3.27, 7.34), p(s + 0.6, 3.6, 7.34), 0.045, 2.06, UP));
      bath.push(
        box(0.42, 0.4, 0.36, ...p(2.1, 4.55, 6.5), R),
        box(0.18, 0.42, 0.4, ...p(2.32, 4.55, 6.86), R),
        box(0.36, 0.12, 0.46, ...p(1.5, 5.2, 7.12), R),
        box(0.1, 0.78, 0.1, ...p(1.5, 5.25, 6.69), R),
      );
    }
    if (k !== 5) {
      const th = k * 60 - 30,
        u = (r, v, y) => {
          const c = Math.cos(th * D),
            n = Math.sin(th * D);
          return [c * r - n * v, y, n * r + c * v];
        },
        B = (l, h, w, r, v, y) => box(l, h, w, ...u(r, v, y), -th * D); // bed along the side wall, clear of the door
      bath.push(
        B(1.9, 0.3, 1.1, 4.52, 0.68, 6.48),
        B(1.86, 0.14, 1.06, 4.52, 0.68, 6.7),
        B(0.34, 0.1, 0.78, 3.82, 0.68, 6.82),
      );
      wood.push(B(0.06, 0.95, 1.14, 3.54, 0.68, 6.775));
      wood.push(
        box(0.95, 0.04, 0.48, ...p(0.86, 4.72, 7.03), R),
        box(0.03, 0.72, 0.44, ...p(0.86, 4.28, 6.66), R),
        box(0.03, 0.72, 0.44, ...p(0.86, 5.16, 6.66), R),
        box(0.38, 0.04, 0.38, ...p(0.42, 4.72, 6.75), R),
        box(0.36, 0.4, 0.03, ...p(0.25, 4.72, 6.97), R + Math.PI / 2),
      );
      for (const [a, b] of [
        [0.27, 4.57],
        [0.27, 4.87],
        [0.57, 4.57],
        [0.57, 4.87],
      ])
        wood.push(box(0.03, 0.44, 0.03, ...p(a, b, 6.52), R));
    } // desk and chair
    else {
      const d = 2.35,
        mid = -0.27,
        L = 1.66;
      bath.push(box(0.56, 0.78, L, ...p(mid, d, 6.77), R));
      wood.push(box(0.62, 0.04, L + 0.04, ...p(mid, d - 0.02, 7.2), R));
      for (let i = 1; i < 4; i++)
        steel.push(box(0.01, 0.7, 0.012, ...p(mid - L / 2 + (L * i) / 4, d - 0.285, 6.77), R)); // kitchen counter: doors, sink, tap, hob, shelf
      steel.push(
        box(0.36, 0.015, 0.46, ...p(-0.68, d, 7.225), R),
        box(0.03, 0.26, 0.03, ...p(-0.68, d + 0.22, 7.35), R),
        box(0.18, 0.025, 0.025, ...p(-0.68, d + 0.14, 7.47), R),
        box(0.44, 0.015, 0.52, ...p(0.18, d, 7.225), R),
      );
      for (const [a, b] of [
        [0.05, -0.1],
        [0.05, 0.1],
        [0.31, -0.1],
        [0.31, 0.1],
      ])
        steel.push(dress(new T.CylinderGeometry(0.075, 0.075, 0.02, 14).translate(...p(a, d + b, 7.24))));
      wood.push(box(0.26, 0.035, L, ...p(mid, 2.53, 7.95), R));
      for (let i = 0; i < 6; i++)
        bath.push(dress(new T.CylinderGeometry(0.05, 0.045, 0.13, 10).translate(...p(-0.9 + i * 0.25, 2.53, 8.035))));
    }
    {
      const m = sec(240, 0.93, 2.34, 0);
      if (k === 4) {
        bath.push(box(0.5, 1.75, 0.42, m[0], 7.18, m[2], R));
        steel.push(
          box(0.02, 0.012, 0.42, ...sec(240, 0.93, 2.085, 7.45), R),
          box(0.03, 0.3, 0.02, ...sec(240, 0.79, 2.075, 7.7), R),
        );
      }
    } // fridge
    const W = WIN,
      L = LOUVRE,
      out = p(0, 1, 0);
    for (const s of [W.s0, W.s1]) steel.push(bar(p(s, dO, W.y0), p(s, dO, W.y1), 0.2, 0.06, out));
    for (const y of [W.y0 + 0.02, W.y1]) steel.push(bar(p(W.s0 - 0.03, dO, y), p(W.s1 + 0.03, dO, y), 0.2, 0.06, UP));
    const w = (W.s1 - W.s0) / 3,
      open = [0.12, 0.42, 0.05, 0.3, 0, 0.5][k];
    for (let i = 0; i < 3; i++) {
      const d = dO + (i === 1 ? 0.045 : -0.03),
        a = W.s0 + w * i + (i === 1 ? w * open : 0) + 0.02,
        b = a + w - 0.02,
        y0 = W.y0 + 0.05,
        y1 = W.y1 - 0.04; // the middle one slides
      for (const s of [a + 0.02, b - 0.02]) steel.push(bar(p(s, d, y0), p(s, d, y1), 0.04, 0.05, out));
      for (const y of [y0 + 0.02, y1 - 0.02]) steel.push(bar(p(a, d, y), p(b, d, y), 0.04, 0.05, UP));
      glass.push(quad(p(a, d, y0), p(b, d, y0), p(b, d, y1), p(a, d, y1)));
    }
    for (const s of [L.s0, L.s1]) steel.push(bar(p(s, dO, L.y0), p(s, dO, L.y1), 0.18, 0.03, out));
    for (const y of [L.y0, L.y1]) steel.push(bar(p(L.s0, dO, y), p(L.s1, dO, y), 0.18, 0.03, UP));
    for (let i = 0; i < 6; i++) {
      const y = L.y0 + 0.06 + i * 0.08;
      steel.push(
        bar(
          p(L.s0, dO, y),
          p(L.s1, dO, y),
          0.09,
          0.014,
          p(0, 0.6, 1).map((v, j) => (j === 1 ? 1 : v)),
        ),
      );
    }
    if (k !== 5) {
      const m = p(2.5, 5.62 + 0.17, 8.28);
      white.push(box(0.3, 0.48, 0.66, ...m, -k * 60 * D));
      const c = p(2.44, 5.62 + 0.325, 8.28),
        n = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...out));
      steel.push(
        dress(
          new T.TorusGeometry(0.17, 0.012, 6, 20)
            .rotateX(Math.PI / 2)
            .applyQuaternion(n)
            .translate(...c),
        ),
        dress(new T.CylinderGeometry(0.05, 0.05, 0.02, 10).applyQuaternion(n).translate(...c)),
      );
    }
  }
  return { steel, glass, white, wood, wall, bath };
}
/** rows of tilted panels on posts, clear of the skylight */
export function solar() {
  const panel = [],
    steel = [],
    Y = 9.45,
    tilt = 18 * D,
    W = 1.62,
    DEP = 1.02,
    up = 0.42,
    cy = Math.cos(tilt) * DEP * 0.5,
    sy = Math.sin(tilt) * DEP * 0.5;
  for (const z of [-4.35, -2.95, -1.5, 1.5, 2.95, 4.35]) {
    const far = Math.abs(z) + 0.55,
      edge = Math.min(5.35, (6.45 - far) * 1.732 - 0.1),
      list = [];
    if (Math.abs(z) < 2) for (const e of [-1, 1]) for (let x = 2.95; x + W / 2 <= edge; x += W + 0.03) list.push(e * x);
    else {
      const n = Math.floor((edge * 2) / (W + 0.03));
      for (let i = 0; i < n; i++) list.push((i - (n - 1) / 2) * (W + 0.03));
    }
    for (const x of list) {
      const q = (dx, v, h) => [x + dx, Y + up + sy * -v * 1 + h * Math.cos(tilt), z + cy * v + h * Math.sin(tilt)];
      panel.push(bar(q(-W / 2, 0, 0), q(W / 2, 0, 0), DEP, 0.035, [0, Math.cos(tilt), Math.sin(tilt)]));
      for (const v of [-0.55, 0.55]) steel.push(bar(q(-W / 2, v, -0.045), q(W / 2, v, -0.045), 0.04, 0.04, UP));
      for (const dx of [-0.5, 0.5]) {
        for (const v of [-0.55, 0.55]) {
          const t = q(dx, v, -0.06);
          steel.push(bar([t[0], Y, t[2]], t, 0.04, 0.04), box(0.14, 0.012, 0.14, t[0], Y + 0.006, t[2]));
        }
        const a = q(dx, -0.55, -0.08),
          b = q(dx, 0.55, -0.06);
        steel.push(bar([a[0], a[1], a[2]], [b[0], Y + 0.04, b[2]], 0.025, 0.025));
      }
    }
  }
  return { panel, steel };
}
