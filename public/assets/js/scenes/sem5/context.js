/** Around the design: moorings, walkway, the neighbours. */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { cluster } from "./context/cluster.js";
import { mooring } from "./context/mooring.js";
import { pontoons } from "./context/pontoon.js";
import { RIM, turned } from "./design/hull.js";
import { coarser, PHONE } from "./lighten.js";
import { steady } from "../kit/chance.js";

/**
 * Bollards, ropes to the lagoon bed, the fender, and coral on its cage
 * @param {Made} made
 */
export function moorings({ SHARED, night, scene, look, skin, house, solid, vec, pic, rope, strand, ring, deckGlow }) {
  // iron bollards with a rope round each, where a line to the lagoon bed is made fast
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      x = cos * RIM,
      z = sin * RIM,
      bollard = new T.CapsuleGeometry(0.15, 0.5, 6, 20);
    bollard.translate(x, 0.3, z);
    solid(bollard, "iron");
    const lamp = new T.Mesh(new T.CylinderGeometry(0.155, 0.155, 0.05, 20, 1, true), deckGlow); // a lit band under its head
    lamp.position.set(x, 0.49, z);
    lamp.userData.still = true;
    house.add(lamp);
    // and between them, an uplight at the foot of the wall
    const geometry = new T.CylinderGeometry(0.075, 0.09, 0.07, 14);
    geometry.translate(Math.cos(angle) * 3.82, 0.05, Math.sin(angle) * 3.82);
    solid(geometry, "iron");
    const lens = new T.Mesh(new T.CircleGeometry(0.058, 14).rotateX(-Math.PI / 2), deckGlow);
    lens.position.set(Math.cos(angle) * 3.82, 0.089, Math.sin(angle) * 3.82);
    lens.userData.still = true;
    house.add(lens);
    for (const y of [0.3, 0.4]) rope(ring(0.165, y, z, x, 10), 0.045, true);
  }
  {
    // the fender, flat against the ring beam and round on its outside
    const round = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12 - 0.5) * Math.PI;
      return [6.6 + 0.18 * Math.cos(a), -0.38 + 0.21 * Math.sin(a)];
    });
    solid(turned([[6.51, -0.59], ...round, [6.51, -0.17]]), "rubber");
  }
  // coral cage under the hull: two hoops and ribs that follow it, with coral growing out
  const hullR = (y) => {
    const f = Math.min(29.999, Math.max(0, (y + 3) * 10)),
      i = f | 0;
    return T.MathUtils.lerp(SHARED.prof.value[i], SHARED.prof.value[i + 1], f - i);
  };
  for (const [y, o] of [
    [-1.75, 0.42],
    [-2.75, 0.45],
  ]) {
    const geometry = new T.TorusGeometry(hullR(y) + o, 0.035, 8, 120);
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, y - 0.15, 0);
    solid(geometry, "frame");
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2,
      cos = Math.cos(a),
      sin = Math.sin(a),
      P = [-1.45, -1.9, -2.4, -2.9].map((y, j) => {
        const R = hullR(y) + [0.02, 0.44, 0.47, 0.42][j];
        return vec(cos * R, y - (j ? 0.15 : 0), sin * R);
      });
    solid(new T.TubeGeometry(new T.CatmullRomCurve3(P), 14, 0.022, 6), "frame");
  }
  const rnd = steady(7);
  const kinds = /** @type {[file: string, wide: number][]} */ ([
    ["d112_coral-3", 1],
    ["d113_coral-2", 1.02],
    ["d114_coral-1", 0.95],
  ]);
  for (let i = 0; i < 66; i++) {
    const angle = i * 2.39996,
      y = -1.65 - 1.3 * Math.sqrt(rnd()),
      radius = hullR(y) - 0.06,
      [file, asp] = kinds[i % 3],
      w = 0.62 + 0.6 * rnd(),
      out = vec(Math.cos(angle) * 0.78, -0.5 - 0.25 * rnd(), Math.sin(angle) * 0.78).normalize(),
      side = vec(-Math.sin(angle), 0, Math.cos(angle)),
      up = vec().crossVectors(side, out);
    for (const q of [0, 1]) {
      const m = pic(file, w, w / asp, house, { lit: 1.05 }),
        Y = (q ? side : up).clone(),
        Z = vec().crossVectors(out, Y);
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(out, Y, Z));
      m.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius).addScaledVector(out, w * 0.46);
      m.userData.still = true;
    }
  }
  const { tether, bottom } = mooring({ scene, house, solid, skin, pic, rope, strand, vec, look, SHARED, night });
  return { hullR, tether, bottom };
}

/**
 * The timber walkway and the neighbours
 * @param {Made} made
 */
export function neighbours({ scene, SHARED, night, look, solo, skin, main, solid, pic }) {
  const rnd = steady(2084806829);
  const { walk, walks, lights, ride } = pontoons({ scene, skin, dist: solo });
  walk([
    [24, 20],
    [14, 4],
    [10, -9],
    [4, -22],
    [-4, -36],
    [-8, -60],
    [-2, -95],
  ]);
  walk([
    [10, -9],
    [21, -17],
    [30, -30],
    [30, -50],
    [40, -90],
  ]);
  walk(
    [
      [7.2, -4.08],
      [10.05, -5.7],
    ],
    1.3,
  );
  walk(
    [
      [-17, -25],
      [0.5, -28],
    ],
    1.3,
  );
  walk(
    [
      [-6, -50],
      [-10, -52],
    ],
    1.3,
  );
  const plain = new T.CylinderGeometry(6.5, 6.5, 0.16, 72).translate(0, -0.08, 0);
  const beam = new T.CylinderGeometry(6.5, 6.48, 0.4, 72, 1, true).translate(0, -0.36, 0);
  // on a phone one of their dots is 5 cm wide or more
  const shapes = main.map((m) => [PHONE ? coarser(m.geometry, [0.4, 0.2, 0.1, 0.05]) : m.geometry, m.name]);
  const near = [
    [-24, -25, 0.42, 0.9],
    [21, -33, 0.46, 2.4],
    [-17, -54, 0.6, 4],
    [46, -56, 0.64, 0.4],
    [8, -74, 0.7, 1.8],
    [-58, -78, 0.76, 5.2],
  ].map(([x, z, mist, turn]) => {
    const group = new T.Group(),
      u = { value: mist, gone: { value: 0 } };
    for (const [shape, kind] of shapes) group.add(new T.Mesh(shape, skin(kind, u)));
    // from this far their decks are plain
    group.add(new T.Mesh(plain, skin("wood", u)), new T.Mesh(beam, skin("concrete", u)));
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    group.userData = { u, turn };
    scene.add(group);
    return group;
  });
  const between = cluster({ scene, solid, skin, pic, look, SHARED, night, rnd, dist: solo });
  between.light(lights);
  return { walks, ride, near, between };
}
