// The connection at every joint, after the student's frame connection detail: each timber ends in a steel shoe, and a pair of
// plates cut to the shape of the joint clamps the shoes together. Floor beams meet on bolted end plates. Sizes indicative.
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { bolt, box, dress } from "./parts.js";
const RAD = Math.PI / 180,
  UP = [0, 1, 0],
  FACE_DEPTH = 6.43,
  vector = (p) => new T.Vector3(...p);
const pol = (a, r, y) => [Math.cos(a * RAD) * r, y, Math.sin(a * RAD) * r],
  up3 = new T.Vector3(0, 1, 0);
const shoe = (a, b, r, from, to) => {
  const p = vector(a),
    d = vector(b).sub(p).normalize(),
    geometry = new T.CylinderGeometry(r, r, to - from, 18).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up3, d),
    );
  const c = p.addScaledVector(d, (from + to) / 2);
  return dress(geometry.translate(c.x, c.y, c.z));
};
export function nodes() {
  const shoes = [],
    plates = [],
    front = { shoes: [], plates: [] },
    floor = [];
  for (let side = 0; side < 6; side++) {
    const phi = (30 + 60 * side) * RAD,
      outward = [Math.cos(phi), 0, Math.sin(phi)],
      sideways = [Math.sin(phi), 0, -Math.cos(phi)],
      onFace = (x, y, d) => [sideways[0] * x + outward[0] * d, y, sideways[2] * x + outward[2] * d],
      turned = new T.Matrix4().makeBasis(vector(sideways), up3, vector(outward));
    const plate = (centreX, centreY, arms, out, w = 0.095, reach = 0.5, side = 0) => {
      // side: the plate stops on the fold where two faces of the frame meet
      const sortedArms = arms
          .map(([a, b]) => {
            const long = Math.hypot(a, b);
            return [a / long, b / long];
          })
          .sort((p, q) => Math.atan2(p[1], p[0] * (side || 1)) - Math.atan2(q[1], q[0] * (side || 1))),
        pts = [];
      if (side) sortedArms.sort((p, q) => p[1] - q[1]);
      const mirror = side || 1,
        opened = sortedArms.map(([a, b]) => [a * mirror, b]); // always worked out opening to the right
      if (side) {
        const [a, b] = opened[0];
        pts.push([0, (-w * b * b) / Math.max(a, 0.2) - w * a]);
      }
      opened.forEach(([armX, armY], i) => {
        pts.push(
          [armX * reach + armY * w, armY * reach - armX * w],
          [armX * reach - armY * w, armY * reach + armX * w],
        );
        if (side && i === opened.length - 1) {
          pts.push([0, (w * armY * armY) / Math.max(armX, 0.2) + w * armX]);
          return;
        }
        const [nextX, nextY] = opened[(i + 1) % opened.length],
          cross = armX * nextY - armY * nextX,
          dot = armX * nextX + armY * nextY;
        if (cross <= 0.05) {
          pts.push([-armY * w, armX * w], [nextY * w, -nextX * w]);
          return;
        }
        const corner = (w * (1 + dot)) / cross;
        pts.push([armX * corner - armY * w, armY * corner + armX * w]);
      });
      const plateShape = new T.Shape(pts.map(([a, b]) => new T.Vector2(a * mirror, b))),
        list = out.plates;
      for (const d of [FACE_DEPTH + 0.158, FACE_DEPTH - 0.176])
        list.push(
          dress(
            new T.ExtrudeGeometry(plateShape, { depth: 0.018, bevelEnabled: false }).applyMatrix4(
              new T.Matrix4().makeTranslation(.../** @type {Point} */ (onFace(centreX, centreY, d))).multiply(turned),
            ),
          ),
        );
      for (const [a, b] of sortedArms)
        for (const [t, u] of [
          [reach - 0.08, 0.045],
          [reach - 0.08, -0.045],
          [reach - 0.2, 0.045],
          [reach - 0.2, -0.045],
        ])
          list.push(
            bolt(onFace(centreX + a * t - b * u, centreY + b * t + a * u, FACE_DEPTH + 0.186), outward, 0.019, 0.022),
          );
    };
    const halfWide = 3.75,
      col = onFace(0, 3.02, FACE_DEPTH),
      top = onFace(0, 9.28, FACE_DEPTH),
      tops = [-1, 1].map((s) => onFace(s * halfWide, 6.3, FACE_DEPTH)),
      out = side === 1 ? front : { shoes, plates };
    // on the column: two diagonals, the ring beam either side, the column below
    for (const q of tops) {
      out.shoes.push(shoe(col, q, 0.166, 0.2, 0.62));
      shoes.push(shoe(q, col, 0.166, 0.24, 0.66), shoe(q, top, 0.166, 0.24, 0.66), shoe(top, q, 0.166, 0.2, 0.62));
    }
    out.shoes.push(shoe(onFace(0, 3.02, FACE_DEPTH - 0.06), onFace(0, 0, FACE_DEPTH - 0.06), 0.14, 0.18, 0.6));
    plate(
      0,
      3.02,
      [
        [halfWide, 3.28],
        [-halfWide, 3.28],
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
        [halfWide, -2.98],
        [-halfWide, -2.98],
      ],
      { plates },
    );
    // at the corners: a folded pair, one leaf on each face
    for (const sign of [-1, 1]) {
      plate(
        sign * halfWide,
        6.3,
        [
          [-sign * halfWide, -3.28],
          [-sign, 0],
          [-sign * halfWide, 2.98],
        ],
        { plates },
        0.095,
        0.56,
        -sign,
      );
      plate(sign * halfWide, 3.0, [[-sign, 0]], { plates }, 0.09, 0.4, -sign);
    }
    const angleA = 60 * side,
      angleB = angleA + 60,
      cornerA = pol(angleA, 7.5, 0),
      cornerB = pol(angleB, 7.5, 0);
    for (const y of [3, 6.3]) {
      const p = [cornerA[0], y, cornerA[2]],
        q = [cornerB[0], y, cornerB[2]];
      shoes.push(shoe(p, q, 0.092, 0.1, 0.5), shoe(q, p, 0.092, 0.1, 0.5));
    }
    {
      const point = pol(angleA + 30, 6.5, 9.3),
        q = pol(angleA + 90, 6.5, 9.3);
      shoes.push(shoe(point, q, 0.116, 0.12, 0.5), shoe(q, point, 0.116, 0.12, 0.5));
    }
    // the pin through each corner, with a cap at either end
    for (const y of [3, 6.3]) {
      const point = pol(angleA, 7.42, 0),
        h = y > 5 ? 0.3 : 0.13;
      shoes.push(dress(new T.CylinderGeometry(0.07, 0.07, h * 2, 14).translate(point[0], y, point[2])));
      for (const j of [-1, 1])
        plates.push(dress(new T.CylinderGeometry(0.105, 0.105, 0.03, 14).translate(point[0], y + j * h, point[2])));
    }
  }
  // floor beams: a bolted end plate where each meets the frame, flanged discs where they meet at the centre, splice plates where the star beams cross
  const end = (a, r, y, h, w) => {
    const point = pol(a, r, y),
      o = pol(a, -1, 0),
      R = -a * RAD;
    floor.push(box(0.022, h, w, ...point, R));
    for (const i of [-1, 1])
      for (const j of [-1, 0, 1]) {
        const t = [-Math.sin(a * RAD) * i * w * 0.33, j * h * 0.33, Math.cos(a * RAD) * i * w * 0.33];
        floor.push(
          bolt(
            [point[0] + o[0] * 0.012 + t[0], point[1] + t[1], point[2] + o[2] * 0.012 + t[2]],
            [o[0], 0, o[2]],
            0.016,
            0.022,
          ),
        );
      }
  };
  for (let side = 0; side < 6; side++) {
    end(30 + side * 60, 6.2, 5.98, 0.4, 0.22);
    end(side * 60, 7.28, 5.98, 0.4, 0.22);
    end(side * 60, 7.28, 2.85, 0.34, 0.2);
    end(30 + side * 60, 2.0, 9.18, 0.3, 0.2);
    const top = pol(30 + side * 60, 3.25, 0);
    floor.push(
      box(0.26, 0.03, 0.26, top[0], 5.835, top[2], -(30 + side * 60) * RAD),
      box(0.26, 0.024, 0.26, top[0], 6.312, top[2], -(30 + side * 60) * RAD),
      box(0.24, 0.024, 0.24, top[0], 9.055, top[2], -(30 + side * 60) * RAD),
    );
    for (const i of [-0.09, 0.09])
      for (const j of [-0.09, 0.09]) {
        const q = [top[0] + i, 0, top[2] + j];
        floor.push(bolt([q[0], 5.81, q[2]], [0, -1, 0], 0.018, 0.028), bolt([q[0], 6.33, q[2]], UP, 0.018, 0.028));
      }
    if (side !== 4 && side !== 5) {
      const point = pol(side * 60, 3.73, 0);
      for (const y of [2.692, 3.0])
        floor.push(
          dress(
            new T.CylinderGeometry(0.27, 0.27, 0.016, 6).rotateY(-side * 60 * RAD).translate(point[0], y, point[2]),
          ),
        );
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) * 60 * RAD;
        floor.push(
          bolt([point[0] + Math.cos(a) * 0.18, 2.676, point[2] + Math.sin(a) * 0.18], [0, -1, 0], 0.017, 0.022),
        );
      }
    }
  }
  for (const y of [5.836, 6.138]) floor.push(dress(new T.CylinderGeometry(0.52, 0.52, 0.02, 36).translate(0, y, 0)));
  for (let k = 0; k < 12; k++)
    for (const r of [0.33, 0.44])
      for (const s of [-0.04, 0.04]) {
        const a = k * 30 * RAD,
          p = [Math.cos(a) * r - Math.sin(a) * s, 0, Math.sin(a) * r + Math.cos(a) * s];
        floor.push(bolt([p[0], 5.82, p[2]], [0, -1, 0], 0.013, 0.02), bolt([p[0], 6.152, p[2]], UP, 0.013, 0.02));
      }
  return { shoes, plates, front, floor };
}
