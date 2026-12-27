// Everything the Rhino model doesn't have: footings, the opened joint, the floor build-up and the skylight.
// Sizes marked (new) are assumptions: the boards draw these parts without dimensions.
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { nextPiece } from "../look/pen.js";
const vector = (a) => new T.Vector3(...a);
/** Any solid, with stroke coordinates in metres added */
export function dress(geometry, along) {
  geometry = geometry.index ? geometry.toNonIndexed() : geometry;
  const positions = geometry.attributes.position,
    normals = geometry.attributes.normal,
    count = positions.count,
    across = new Float32Array(count * 2),
    id = new Float32Array(count).fill(nextPiece()),
    cornerA = new T.Vector3(),
    cornerB = new T.Vector3(),
    cornerC = new T.Vector3(),
    edge = new T.Vector3(),
    y = along ? vector(along).normalize() : null;
  for (let i = 0; i < count; i += 3) {
    cornerB.set(0, 0, 0);
    for (let k = 0; k < 3; k++) cornerB.add(cornerA.fromBufferAttribute(normals, i + k));
    cornerB.normalize();
    if (y && Math.abs(cornerB.dot(y)) < 0.8) cornerC.copy(y);
    else {
      cornerC.set(0, 1, 0).cross(cornerB);
      if (cornerC.length() < 0.2) cornerC.set(1, 0, 0);
      cornerC.normalize();
    }
    edge.crossVectors(cornerB, cornerC);
    for (let k = 0; k < 3; k++) {
      cornerA.fromBufferAttribute(positions, i + k);
      across[(i + k) * 2] = cornerA.dot(cornerC);
      across[(i + k) * 2 + 1] = cornerA.dot(edge);
    }
  }
  geometry.computeBoundingBox();
  const ranges = new Float32Array(count * 4),
    rangesX = new Float32Array(count * 2),
    bounds = geometry.boundingBox;
  for (let i = 0; i < count; i++) {
    ranges.set([bounds.min.z + 0.001, bounds.max.z - 0.001, bounds.min.y, bounds.max.y], i * 4);
    rangesX.set([bounds.min.x, bounds.max.x], i * 2);
  }
  geometry.setAttribute("rng", new T.BufferAttribute(ranges, 4));
  geometry.setAttribute("rnx", new T.BufferAttribute(rangesX, 2));
  geometry.setAttribute("q", new T.BufferAttribute(across, 2));
  geometry.setAttribute("id", new T.BufferAttribute(id, 1));
  if (!geometry.attributes.uv) geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(count * 2), 2));
  return geometry;
}
export const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0) =>
  dress(new T.BoxGeometry(w, h, d).applyMatrix4(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)));
/** A bar from a to b: width across, depth */
export function bar(a, b, w, d, up = [0, 0, 1]) {
  a = vector(a);
  b = vector(b);
  const y = b.clone().sub(a),
    L = y.length();
  y.normalize();
  const z = vector(up);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = y.clone().cross(z),
    matrix = new T.Matrix4().makeBasis(x, y, z).setPosition(a.add(b).multiplyScalar(0.5));
  return dress(new T.BoxGeometry(w, L, d).applyMatrix4(matrix), y.toArray());
}
export function hexa(r, y0, y1, turn = 0, r2 = 0) {
  const pts = (R) =>
    [...Array(6)].map(
      (_, i) => new T.Vector2(Math.cos((i * Math.PI) / 3 + turn) * R, Math.sin((i * Math.PI) / 3 + turn) * R),
    );
  const shape = new T.Shape(pts(r));
  if (r2) shape.holes.push(new T.Path(pts(r2)));
  return dress(
    new T.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0),
  );
}
export const bolt = (p, dir, r = 0.018, h = 0.02) => {
  const matrix = new T.Matrix4()
    .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), vector(dir).normalize()))
    .setPosition(.../** @type {Point} */ (p));
  return dress(new T.CylinderGeometry(r, r, h, 6).applyMatrix4(matrix));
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
    const angle = Math.atan2(z, x);
    conc.push(
      box(PAD.w, PAD.h, PAD.w, x, PAD.y + PAD.h / 2, z, -angle),
      box(0.36, 0.62, 0.36, x, PAD.y + PAD.h + 0.31, z, -angle),
    ); // pad and stub (new)
    const top = PAD.y + PAD.h + 0.62;
    steel.push(box(0.32, 0.022, 0.32, x, top + 0.011, z, -angle)); // base plate
    for (const [i, j] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const cos = Math.cos(angle),
        sin = Math.sin(angle),
        u = i * 0.125,
        w = j * 0.125,
        bx = x + cos * u - sin * w,
        bz = z + sin * u + cos * w;
      steel.push(
        bolt([bx, top + 0.035, bz], [0, 1, 0]),
        bar([bx, top - 0.34, bz], [bx, top + 0.055, bz], 0.018, 0.018),
      );
    }
    for (let row = -3; row <= 3; row++) {
      const cos = Math.cos(angle),
        sin = Math.sin(angle),
        shift = row * 0.135;
      steel.push(
        bar(
          [x + cos * shift - sin * 0.42, PAD.y + 0.07, z + sin * shift + cos * 0.42],
          [x + cos * shift + sin * 0.42, PAD.y + 0.07, z + sin * shift - cos * 0.42],
          0.016,
          0.016,
          [0, 1, 0],
        ),
        bar(
          [x - sin * shift - cos * 0.42, PAD.y + 0.09, z + cos * shift - sin * 0.42],
          [x - sin * shift + cos * 0.42, PAD.y + 0.09, z + cos * shift + sin * 0.42],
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
    front = z + 0.105,
    arms = [
      [3.77, 3.3],
      [-3.77, 3.3],
      [1, 0],
      [-1, 0],
      [0, -1],
    ].map(([a, b]) => {
      const long = Math.hypot(a, b);
      return [a / long, b / long];
    });
  for (const [armX, armY] of arms) {
    // an I-section inside each casing
    const across = [-armY, armX],
      onArm = (t, s, d) => [x + armX * t + across[0] * s, y + armY * t + across[1] * s, z + d],
      long = armY < 0 ? 1.0 : 1.15;
    steel.push(
      bar(onArm(0.12, 0.058, 0), onArm(long, 0.058, 0), 0.014, 0.11),
      bar(onArm(0.12, -0.058, 0), onArm(long, -0.058, 0), 0.014, 0.11),
      bar(onArm(0.12, 0, 0), onArm(long, 0, 0), 0.11, 0.012),
    );
    for (const [t, s] of [
      [0.27, 0.035],
      [0.27, -0.035],
      [0.35, 0],
    ])
      plate.push(bolt(onArm(t, s, 0.118), [0, 0, 1], 0.017, 0.022));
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
  const outline = new T.Shape(pts.map((p) => new T.Vector2(...p)));
  plate.push(
    dress(new T.ExtrudeGeometry(outline, { depth: 0.018, bevelEnabled: false }).translate(x, y, front - 0.018)),
  );
  for (const s2 of [-0.022, 0.022])
    duct.push(bar([x + s2, y - 1, z + 0.035], [x + s2, y - 0.43, z + 0.035], 0.036, 0.036));
  return { steel, plate, duct };
}
export const LAYERS = /** @type {[kind: string, thick: number, name: string, note?: string][]} */ ([
  ["terrazzo", 0.1, "Epoxy terrazzo", "slip resistant, easy to clean"],
  ["screed", 0.12, "Screeding"],
  ["membrane", 0.012, "Waterproofing membrane"],
  ["gravel", 0.24, "Subgrade"],
  ["soil", 0.24, "Compacted soil"],
]);
/** The hexagon opening is in the Rhino roof; its trimmers, curb, bars, glass and fixings are new */
export function skylight() {
  const RADIUS = 1.62,
    ROOF_LEVEL = 9.45,
    turn = Math.PI / 6,
    CURB = 0.32,
    peak = [0, ROOF_LEVEL + CURB + 0.62, 0],
    steel = [],
    timber = [],
    glass = [],
    flash = [],
    fix = [],
    cornerOf = (r, y, i) => [r * Math.cos(turn + (i * Math.PI) / 3), y, r * Math.sin(turn + (i * Math.PI) / 3)],
    mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  timber.push(hexa(RADIUS + 0.09, ROOF_LEVEL - 0.02, ROOF_LEVEL + CURB, turn, RADIUS - 0.01)); // curb
  flash.push(
    hexa(RADIUS + 0.36, ROOF_LEVEL + 0.004, ROOF_LEVEL + 0.016, turn, RADIUS + 0.09),
    hexa(RADIUS + 0.105, ROOF_LEVEL + 0.016, ROOF_LEVEL + 0.2, turn, RADIUS + 0.092),
    hexa(RADIUS + 0.15, ROOF_LEVEL + CURB, ROOF_LEVEL + CURB + 0.018, turn, RADIUS - 0.03),
  );
  steel.push(dress(new T.CylinderGeometry(0.15, 0.15, 0.1, 6).rotateY(0).translate(0, peak[1] - 0.03, 0)));
  for (let i = 0; i < 6; i++) {
    const start = cornerOf(RADIUS + 0.05, ROOF_LEVEL + CURB + 0.03, i),
      end = cornerOf(RADIUS + 0.05, ROOF_LEVEL + CURB + 0.03, i + 1),
      top = cornerOf(0.12, peak[1], i),
      top2 = cornerOf(0.12, peak[1], i + 1);
    steel.push(
      bar(start, top, 0.05, 0.07, [0, 1, 0]),
      bar(start, end, 0.05, 0.05, [0, 1, 0]),
      bar(mix(start, top, 0.5), mix(end, top2, 0.5), 0.032, 0.045, [0, 1, 0]),
      bar(mix(start, end, 0.5), mix(mix(start, top, 0.5), mix(end, top2, 0.5), 0.5), 0.028, 0.04, [0, 1, 0]),
    );
    // the ring beam under the curb is in structure.js
    const lift = 0.055,
      tri = new T.BufferGeometry().setFromPoints(
        [start, end, top2, start, top2, top].flat(0).map((p) => new T.Vector3(p[0], p[1] + lift, p[2])),
      );
    tri.computeVertexNormals();
    const normals = tri.attributes.normal;
    if (normals.getY(0) < 0) {
      const positions = tri.attributes.position;
      for (let k = 0; k < 6; k += 3) {
        const A = vector([positions.getX(k), positions.getY(k), positions.getZ(k)]);
        positions.setXYZ(k, positions.getX(k + 1), positions.getY(k + 1), positions.getZ(k + 1));
        positions.setXYZ(k + 1, A.x, A.y, A.z);
      }
      tri.computeVertexNormals();
    }
    glass.push(dress(tri));
    flash.push(
      bar(
        mix(start, top, 0.02).map((v, k) => v + (k === 1 ? 0.075 : 0)),
        mix(start, top, 0.98).map((v, k) => v + (k === 1 ? 0.075 : 0)),
        0.075,
        0.012,
        [0, 1, 0],
      ),
    ); // capping
    for (const k of [0.12, 0.32, 0.52, 0.72, 0.9]) {
      const p = mix(start, top, k);
      fix.push(bolt([p[0], p[1] + 0.09, p[2]], [0, 1, 0], 0.013, 0.016));
    }
    for (const k of [0.15, 0.38, 0.62, 0.85]) {
      const p = mix(
          cornerOf(RADIUS + 0.115, ROOF_LEVEL + 0.1, i),
          cornerOf(RADIUS + 0.115, ROOF_LEVEL + 0.1, i + 1),
          k,
        ),
        n = [Math.cos(turn + ((i + 0.5) * Math.PI) / 3), 0, Math.sin(turn + ((i + 0.5) * Math.PI) / 3)];
      fix.push(bolt(p, n, 0.015, 0.02));
    }
    const eaves = cornerOf(RADIUS + 0.16, ROOF_LEVEL + 0.12, i),
      dir = [Math.cos(turn + (i * Math.PI) / 3), 0, Math.sin(turn + (i * Math.PI) / 3)];
    steel.push(
      bar(
        [eaves[0] - dir[0] * 0.04, ROOF_LEVEL + 0.012, eaves[2] - dir[2] * 0.04],
        [eaves[0] - dir[0] * 0.04, ROOF_LEVEL + 0.24, eaves[2] - dir[2] * 0.04],
        0.09,
        0.012,
        dir,
      ),
      bar(
        [eaves[0], ROOF_LEVEL + 0.02, eaves[2]],
        [eaves[0] + dir[0] * 0.14, ROOF_LEVEL + 0.02, eaves[2] + dir[2] * 0.14],
        0.09,
        0.012,
        [0, 1, 0],
      ),
    );
    fix.push(
      bolt([eaves[0] + dir[0] * 0.07, ROOF_LEVEL + 0.034, eaves[2] + dir[2] * 0.07], [0, 1, 0], 0.017, 0.02),
      bolt([eaves[0] - dir[0] * 0.028, ROOF_LEVEL + 0.17, eaves[2] - dir[2] * 0.028], dir, 0.017, 0.02),
    ); // cleats
  }
  return { steel, timber, glass, flash, fix };
}
