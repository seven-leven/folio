/** Around the design: moorings, walkway, the neighbours. */
import * as T from "three";
import { cluster } from "./context/cluster.js";
import { pontoons } from "./context/pontoon.js";
import { RIM, turned } from "./design/hull.js";
import { WL } from "./measures.js";

/** Bollards, ropes to the lagoon bed, the fender, and coral on its cage */
export function moorings({ U, house, solid, V, pic, rope, ring, deckGlow }) {
  // iron bollards with a rope round each; every line runs over the edge to the lagoon bed and grows oysters
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      x = c * RIM,
      z = s * RIM,
      b = new T.CapsuleGeometry(0.15, 0.5, 6, 20);
    b.translate(x, 0.3, z);
    solid(b, "iron");
    const lamp = new T.Mesh(new T.CylinderGeometry(0.155, 0.155, 0.05, 20, 1, true), deckGlow); // a lit band under its head
    lamp.position.set(x, 0.49, z);
    house.add(lamp);
    // and between them, an uplight at the foot of the wall
    const up = new T.CylinderGeometry(0.075, 0.09, 0.07, 14);
    up.translate(Math.cos(a) * 3.82, 0.05, Math.sin(a) * 3.82);
    solid(up, "iron");
    const lens = new T.Mesh(new T.CircleGeometry(0.058, 14).rotateX(-Math.PI / 2), deckGlow);
    lens.position.set(Math.cos(a) * 3.82, 0.089, Math.sin(a) * 3.82);
    house.add(lens);
    for (const y of [0.3, 0.4]) rope(ring(0.165, y, z, x, 10), 0.045, true);
    const line = rope(
      [
        V(x + c * 0.16, 0.36, z + s * 0.16),
        V(c * 6.7, 0.14, s * 6.7),
        V(c * 6.95, -0.5, s * 6.95),
        V(c * 8.1, -2.6, s * 8.1),
        V(c * 10.6, -5.4, s * 10.6),
        V(c * 13.5, -7.6, s * 13.5),
      ],
      0.055,
    );
    for (let j = 0; j < 9; j++) {
      const p = line.getPointAt(0.3 + j * 0.065);
      if (p.y > WL - 0.15) continue;
      for (const q of [0, 1]) {
        const m = pic("shell", 0.17, 0.27, house, { lit: 0.9 });
        m.position.copy(p).add(V(-s * (j % 2 ? 0.11 : -0.11), 0, c * (j % 2 ? 0.11 : -0.11)));
        m.rotation.set(0, (q * Math.PI) / 2 - a, j % 2 ? 0.5 : -0.5);
      }
    }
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
    return T.MathUtils.lerp(U.prof.value[i], U.prof.value[i + 1], f - i);
  };
  for (const [y, o] of [
    [-1.75, 0.42],
    [-2.75, 0.45],
  ]) {
    const g = new T.TorusGeometry(hullR(y) + o, 0.035, 8, 120);
    g.rotateX(Math.PI / 2);
    g.translate(0, y - 0.15, 0);
    solid(g, "frame");
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      P = [-1.45, -1.9, -2.4, -2.9].map((y, j) => {
        const R = hullR(y) + [0.02, 0.44, 0.47, 0.42][j];
        return V(c * R, y - (j ? 0.15 : 0), s * R);
      });
    solid(new T.TubeGeometry(new T.CatmullRomCurve3(P), 14, 0.022, 6), "frame");
  }
  const rnd = (() => {
    let n = 7;
    return () => (n = (n * 16807) % 2147483647) / 2147483647;
  })();
  const kinds = [
    ["d112_coral-3", 1],
    ["d113_coral-2", 1.02],
    ["d114_coral-1", 0.95],
  ];
  for (let i = 0; i < 66; i++) {
    const a = i * 2.39996,
      y = -1.65 - 1.3 * Math.sqrt(rnd()),
      R = hullR(y) - 0.06,
      [f, asp] = kinds[i % 3],
      w = 0.62 + 0.6 * rnd(),
      out = V(Math.cos(a) * 0.78, -0.5 - 0.25 * rnd(), Math.sin(a) * 0.78).normalize(),
      side = V(-Math.sin(a), 0, Math.cos(a)),
      up = V().crossVectors(side, out);
    for (const q of [0, 1]) {
      const m = pic(f, w, w / asp, house, { lit: 1.05 }),
        Y = (q ? side : up).clone(),
        Z = V().crossVectors(out, Y);
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(out, Y, Z));
      m.position.set(Math.cos(a) * R, y, Math.sin(a) * R).addScaledVector(out, w * 0.46);
    }
  }
  return { hullR, rnd };
}

/** The timber walkway and the neighbours */
export function neighbours({ scene, U, night, look, solo, skin, main, solid, pic, rnd }) {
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
  const near = [
    [-24, -25, 0.42, 0.9],
    [21, -33, 0.46, 2.4],
    [-17, -54, 0.6, 4],
    [46, -56, 0.64, 0.4],
    [8, -74, 0.7, 1.8],
    [-58, -78, 0.76, 5.2],
  ].map(([x, z, mist, turn]) => {
    const g = new T.Group(),
      u = { value: mist, gone: { value: 0 } };
    for (const m of main) {
      const c = new T.Mesh(m.geometry, skin(m.name, u));
      g.add(c);
    }
    // from this far their decks are plain
    g.add(new T.Mesh(plain, skin("wood", u)), new T.Mesh(beam, skin("concrete", u)));
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    g.userData = { u, turn };
    scene.add(g);
    return g;
  });
  const between = cluster({ scene, solid, skin, pic, look, U, night, rnd, dist: solo });
  between.light(lights);
  return { walks, ride, near, between };
}
