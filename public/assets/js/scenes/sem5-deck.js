/**
 * The ground deck in its real layers, after the student's detail 1: teak boards with gaps between them, support
 * beams across, the sub-deck tray that runs out over the ring beam, and an access hatch. The model has one solid
 * slab here. Also the way on: a gangway pinned to the ring beam, its other end riding on the first pontoon.
 */
import * as T from "three";
import { bench } from "./sem5-steel.js";

export const EDGE = 6.5;
const PITCH = 0.17; // a 150 mm board and its gap
const THICK = 0.028;
const HATCH = [4.45, 5.15, -1.55, -0.85];
const TRAY = [-0.155, -0.132];

const soup = (list) => {
  const g = new T.BufferGeometry();
  const flat = list.map((b) => (b.index ? b.toNonIndexed() : b));
  for (const name of ["position", "normal"])
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(
        flat.flatMap((b) => [...b.attributes[name].array]),
        3,
      ),
    );
  return g;
};

// a length of board from x0 to x1, its ends cut to z at each edge
function board(x0, x1, [a0, a1], [b0, b1]) {
  const g = new T.BoxGeometry(1, THICK, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const right = p.getX(i) > 0;
    const far = p.getZ(i) > 0;
    p.setXYZ(i, right ? x1 : x0, p.getY(i) - THICK / 2, far ? (right ? b1 : b0) : right ? a1 : a0);
  }
  g.computeVertexNormals();
  return g;
}

function teak() {
  const list = [];
  const chord = (x, r) => Math.sqrt(Math.max(0, r * r - x * x));
  for (let k = -39; k < 39; k++) {
    const [x0, x1] = [k * PITCH + 0.01, (k + 1) * PITCH - 0.01];
    if (Math.max(Math.abs(x0), Math.abs(x1)) > EDGE - 0.03) continue;
    const ends = [chord(x0, EDGE), chord(x1, EDGE)];
    const least = Math.min(...ends);
    // where it stops: at the core, the hatch, and butt joints over every seventh beam, stepped from board to board
    const holes = [];
    const core = chord(Math.min(Math.abs(x0), Math.abs(x1)), 0.44);
    if (core > 0) holes.push([-core, core]);
    if (x1 > HATCH[0] && x0 < HATCH[1]) holes.push([HATCH[2], HATCH[3]]);
    for (let z = -6.3 + (((k * 3) % 7) + 7) * 0.45; z < least - 0.5; z += 3.15)
      if (z > 0.5 - least) holes.push([z - 0.006, z + 0.006]);
    holes.sort((a, b) => a[0] - b[0]);
    let from = ends.map((e) => -e);
    for (const [a, b] of holes) {
      if (a > from[0] + 0.05) list.push(board(x0, x1, from, [a, a]));
      if (b > from[0]) from = [b, b];
    }
    list.push(board(x0, x1, from, ends));
  }
  return soup(list);
}

function tray() {
  const s = new T.Shape().absarc(0, 0, 6.64, 0, Math.PI * 2, false);
  s.holes.push(new T.Path().absarc(0, 0, 0.44, 0, Math.PI * 2, true));
  const g = new T.ExtrudeGeometry(s, { depth: TRAY[1] - TRAY[0], bevelEnabled: false, curveSegments: 96 });
  return g.rotateX(-Math.PI / 2).translate(0, TRAY[0], 0);
}

export function deck({ house, scene, solid, steel, dark, rope, wood, sub, landing }) {
  for (const m of [solid(teak(), wood, house), solid(tray(), sub, house)]) m.layers.enable(1); // in the outline

  // the hatch down to the hull: a panel in a steel frame, with two lifting rings
  const [x0, x1, z0, z1] = HATCH;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  solid(new T.BoxGeometry(w - 0.09, 0.03, d - 0.09).translate(cx, -0.014, cz), sub, house);
  const bar = (x, z, a, b) => new T.BoxGeometry(a, 0.1, b).translate(x, -0.046, z);
  const frame = [
    bar(x0 + 0.015, cz, 0.03, d),
    bar(x1 - 0.015, cz, 0.03, d),
    bar(cx, z0 + 0.015, w, 0.03),
    bar(cx, z1 - 0.015, w, 0.03),
  ];
  solid(soup(frame), steel, house);
  const rings = [-1, 1].map((s) =>
    new T.TorusGeometry(0.045, 0.009, 6, 18).rotateX(Math.PI / 2).translate(cx, 0.008, cz + s * 0.2),
  );
  solid(soup(rings), dark, house);

  // the way on: brackets on the ring beam holding a pin, in the direction of the model's own landing stage
  const { at, done } = bench();
  const f = at(landing);
  const PIN = [-0.045, 6.72];
  f.box(0, -0.075, 6.53, 1.24, 0.15, 0.02);
  for (const x of [-0.5, -0.3, 0.3, 0.5]) f.bolt(x, -0.075, 6.54);
  for (const x of [-0.46, -0.16, 0.16, 0.46]) {
    f.fin(
      [
        [6.53, -0.13],
        [6.7, -0.1],
        [6.77, PIN[0]],
        [6.72, 0.005],
        [6.53, 0.005],
      ],
      0.03,
      x,
    );
  }
  f.rod(0, ...PIN, 0.028, 1.06);
  done({ house, solid, steel, dark });

  // the gangway, along z from its pin
  const way = new T.Group();
  scene.add(way);
  const LONG = 2.15;
  const wide = 1.1;
  const boards = [];
  for (let z = 0.09; z < LONG; z += PITCH)
    boards.push(new T.BoxGeometry(wide, 0.028, 0.15).translate(0, 0.03, z + 0.06));
  const beams = [-1, 1].map((s) =>
    new T.BoxGeometry(0.06, 0.11, LONG - 0.02).translate(s * 0.38, -0.04, LONG / 2 + 0.06),
  );
  const lugs = [-0.38, 0.38].map((x) =>
    new T.CylinderGeometry(0.05, 0.05, 0.1, 16).rotateZ(Math.PI / 2).translate(x, 0, 0),
  );
  const roller = new T.CylinderGeometry(0.05, 0.05, wide * 0.86, 16)
    .rotateZ(Math.PI / 2)
    .translate(0, -0.075, LONG - 0.12);
  // a rope each side to hold on to
  const posts = [-1, 1].flatMap((s) =>
    [0.25, LONG - 0.2].map((z) => new T.CylinderGeometry(0.02, 0.02, 0.86, 10).translate(s * 0.51, 0.45, z)),
  );
  const ropes = [-1, 1].flatMap((s) =>
    [0.84, 0.46].map((y) => {
      const line = new T.QuadraticBezierCurve3(
        new T.Vector3(s * 0.51, y, 0.25),
        new T.Vector3(s * 0.51, y - 0.16, LONG / 2),
        new T.Vector3(s * 0.51, y, LONG - 0.2),
      );
      return new T.TubeGeometry(line, 14, 0.013, 6);
    }),
  );
  for (const [list, material] of [
    [ropes, rope],
    [boards, wood],
    [beams, steel],
    [[...lugs, ...posts], steel],
    [[roller], dark],
  ])
    solid(soup(list), material, way).castShadow = false;
  const a = landing * (Math.PI / 180);
  const pin = new T.Vector3(Math.sin(a) * PIN[1], PIN[0], Math.cos(a) * PIN[1]);
  const [from, to] = [new T.Vector3(), new T.Vector3()];

  /** Once a frame: hang it from the pin and rest its roller on the pontoon, whose boards are at this height. */
  return (rest) => {
    from.copy(pin).applyMatrix4(house.matrixWorld);
    to.copy(pin)
      .setY(0)
      .normalize()
      .multiplyScalar(PIN[1] + LONG - 0.12)
      .applyMatrix4(house.matrixWorld);
    to.y = rest(to.x, to.z) + 0.125;
    way.position.copy(from);
    way.lookAt(to);
  };
}
