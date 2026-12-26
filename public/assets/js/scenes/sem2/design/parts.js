// Everything the Rhino model doesn't have: footings, the opened joint, the floor build-up and the skylight.
// Sizes marked (new) are assumptions: the boards draw these parts without dimensions.
import * as T from "three";
import { nextPiece } from "../look/pen.js";
const v3 = (a) => new T.Vector3(...a);
/** Any solid, with stroke coordinates in metres added */
export function dress(g, along) {
  g = g.index ? g.toNonIndexed() : g;
  const P = g.attributes.position,
    N = g.attributes.normal,
    n = P.count,
    q = new Float32Array(n * 2),
    id = new Float32Array(n).fill(nextPiece()),
    a = new T.Vector3(),
    f = new T.Vector3(),
    t = new T.Vector3(),
    b = new T.Vector3(),
    y = along ? v3(along).normalize() : null;
  for (let i = 0; i < n; i += 3) {
    f.set(0, 0, 0);
    for (let k = 0; k < 3; k++) f.add(a.fromBufferAttribute(N, i + k));
    f.normalize();
    if (y && Math.abs(f.dot(y)) < 0.8) t.copy(y);
    else {
      t.set(0, 1, 0).cross(f);
      if (t.length() < 0.2) t.set(1, 0, 0);
      t.normalize();
    }
    b.crossVectors(f, t);
    for (let k = 0; k < 3; k++) {
      a.fromBufferAttribute(P, i + k);
      q[(i + k) * 2] = a.dot(t);
      q[(i + k) * 2 + 1] = a.dot(b);
    }
  }
  g.computeBoundingBox();
  const rg = new Float32Array(n * 4),
    rx = new Float32Array(n * 2),
    bb = g.boundingBox;
  for (let i = 0; i < n; i++) {
    rg.set([bb.min.z + 0.001, bb.max.z - 0.001, bb.min.y, bb.max.y], i * 4);
    rx.set([bb.min.x, bb.max.x], i * 2);
  }
  g.setAttribute("rng", new T.BufferAttribute(rg, 4));
  g.setAttribute("rnx", new T.BufferAttribute(rx, 2));
  g.setAttribute("q", new T.BufferAttribute(q, 2));
  g.setAttribute("id", new T.BufferAttribute(id, 1));
  if (!g.attributes.uv) g.setAttribute("uv", new T.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
export const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0) =>
  dress(new T.BoxGeometry(w, h, d).applyMatrix4(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)));
/** A bar from a to b: width across, depth */
export function bar(a, b, w, d, up = [0, 0, 1]) {
  a = v3(a);
  b = v3(b);
  const y = b.clone().sub(a),
    L = y.length();
  y.normalize();
  const z = v3(up);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = y.clone().cross(z),
    m = new T.Matrix4().makeBasis(x, y, z).setPosition(a.add(b).multiplyScalar(0.5));
  return dress(new T.BoxGeometry(w, L, d).applyMatrix4(m), y.toArray());
}
export function hexa(r, y0, y1, turn = 0, r2 = 0) {
  const pts = (R) =>
    [...Array(6)].map(
      (_, i) => new T.Vector2(Math.cos((i * Math.PI) / 3 + turn) * R, Math.sin((i * Math.PI) / 3 + turn) * R),
    );
  const s = new T.Shape(pts(r));
  if (r2) s.holes.push(new T.Path(pts(r2)));
  return dress(
    new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0),
  );
}
export const bolt = (p, dir, r = 0.018, h = 0.02) => {
  const m = new T.Matrix4()
    .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v3(dir).normalize()))
    .setPosition(...p);
  return dress(new T.CylinderGeometry(r, r, h, 6).applyMatrix4(m));
};
export const COLS = [...Array(6)].map((_, i) => {
  const a = Math.PI / 6 + (i * Math.PI) / 3;
  return [6.4 * Math.cos(a), 6.4 * Math.sin(a)];
});
export const PAD = { w: 0.95, h: 0.35, y: -1.15 };
export function footings() {
  const conc = [],
    steel = [],
    bed = [];
  for (const [x, z] of COLS) {
    bed.push(box(1.25, 0.16, 1.25, x, PAD.y - 0.13, z, -Math.atan2(z, x)));
    conc.push(box(1.1, 0.05, 1.1, x, PAD.y - 0.025, z, -Math.atan2(z, x))); // stone bed and blinding
    const a = Math.atan2(z, x);
    conc.push(
      box(PAD.w, PAD.h, PAD.w, x, PAD.y + PAD.h / 2, z, -a),
      box(0.36, 0.62, 0.36, x, PAD.y + PAD.h + 0.31, z, -a),
    ); // pad and stub (new)
    const top = PAD.y + PAD.h + 0.62;
    steel.push(box(0.32, 0.022, 0.32, x, top + 0.011, z, -a)); // base plate
    for (const [i, j] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const c = Math.cos(a),
        s = Math.sin(a),
        u = i * 0.125,
        w = j * 0.125,
        bx = x + c * u - s * w,
        bz = z + s * u + c * w;
      steel.push(
        bolt([bx, top + 0.035, bz], [0, 1, 0]),
        bar([bx, top - 0.34, bz], [bx, top + 0.055, bz], 0.018, 0.018),
      );
    }
    for (let k = -3; k <= 3; k++) {
      const c = Math.cos(a),
        s = Math.sin(a),
        u = k * 0.135;
      steel.push(
        bar(
          [x + c * u - s * 0.42, PAD.y + 0.07, z + s * u + c * 0.42],
          [x + c * u + s * 0.42, PAD.y + 0.07, z + s * u - c * 0.42],
          0.016,
          0.016,
          [0, 1, 0],
        ),
        bar(
          [x - s * u - c * 0.42, PAD.y + 0.09, z + c * u - s * 0.42],
          [x - s * u + c * 0.42, PAD.y + 0.09, z + c * u + s * 0.42],
          0.016,
          0.016,
          [0, 1, 0],
        ),
      );
    }
  }
  return { conc, steel, bed };
}
/** Strip footings under the walls between the ground-floor rooms (new), from the walls' own outline */
export const strip = (x0, z0, x1, z1) => bar([x0, -0.6, z0], [x1, -0.6, z1], 0.46, 0.24, [0, 1, 0]);
/** The front joint, from the frame connection detail: plate, bolts, steel sections, services duct */
export function joint([x, y, z]) {
  const steel = [],
    plate = [],
    duct = [],
    F = z + 0.105,
    arms = [
      [3.77, 3.3],
      [-3.77, 3.3],
      [1, 0],
      [-1, 0],
      [0, -1],
    ].map(([a, b]) => {
      const l = Math.hypot(a, b);
      return [a / l, b / l];
    });
  for (const [a, b] of arms) {
    // an I-section inside each casing
    const n = [-b, a],
      P = (t, s, d) => [x + a * t + n[0] * s, y + b * t + n[1] * s, z + d],
      L = b < 0 ? 1.0 : 1.15;
    steel.push(
      bar(P(0.12, 0.058, 0), P(L, 0.058, 0), 0.014, 0.11),
      bar(P(0.12, -0.058, 0), P(L, -0.058, 0), 0.014, 0.11),
      bar(P(0.12, 0, 0), P(L, 0, 0), 0.11, 0.012),
    );
    for (const [t, s] of [
      [0.27, 0.035],
      [0.27, -0.035],
      [0.35, 0],
    ])
      plate.push(bolt(P(t, s, 0.118), [0, 0, 1], 0.017, 0.022));
  }
  // one plate cut to all five arms
  const w = 0.075,
    pts = [],
    order = [...arms].sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  order.forEach(([a, b], i) => {
    const [c2, d2] = order[(i + 1) % 5],
      L = 0.42;
    pts.push([a * L + b * w, b * L - a * w], [a * L - b * w, b * L + a * w]);
    const k = a * d2 - b * c2,
      r = (w * (1 + a * c2 + b * d2)) / Math.max(k, 0.2);
    pts.push([a * r - b * w, b * r + a * w]);
  });
  const s = new T.Shape(pts.map((p) => new T.Vector2(...p)));
  plate.push(dress(new T.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }).translate(x, y, F - 0.018)));
  for (const s2 of [-0.022, 0.022])
    duct.push(bar([x + s2, y - 1, z + 0.035], [x + s2, y - 0.43, z + 0.035], 0.036, 0.036));
  return { steel, plate, duct };
}
export const LAYERS = [
  ["terrazzo", 0.1, "Epoxy terrazzo", "slip resistant, easy to clean"],
  ["screed", 0.12, "Screeding"],
  ["membrane", 0.012, "Waterproofing membrane"],
  ["gravel", 0.24, "Subgrade"],
  ["soil", 0.24, "Compacted soil"],
];
/** The hexagon opening is in the Rhino roof; its trimmers, curb, bars, glass and fixings are new */
export function skylight() {
  const R = 1.62,
    Y = 9.45,
    t = Math.PI / 6,
    H = 0.32,
    peak = [0, Y + H + 0.62, 0],
    steel = [],
    timber = [],
    glass = [],
    flash = [],
    fix = [],
    P = (r, y, i) => [r * Math.cos(t + (i * Math.PI) / 3), y, r * Math.sin(t + (i * Math.PI) / 3)],
    mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  timber.push(hexa(R + 0.09, Y - 0.02, Y + H, t, R - 0.01)); // curb
  flash.push(
    hexa(R + 0.36, Y + 0.004, Y + 0.016, t, R + 0.09),
    hexa(R + 0.105, Y + 0.016, Y + 0.2, t, R + 0.092),
    hexa(R + 0.15, Y + H, Y + H + 0.018, t, R - 0.03),
  );
  steel.push(dress(new T.CylinderGeometry(0.15, 0.15, 0.1, 6).rotateY(0).translate(0, peak[1] - 0.03, 0)));
  for (let i = 0; i < 6; i++) {
    const a = P(R + 0.05, Y + H + 0.03, i),
      b = P(R + 0.05, Y + H + 0.03, i + 1),
      top = P(0.12, peak[1], i),
      top2 = P(0.12, peak[1], i + 1);
    steel.push(
      bar(a, top, 0.05, 0.07, [0, 1, 0]),
      bar(a, b, 0.05, 0.05, [0, 1, 0]),
      bar(mix(a, top, 0.5), mix(b, top2, 0.5), 0.032, 0.045, [0, 1, 0]),
      bar(mix(a, b, 0.5), mix(mix(a, top, 0.5), mix(b, top2, 0.5), 0.5), 0.028, 0.04, [0, 1, 0]),
    );
    // the ring beam under the curb is in structure.js
    const lift = 0.055,
      tri = new T.BufferGeometry().setFromPoints(
        [a, b, top2, a, top2, top].flat(0).map((p) => new T.Vector3(p[0], p[1] + lift, p[2])),
      );
    tri.computeVertexNormals();
    const nn = tri.attributes.normal;
    if (nn.getY(0) < 0) {
      const p = tri.attributes.position;
      for (let k = 0; k < 6; k += 3) {
        const A = v3([p.getX(k), p.getY(k), p.getZ(k)]);
        p.setXYZ(k, p.getX(k + 1), p.getY(k + 1), p.getZ(k + 1));
        p.setXYZ(k + 1, A.x, A.y, A.z);
      }
      tri.computeVertexNormals();
    }
    glass.push(dress(tri));
    flash.push(
      bar(
        mix(a, top, 0.02).map((v, k) => v + (k === 1 ? 0.075 : 0)),
        mix(a, top, 0.98).map((v, k) => v + (k === 1 ? 0.075 : 0)),
        0.075,
        0.012,
        [0, 1, 0],
      ),
    ); // capping
    for (const k of [0.12, 0.32, 0.52, 0.72, 0.9]) {
      const p = mix(a, top, k);
      fix.push(bolt([p[0], p[1] + 0.09, p[2]], [0, 1, 0], 0.013, 0.016));
    }
    for (const k of [0.15, 0.38, 0.62, 0.85]) {
      const p = mix(P(R + 0.115, Y + 0.1, i), P(R + 0.115, Y + 0.1, i + 1), k),
        n = [Math.cos(t + ((i + 0.5) * Math.PI) / 3), 0, Math.sin(t + ((i + 0.5) * Math.PI) / 3)];
      fix.push(bolt(p, n, 0.015, 0.02));
    }
    const e = P(R + 0.16, Y + 0.12, i),
      dir = [Math.cos(t + (i * Math.PI) / 3), 0, Math.sin(t + (i * Math.PI) / 3)];
    steel.push(
      bar(
        [e[0] - dir[0] * 0.04, Y + 0.012, e[2] - dir[2] * 0.04],
        [e[0] - dir[0] * 0.04, Y + 0.24, e[2] - dir[2] * 0.04],
        0.09,
        0.012,
        dir,
      ),
      bar([e[0], Y + 0.02, e[2]], [e[0] + dir[0] * 0.14, Y + 0.02, e[2] + dir[2] * 0.14], 0.09, 0.012, [0, 1, 0]),
    );
    fix.push(
      bolt([e[0] + dir[0] * 0.07, Y + 0.034, e[2] + dir[2] * 0.07], [0, 1, 0], 0.017, 0.02),
      bolt([e[0] - dir[0] * 0.028, Y + 0.17, e[2] - dir[2] * 0.028], dir, 0.017, 0.02),
    ); // cleats
  }
  return { steel, timber, glass, flash, fix };
}
