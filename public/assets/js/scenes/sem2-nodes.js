// The connection at every joint, after the student's frame connection detail: each timber ends in a steel shoe, and a pair of
// plates cut to the shape of the joint clamps the shoes together. Floor beams meet on bolted end plates. Sizes indicative.
import * as T from "three";
import { bolt, box, dress } from "./sem2-parts.js";
const D = Math.PI / 180,
  UP = [0, 1, 0],
  DP = 6.43,
  V3 = (p) => new T.Vector3(...p);
const pol = (a, r, y) => [Math.cos(a * D) * r, y, Math.sin(a * D) * r],
  up3 = new T.Vector3(0, 1, 0);
const shoe = (a, b, r, from, to) => {
  const p = V3(a),
    d = V3(b).sub(p).normalize(),
    g = new T.CylinderGeometry(r, r, to - from, 18).applyQuaternion(new T.Quaternion().setFromUnitVectors(up3, d));
  const c = p.addScaledVector(d, (from + to) / 2);
  return dress(g.translate(c.x, c.y, c.z));
};
export function nodes() {
  const shoes = [],
    plates = [],
    front = { shoes: [], plates: [] },
    floor = [];
  for (let k = 0; k < 6; k++) {
    const phi = (30 + 60 * k) * D,
      n = [Math.cos(phi), 0, Math.sin(phi)],
      X = [Math.sin(phi), 0, -Math.cos(phi)],
      P = (x, y, d) => [X[0] * x + n[0] * d, y, X[2] * x + n[2] * d],
      M = new T.Matrix4().makeBasis(V3(X), up3, V3(n));
    const plate = (cx, cy, arms, out, w = 0.095, L = 0.5, side = 0) => {
      // side: the plate stops on the fold where two faces of the frame meet
      const A = arms
          .map(([a, b]) => {
            const l = Math.hypot(a, b);
            return [a / l, b / l];
          })
          .sort((p, q) => Math.atan2(p[1], p[0] * (side || 1)) - Math.atan2(q[1], q[0] * (side || 1))),
        pts = [];
      if (side) A.sort((p, q) => p[1] - q[1]);
      const s = side || 1,
        E = A.map(([a, b]) => [a * s, b]); // always worked out opening to the right
      if (side) {
        const [a, b] = E[0];
        pts.push([0, (-w * b * b) / Math.max(a, 0.2) - w * a]);
      }
      E.forEach(([a, b], i) => {
        pts.push([a * L + b * w, b * L - a * w], [a * L - b * w, b * L + a * w]);
        if (side && i === E.length - 1) {
          pts.push([0, (w * b * b) / Math.max(a, 0.2) + w * a]);
          return;
        }
        const [c, d] = E[(i + 1) % E.length],
          q = a * d - b * c,
          dot = a * c + b * d;
        if (q <= 0.05) {
          pts.push([-b * w, a * w], [d * w, -c * w]);
          return;
        }
        const r = (w * (1 + dot)) / q;
        pts.push([a * r - b * w, b * r + a * w]);
      });
      const sh = new T.Shape(pts.map(([a, b]) => new T.Vector2(a * s, b))),
        list = out.plates;
      for (const d of [DP + 0.158, DP - 0.176])
        list.push(
          dress(
            new T.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }).applyMatrix4(
              new T.Matrix4().makeTranslation(...P(cx, cy, d)).multiply(M),
            ),
          ),
        );
      for (const [a, b] of A)
        for (const [t, u] of [
          [L - 0.08, 0.045],
          [L - 0.08, -0.045],
          [L - 0.2, 0.045],
          [L - 0.2, -0.045],
        ])
          list.push(bolt(P(cx + a * t - b * u, cy + b * t + a * u, DP + 0.186), n, 0.019, 0.022));
    };
    const H = 3.75,
      col = P(0, 3.02, DP),
      top = P(0, 9.28, DP),
      e = [-1, 1].map((s) => P(s * H, 6.3, DP)),
      out = k === 1 ? front : { shoes, plates };
    // on the column: two diagonals, the ring beam either side, the column below
    for (const q of e) {
      out.shoes.push(shoe(col, q, 0.166, 0.2, 0.62));
      shoes.push(shoe(q, col, 0.166, 0.24, 0.66), shoe(q, top, 0.166, 0.24, 0.66), shoe(top, q, 0.166, 0.2, 0.62));
    }
    out.shoes.push(shoe(P(0, 3.02, DP - 0.06), P(0, 0, DP - 0.06), 0.14, 0.18, 0.6));
    plate(
      0,
      3.02,
      [
        [H, 3.28],
        [-H, 3.28],
        [1, 0],
        [-1, 0],
        [0, -1],
      ],
      out,
    );
    plate(
      0,
      9.28,
      [
        [H, -2.98],
        [-H, -2.98],
      ],
      { plates },
    );
    // at the corners: a folded pair, one leaf on each face
    for (const s of [-1, 1]) {
      plate(
        s * H,
        6.3,
        [
          [-s * H, -3.28],
          [-s, 0],
          [-s * H, 2.98],
        ],
        { plates },
        0.095,
        0.56,
        -s,
      );
      plate(s * H, 3.0, [[-s, 0]], { plates }, 0.09, 0.4, -s);
    }
    const a = 60 * k,
      b = a + 60,
      c0 = pol(a, 7.5, 0),
      c1 = pol(b, 7.5, 0);
    for (const y of [3, 6.3]) {
      const p = [c0[0], y, c0[2]],
        q = [c1[0], y, c1[2]];
      shoes.push(shoe(p, q, 0.092, 0.1, 0.5), shoe(q, p, 0.092, 0.1, 0.5));
    }
    {
      const p = pol(a + 30, 6.5, 9.3),
        q = pol(a + 90, 6.5, 9.3);
      shoes.push(shoe(p, q, 0.116, 0.12, 0.5), shoe(q, p, 0.116, 0.12, 0.5));
    }
    // the pin through each corner, with a cap at either end
    for (const y of [3, 6.3]) {
      const p = pol(a, 7.42, 0),
        h = y > 5 ? 0.3 : 0.13;
      shoes.push(dress(new T.CylinderGeometry(0.07, 0.07, h * 2, 14).translate(p[0], y, p[2])));
      for (const j of [-1, 1])
        plates.push(dress(new T.CylinderGeometry(0.105, 0.105, 0.03, 14).translate(p[0], y + j * h, p[2])));
    }
  }
  // floor beams: a bolted end plate where each meets the frame, flanged discs where they meet at the centre, splice plates where the star beams cross
  const end = (a, r, y, h, w) => {
    const p = pol(a, r, y),
      o = pol(a, -1, 0),
      R = -a * D;
    floor.push(box(0.022, h, w, ...p, R));
    for (const i of [-1, 1])
      for (const j of [-1, 0, 1]) {
        const t = [-Math.sin(a * D) * i * w * 0.33, j * h * 0.33, Math.cos(a * D) * i * w * 0.33];
        floor.push(
          bolt([p[0] + o[0] * 0.012 + t[0], p[1] + t[1], p[2] + o[2] * 0.012 + t[2]], [o[0], 0, o[2]], 0.016, 0.022),
        );
      }
  };
  for (let k = 0; k < 6; k++) {
    end(30 + k * 60, 6.2, 5.98, 0.4, 0.22);
    end(k * 60, 7.28, 5.98, 0.4, 0.22);
    end(k * 60, 7.28, 2.85, 0.34, 0.2);
    end(30 + k * 60, 2.0, 9.18, 0.3, 0.2);
    const t = pol(30 + k * 60, 3.25, 0);
    floor.push(
      box(0.26, 0.03, 0.26, t[0], 5.835, t[2], -(30 + k * 60) * D),
      box(0.26, 0.024, 0.26, t[0], 6.312, t[2], -(30 + k * 60) * D),
      box(0.24, 0.024, 0.24, t[0], 9.055, t[2], -(30 + k * 60) * D),
    );
    for (const i of [-0.09, 0.09])
      for (const j of [-0.09, 0.09]) {
        const q = [t[0] + i, 0, t[2] + j];
        floor.push(bolt([q[0], 5.81, q[2]], [0, -1, 0], 0.018, 0.028), bolt([q[0], 6.33, q[2]], UP, 0.018, 0.028));
      }
    if (k !== 4 && k !== 5) {
      const v = pol(k * 60, 3.73, 0);
      for (const y of [2.692, 3.0])
        floor.push(dress(new T.CylinderGeometry(0.27, 0.27, 0.016, 6).rotateY(-k * 60 * D).translate(v[0], y, v[2])));
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) * 60 * D;
        floor.push(bolt([v[0] + Math.cos(a) * 0.18, 2.676, v[2] + Math.sin(a) * 0.18], [0, -1, 0], 0.017, 0.022));
      }
    }
  }
  for (const y of [5.836, 6.138]) floor.push(dress(new T.CylinderGeometry(0.52, 0.52, 0.02, 36).translate(0, y, 0)));
  for (let k = 0; k < 12; k++)
    for (const r of [0.33, 0.44])
      for (const s of [-0.04, 0.04]) {
        const a = k * 30 * D,
          p = [Math.cos(a) * r - Math.sin(a) * s, 0, Math.sin(a) * r + Math.cos(a) * s];
        floor.push(bolt([p[0], 5.82, p[2]], [0, -1, 0], 0.013, 0.02), bolt([p[0], 6.152, p[2]], UP, 0.013, 0.02));
      }
  return { shoes, plates, front, floor };
}
